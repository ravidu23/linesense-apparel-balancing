import sqlite3
import hashlib
import secrets
import time
from typing import Optional
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from schemas import (
    QRScanRequest, StyleConfigRequest, LoginRequest,
    ChangePasswordRequest, MechanicCallRequest
)

app = FastAPI(title="Apparel Line Balancing & Bottleneck API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "line_balancing.db"
TOKEN_TTL_SECONDS = 1800
FAILED_ATTEMPTS: dict[str, list[float]] = {}

DEFAULT_STATIONS = [
    ("M-01", "Front Placket Fuse", "Nimal P.", 38.0, 36.5, 4, "optimal"),
    ("M-02", "Shoulder Join", "Kamani S.", 42.0, 41.0, 5, "optimal"),
    ("M-03", "Collar Run & Turn", "Sunil K.", 50.0, 49.0, 6, "optimal"),
    ("M-04", "Collar Top Stitch", "Dilani R.", 45.0, 44.2, 5, "optimal"),
    ("M-05", "Collar Attach", "Saman W.", 55.0, 66.5, 19, "bottleneck"),
    ("M-06", "Sleeve Hemming", "Chathuri M.", 35.0, 34.0, 4, "optimal"),
    ("M-07", "Sleeve Attach", "Kasun B.", 60.0, 58.5, 7, "optimal"),
    ("M-08", "Side Seam Overlock", "Nadeesha T.", 52.0, 56.0, 13, "warning"),
    ("M-09", "Armhole Top Stitch", "Ruwan J.", 48.0, 47.0, 6, "optimal"),
    ("M-10", "Bottom Hemming", "Thilini G.", 40.0, 39.2, 5, "optimal"),
    ("M-11", "Buttonhole & Attach", "Prasad L.", 44.0, 43.5, 4, "optimal"),
    ("M-12", "Final Thread Trim & QC", "Sanduni H.", 46.0, 45.0, 3, "optimal"),
]

def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def calculate_station_status(target_smv: float, actual_cycle_time: float, wip_count: int) -> str:
    if actual_cycle_time > target_smv * 1.15 or wip_count >= 18:
        return "bottleneck"
    elif actual_cycle_time > target_smv * 1.05 or wip_count >= 12:
        return "warning"
    return "optimal"

def recalculate_line_efficiency(conn):
    stations = conn.execute("SELECT target_smv, actual_cycle_time FROM stations").fetchall()
    if not stations:
        return 84.2
    efficiencies = [
        min(100.0, (st["target_smv"] / st["actual_cycle_time"]) * 100.0)
        for st in stations if st["actual_cycle_time"] > 0
    ]
    avg_eff = round(sum(efficiencies) / len(efficiencies), 1)
    conn.execute("UPDATE line_config SET line_efficiency = ? WHERE id = 1", (avg_eff,))
    return avg_eff

def seed_stations(cursor):
    cursor.execute("DELETE FROM stations")
    cursor.executemany("""
        INSERT INTO stations (
            station_id, operation_name, worker_name, target_smv,
            actual_cycle_time, wip_count, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
    """, DEFAULT_STATIONS)

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS line_config (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            current_style TEXT,
            fabric_type TEXT,
            target_smv REAL,
            learning_curve_day INTEGER,
            line_efficiency REAL,
            daily_output_pcs INTEGER,
            total_defects INTEGER DEFAULT 0,
            reallocation_status TEXT
        )
    """)

    cols = [row[1] for row in cursor.execute("PRAGMA table_info(line_config)").fetchall()]
    if "total_defects" not in cols:
        cursor.execute("ALTER TABLE line_config ADD COLUMN total_defects INTEGER DEFAULT 0")

    cursor.execute("SELECT COUNT(*) FROM line_config")
    if cursor.fetchone()[0] == 0:
        cursor.execute("""
            INSERT INTO line_config (
                id, current_style, fabric_type, target_smv,
                learning_curve_day, line_efficiency, daily_output_pcs, total_defects, reallocation_status
            ) VALUES (1, 'ST-402', 'Pique Cotton', 14.5, 2, 84.2, 840, 12, 'pending')
        """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            station_id TEXT,
            worker_id TEXT,
            bundle_id TEXT,
            cycle_time_sec REAL,
            defect_pcs INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    scan_cols = [row[1] for row in cursor.execute("PRAGMA table_info(scans)").fetchall()]
    if "defect_pcs" not in scan_cols:
        cursor.execute("ALTER TABLE scans ADD COLUMN defect_pcs INTEGER DEFAULT 0")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS stations (
            station_id TEXT PRIMARY KEY,
            operation_name TEXT,
            worker_name TEXT,
            target_smv REAL,
            actual_cycle_time REAL,
            wip_count INTEGER,
            status TEXT
        )
    """)

    cursor.execute("SELECT COUNT(*) FROM stations")
    if cursor.fetchone()[0] == 0:
        seed_stations(cursor)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS mechanic_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            station_id TEXT NOT NULL,
            worker_id TEXT NOT NULL,
            issue TEXT NOT NULL,
            status TEXT DEFAULT 'open',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            role TEXT PRIMARY KEY,
            salt TEXT NOT NULL,
            password_hash TEXT NOT NULL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            expires_at REAL NOT NULL
        )
    """)

    # Seed default credentials for supervisor, worker (PIN), and admin if missing
    default_creds = [
        ("supervisor", "sup@2026"),
        ("worker", "2222"),
        ("admin", "admin@2026"),
    ]
    for r_name, r_pass in default_creds:
        exists = cursor.execute("SELECT 1 FROM users WHERE role = ?", (r_name,)).fetchone()
        if not exists:
            salt = secrets.token_hex(16)
            cursor.execute(
                "INSERT INTO users (role, salt, password_hash) VALUES (?, ?, ?)",
                (r_name, salt, hash_password(r_pass, salt)),
            )

    conn.commit()
    conn.close()

init_db()

def verify_role(allowed_roles: list[str]):
    def checker(authorization: Optional[str] = Header(None)):
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Missing authentication token")
        token = authorization.split(" ", 1)[1].strip()
        conn = get_db()
        row = conn.execute("SELECT role, expires_at FROM sessions WHERE token = ?", (token,)).fetchone()
        if not row:
            conn.close()
            raise HTTPException(status_code=401, detail="Invalid or expired session")
        if time.time() > row["expires_at"]:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            conn.close()
            raise HTTPException(status_code=401, detail="Session expired, please login again")
        if row["role"] not in allowed_roles:
            conn.close()
            raise HTTPException(status_code=403, detail=f"Access denied for role: {row['role']}")
        conn.close()
        return row["role"]
    return checker

@app.get("/")
def health_check():
    return {"status": "online", "security": "RBAC + Token Auth Active"}

@app.post("/api/auth/login")
def login(req: LoginRequest):
    role = req.role.lower().strip()
    now = time.time()

    attempts = [t for t in FAILED_ATTEMPTS.get(role, []) if now - t < 30]
    FAILED_ATTEMPTS[role] = attempts
    if len(attempts) >= 3:
        wait_sec = int(30 - (now - attempts[0]))
        raise HTTPException(status_code=429, detail=f"Too many failed attempts. Try again in {wait_sec}s.")

    conn = get_db()
    user = conn.execute("SELECT salt, password_hash FROM users WHERE role = ?", (role,)).fetchone()
    if not user or hash_password(req.password, user["salt"]) != user["password_hash"]:
        FAILED_ATTEMPTS.setdefault(role, []).append(now)
        conn.close()
        raise HTTPException(status_code=401, detail="Invalid PIN / Password")

    FAILED_ATTEMPTS[role] = []
    token = secrets.token_urlsafe(32)
    expires_at = now + TOKEN_TTL_SECONDS
    conn.execute("INSERT INTO sessions (token, role, expires_at) VALUES (?, ?, ?)", (token, role, expires_at))
    conn.commit()
    conn.close()

    return {"token": token, "role": role, "expires_in": TOKEN_TTL_SECONDS}

@app.get("/api/auth/verify")
def verify_session(role: str = Depends(verify_role(["supervisor", "worker", "admin"]))):
    return {"authenticated": True, "role": role}

@app.post("/api/auth/change-password")
def change_password(req: ChangePasswordRequest, role: str = Depends(verify_role(["admin"]))):
    target = req.target_role.lower().strip()
    if target not in ["supervisor", "worker", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid target role")
    min_len = 4 if target == "worker" else 6
    if len(req.new_password) < min_len:
        raise HTTPException(status_code=400, detail=f"Minimum length is {min_len} characters")

    new_salt = secrets.token_hex(16)
    new_hash = hash_password(req.new_password, new_salt)
    conn = get_db()
    conn.execute("UPDATE users SET salt = ?, password_hash = ? WHERE role = ?", (new_salt, new_hash, target))
    conn.execute("DELETE FROM sessions WHERE role = ?", (target,))
    conn.commit()
    conn.close()
    return {"message": f"Credentials updated for {target}"}

@app.post("/api/auth/revoke-all")
def revoke_all_sessions(role: str = Depends(verify_role(["admin"]))):
    conn = get_db()
    conn.execute("DELETE FROM sessions")
    conn.commit()
    conn.close()
    return {"message": "All active sessions revoked"}

@app.post("/api/auth/logout")
def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        conn = get_db()
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()
        conn.close()
    return {"message": "Logged out"}

@app.get("/api/dashboard")
def get_dashboard_data():
    conn = get_db()
    config = dict(conn.execute("SELECT * FROM line_config WHERE id = 1").fetchone())
    scans = [dict(row) for row in conn.execute("SELECT * FROM scans ORDER BY id DESC LIMIT 30").fetchall()]
    stations = [dict(row) for row in conn.execute("SELECT * FROM stations ORDER BY station_id ASC").fetchall()]
    alerts = [dict(row) for row in conn.execute("SELECT * FROM mechanic_alerts WHERE status = 'open' ORDER BY id DESC").fetchall()]
    conn.close()

    output = max(1, config.get("daily_output_pcs", 840))
    defects = config.get("total_defects", 0)
    config["dhu_rate"] = round((defects / output) * 100, 2)
    config["recent_scans"] = scans
    config["stations"] = stations
    config["mechanic_alerts"] = alerts
    return config

@app.post("/api/scans")
def record_qr_scan(scan: QRScanRequest):
    conn = get_db()
    conn.execute(
        "INSERT INTO scans (station_id, worker_id, bundle_id, cycle_time_sec, defect_pcs) VALUES (?, ?, ?, ?, ?)",
        (scan.station_id, scan.worker_id, scan.bundle_id, scan.cycle_time_sec, max(0, scan.defect_pcs)),
    )
    conn.execute(
        "UPDATE line_config SET daily_output_pcs = daily_output_pcs + 50, total_defects = total_defects + ? WHERE id = 1",
        (max(0, scan.defect_pcs),),
    )

    station = conn.execute("SELECT * FROM stations WHERE station_id = ?", (scan.station_id,)).fetchone()
    new_status = "optimal"
    if station:
        new_wip = max(1, station["wip_count"] - 1)
        new_status = calculate_station_status(station["target_smv"], scan.cycle_time_sec, new_wip)
        conn.execute(
            "UPDATE stations SET actual_cycle_time = ?, wip_count = ?, status = ? WHERE station_id = ?",
            (scan.cycle_time_sec, new_wip, new_status, scan.station_id),
        )

        try:
            st_num = int(scan.station_id.split("-")[1])
            next_st_id = f"M-{st_num + 1:02d}"
            next_station = conn.execute("SELECT * FROM stations WHERE station_id = ?", (next_st_id,)).fetchone()
            if next_station:
                next_wip = next_station["wip_count"] + 1
                next_status = calculate_station_status(next_station["target_smv"], next_station["actual_cycle_time"], next_wip)
                conn.execute(
                    "UPDATE stations SET wip_count = ?, status = ? WHERE station_id = ?",
                    (next_wip, next_status, next_st_id),
                )
        except Exception:
            pass

    new_efficiency = recalculate_line_efficiency(conn)
    conn.commit()
    updated_output = conn.execute("SELECT daily_output_pcs FROM line_config WHERE id = 1").fetchone()["daily_output_pcs"]
    conn.close()

    return {
        "message": f"Scan saved for {scan.station_id}",
        "daily_output_pcs": updated_output,
        "line_efficiency": new_efficiency,
        "station_status": new_status,
        "data": scan.model_dump(),
    }

@app.post("/api/mechanic/call")
def call_mechanic(req: MechanicCallRequest):
    conn = get_db()
    conn.execute(
        "INSERT INTO mechanic_alerts (station_id, worker_id, issue, status) VALUES (?, ?, ?, 'open')",
        (req.station_id, req.worker_id, req.issue),
    )
    conn.execute("UPDATE stations SET status = 'bottleneck' WHERE station_id = ?", (req.station_id,))
    conn.commit()
    conn.close()
    return {"message": f"Mechanic dispatched to {req.station_id}"}

@app.post("/api/mechanic/resolve/{alert_id}")
def resolve_mechanic_alert(alert_id: int, role: str = Depends(verify_role(["supervisor", "admin"]))):
    conn = get_db()
    alert = conn.execute("SELECT station_id FROM mechanic_alerts WHERE id = ?", (alert_id,)).fetchone()
    if alert:
        conn.execute("UPDATE mechanic_alerts SET status = 'resolved' WHERE id = ?", (alert_id,))
        conn.execute("UPDATE stations SET status = 'optimal' WHERE station_id = ?", (alert["station_id"],))
        recalculate_line_efficiency(conn)
    conn.commit()
    conn.close()
    return {"message": "Machine breakdown resolved"}

@app.post("/api/supervisor/reallocate")
def accept_reallocation(role: str = Depends(verify_role(["supervisor", "admin"]))):
    conn = get_db()
    bottlenecks = conn.execute("SELECT * FROM stations WHERE status != 'optimal'").fetchall()
    for st in bottlenecks:
        balanced_time = round(st["target_smv"] * 0.98, 1)
        conn.execute(
            "UPDATE stations SET actual_cycle_time = ?, wip_count = 6, status = 'optimal' WHERE station_id = ?",
            (balanced_time, st["station_id"]),
        )

    new_efficiency = recalculate_line_efficiency(conn)
    conn.execute(
        "UPDATE line_config SET reallocation_status = 'accepted', line_efficiency = ? WHERE id = 1",
        (new_efficiency,),
    )
    conn.commit()
    conn.close()
    return {"message": "Line balanced & bottleneck resolved!", "line_efficiency": new_efficiency}

@app.post("/api/admin/style")
def update_style_config(config: StyleConfigRequest, role: str = Depends(verify_role(["admin"]))):
    conn = get_db()
    conn.execute(
        """
        UPDATE line_config
        SET current_style = ?, fabric_type = ?, target_smv = ?, learning_curve_day = 1, reallocation_status = 'pending'
        WHERE id = 1
        """,
        (config.style_code, config.fabric_type, config.target_smv),
    )
    conn.commit()
    conn.close()
    return {"message": "Style updated in SQLite successfully"}

@app.post("/api/reset")
def reset_demo_data(role: str = Depends(verify_role(["admin"]))):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM scans")
    cursor.execute("DELETE FROM mechanic_alerts")
    seed_stations(cursor)
    cursor.execute("""
        UPDATE line_config
        SET current_style = 'ST-402', fabric_type = 'Pique Cotton', target_smv = 14.5,
            learning_curve_day = 2, line_efficiency = 84.2, daily_output_pcs = 840, total_defects = 12, reallocation_status = 'pending'
        WHERE id = 1
    """)
    conn.commit()
    conn.close()
    return {"message": "Demo data reset to initial state"}