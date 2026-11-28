import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import {
  Activity, Users, Shirt, Package, TrendingUp, AlertTriangle, Dna, Send, Bot,
  Cpu, Check, X, RotateCcw, BarChart3, QrCode, ShieldCheck, Tablet, Settings,
  LogOut, Lock, ArrowRight, Eye, EyeOff, Wrench, Download, KeyRound, CheckCircle2,
  Sun, Moon, ShieldAlert, Sparkles
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LineSense — Smart Apparel Line Balancing" },
      { name: "description", content: "Live sewing line heat-map, AI bottleneck prediction and role-based factory command center." },
    ],
  }),
  component: Index,
});

type Role = "supervisor" | "worker" | "admin";
type Status = "ok" | "warn" | "crit" | "stab";
type Theme = "dark" | "light";

type Station = {
  id: string;
  op: string;
  worker: string;
  targetSmv: number;
  cycle: number;
  wip: number;
  status: Status;
};

type BackendStation = {
  station_id: string;
  operation_name: string;
  worker_name: string;
  target_smv: number;
  actual_cycle_time: number;
  wip_count: number;
  status: string;
};

type ScanRecord = {
  id: number;
  station_id: string;
  worker_id: string;
  bundle_id: string;
  cycle_time_sec: number;
  defect_pcs: number;
  created_at: string;
};

type MechanicAlert = {
  id: number;
  station_id: string;
  worker_id: string;
  issue: string;
  status: string;
  created_at: string;
};

const fallbackStations: Station[] = [
  { id: "M-01", op: "Front Placket Fuse", worker: "Nimal P.", targetSmv: 38, cycle: 36.5, wip: 4, status: "ok" },
  { id: "M-02", op: "Shoulder Join", worker: "Kamani S.", targetSmv: 42, cycle: 41.0, wip: 5, status: "ok" },
  { id: "M-03", op: "Collar Run & Turn", worker: "Sunil K.", targetSmv: 50, cycle: 49.0, wip: 6, status: "ok" },
  { id: "M-04", op: "Collar Top Stitch", worker: "Dilani R.", targetSmv: 45, cycle: 44.2, wip: 5, status: "ok" },
  { id: "M-05", op: "Collar Attach", worker: "Saman W.", targetSmv: 55, cycle: 66.5, wip: 19, status: "crit" },
  { id: "M-06", op: "Sleeve Hemming", worker: "Chathuri M.", targetSmv: 35, cycle: 34.0, wip: 4, status: "ok" },
  { id: "M-07", op: "Sleeve Attach", worker: "Kasun B.", targetSmv: 60, cycle: 58.5, wip: 7, status: "ok" },
  { id: "M-08", op: "Side Seam Overlock", worker: "Nadeesha T.", targetSmv: 52, cycle: 56.0, wip: 13, status: "warn" },
  { id: "M-09", op: "Armhole Top Stitch", worker: "Ruwan J.", targetSmv: 48, cycle: 47.0, wip: 6, status: "ok" },
  { id: "M-10", op: "Bottom Hemming", worker: "Thilini G.", targetSmv: 40, cycle: 39.2, wip: 5, status: "ok" },
  { id: "M-11", op: "Buttonhole & Attach", worker: "Prasad L.", targetSmv: 44, cycle: 43.5, wip: 4, status: "ok" },
  { id: "M-12", op: "Final Thread Trim & QC", worker: "Sanduni H.", targetSmv: 46, cycle: 45.0, wip: 3, status: "ok" },
];

function mapBackendStations(backendStations: BackendStation[], reallocated: boolean): Station[] {
  return backendStations.map((st) => {
    let mappedStatus: Status = "ok";
    if (st.status === "bottleneck") mappedStatus = "crit";
    else if (st.status === "warning") mappedStatus = "warn";
    else if (reallocated && st.station_id === "M-05") mappedStatus = "stab";

    return {
      id: st.station_id,
      op: st.operation_name,
      worker: reallocated && st.station_id === "M-05" ? `${st.worker_name} + Kamal P.` : st.worker_name,
      targetSmv: st.target_smv,
      cycle: st.actual_cycle_time,
      wip: st.wip_count,
      status: mappedStatus,
    };
  });
}

const statusStyle: Record<Status, { border: string; dot: string; text: string; bar: string; label: string }> = {
  ok: { border: "border-success/40 glow-success", dot: "bg-success", text: "text-success", bar: "bg-success", label: "Optimal" },
  warn: { border: "border-warning/50 glow-warning", dot: "bg-warning", text: "text-warning", bar: "bg-warning", label: "Warning" },
  crit: { border: "border-danger glow-danger", dot: "bg-danger", text: "text-danger", bar: "bg-danger", label: "Bottleneck" },
  stab: { border: "border-warning/60 glow-warning", dot: "bg-warning animate-pulse", text: "text-warning", bar: "bg-warning", label: "Stabilizing" },
};

const ROLE_META: Record<Role, { title: string; badge: string; inputLabel: string; placeholder: string; isPin: boolean; demoSecret: string; desc: string }> = {
  supervisor: {
    title: "Line Supervisor",
    badge: "SUPERVISOR CONSOLE",
    inputLabel: "Supervisor Password",
    placeholder: "Enter password...",
    isPin: false,
    demoSecret: "sup@2026",
    desc: "Line heat-map, breakdown alerts, DHU quality & worker reallocation.",
  },
  worker: {
    title: "Sewing Operator",
    badge: "STATION TABLET",
    inputLabel: "Operator 4-Digit PIN",
    placeholder: "••••",
    isPin: true,
    demoSecret: "2222",
    desc: "Machine QR bundle scanner, defect logging & mechanic alert terminal.",
  },
  admin: {
    title: "Industrial Engineer / Admin",
    badge: "IE & SMV ADMIN",
    inputLabel: "Admin Password",
    placeholder: "Enter password...",
    isPin: false,
    demoSecret: "admin@2026",
    desc: "Style changeover setup, security credentials & database management.",
  },
};

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors"
    >
      {theme === "dark" ? <Sun className="size-3.5 text-warning" /> : <Moon className="size-3.5 text-primary" />}
      <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}

function Index() {
  const [role, setRole] = useState<Role | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "dark";
    return (localStorage.getItem("linesense_theme") as Theme) || "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    localStorage.setItem("linesense_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  useEffect(() => {
    const savedRole = sessionStorage.getItem("linesense_role") as Role | null;
    const savedToken = sessionStorage.getItem("linesense_token");

    if (savedRole && savedToken) {
      fetch(`${API_URL}/api/auth/verify`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Unauthorized");
          return res.json();
        })
        .then((data) => {
          if (data.role === savedRole) {
            setRole(savedRole);
            setToken(savedToken);
          } else {
            throw new Error("Role mismatch");
          }
        })
        .catch(() => {
          sessionStorage.removeItem("linesense_role");
          sessionStorage.removeItem("linesense_token");
          setRole(null);
          setToken(null);
        })
        .finally(() => setCheckingAuth(false));
    } else {
      setCheckingAuth(false);
    }
  }, []);

  const handleLoginSuccess = (selectedRole: Role, authToken: string) => {
    setRole(selectedRole);
    setToken(authToken);
    sessionStorage.setItem("linesense_role", selectedRole);
    sessionStorage.setItem("linesense_token", authToken);
    toast.success(`Authenticated as ${ROLE_META[selectedRole].title}`);
  };

  const logout = async () => {
    if (token) {
      fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setRole(null);
    setToken(null);
    setSecurityModalOpen(false);
    sessionStorage.removeItem("linesense_role");
    sessionStorage.removeItem("linesense_token");
    toast("Session closed");
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background font-mono text-sm text-muted-foreground">
        Connecting to LineSense telemetry server...
      </div>
    );
  }

  if (!role) {
    return <LoginPortal onLogin={handleLoginSuccess} theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-6 py-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-md bg-primary/15 text-primary">
              <Cpu className="size-4" />
            </div>
            <div>
              <div className="text-sm font-semibold">LineSense</div>
              <div className="font-mono text-[10px] text-muted-foreground">LINE 1 · SHIFT A</div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-primary">
            <Lock className="size-3" />
            {ROLE_META[role].badge}
          </span>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 font-mono text-xs text-muted-foreground mr-2">
              <span className="size-2 rounded-full bg-success glow-success" /> IoT LIVE
            </div>

            {role === "admin" && (
              <button
                onClick={() => setSecurityModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
              >
                <KeyRound className="size-3.5" /> Security & Access
              </button>
            )}

            <ThemeToggle theme={theme} onToggle={toggleTheme} />

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <LogOut className="size-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] p-6">
        {role === "supervisor" && <Supervisor token={token} onSessionExpired={logout} />}
        {role === "worker" && <WorkerStation />}
        {role === "admin" && <AdminSetup token={token} onSessionExpired={logout} />}
      </main>

      {role === "admin" && securityModalOpen && (
        <SecurityModal
          token={token}
          onClose={() => setSecurityModalOpen(false)}
          onSessionExpired={logout}
        />
      )}
    </div>
  );
}

function LoginPortal({
  onLogin,
  theme,
  onToggleTheme,
}: {
  onLogin: (r: Role, token: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const [selected, setSelected] = useState<Role>("supervisor");
  const [secret, setSecret] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSelectRole = (r: Role) => {
    setSelected(r);
    setSecret("");
    setShowPass(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: selected, password: secret }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.detail || "Authentication failed");
        return;
      }
      onLogin(selected, data.token);
    } catch {
      toast.error("Backend waking up or unreachable — please wait 15s and retry.");
    } finally {
      setLoading(false);
    }
  };

  const meta = ROLE_META[selected];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-6 transition-colors">
      <div className="absolute right-6 top-6">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="w-full max-w-3xl space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/15 text-primary">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">LineSense Secure Access Portal</h1>
          <p className="text-sm text-muted-foreground">
            Role-Based Access Control (RBAC) · Select your terminal and authenticate
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {(["supervisor", "worker", "admin"] as Role[]).map((r) => {
            const active = selected === r;
            const Icon = r === "supervisor" ? ShieldCheck : r === "worker" ? Tablet : Settings;
            return (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className={`grid size-9 place-items-center rounded-lg ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      <Icon className="size-4" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
                      <Lock className="size-2.5" /> {ROLE_META[r].isPin ? "PIN Auth" : "Password"}
                    </span>
                  </div>
                  <div className="mt-4 font-semibold">{ROLE_META[r].title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{ROLE_META[r].desc}</p>
                </div>
                <div className="mt-4 font-mono text-[11px] text-primary">
                  {active ? "● Selected" : "Click to select →"}
                </div>
              </button>
            );
          })}
        </div>

        <Card className="mx-auto max-w-md p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <Lock className="size-3.5" /> {meta.inputLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setSecret(meta.demoSecret)}
                  className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary hover:bg-primary/20 transition-colors"
                >
                  <Sparkles className="size-2.5" /> Fill Demo Key
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  inputMode={meta.isPin ? "numeric" : "text"}
                  maxLength={meta.isPin ? 8 : 64}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={meta.placeholder}
                  required
                  autoFocus
                  className={`w-full rounded-md border border-input bg-background px-3 py-2 pr-10 font-mono outline-none focus:ring-1 focus:ring-ring ${
                    meta.isPin ? "text-center text-lg tracking-[0.4em]" : "text-sm"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Authenticating..." : `Launch ${meta.title}`} <ArrowRight className="size-4" />
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}

function SecurityModal({
  token,
  onClose,
  onSessionExpired,
}: {
  token: string | null;
  onClose: () => void;
  onSessionExpired: () => void;
}) {
  const [targetRole, setTargetRole] = useState<Role>("supervisor");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [updating, setUpdating] = useState(false);

  const isWorkerPin = targetRole === "worker";
  const minLen = isWorkerPin ? 4 : 6;

  const getStrength = () => {
    if (!newPassword) return { label: "Empty", color: "bg-muted", width: "0%" };
    if (newPassword.length < minLen) return { label: "Too Short", color: "bg-danger", width: "25%" };
    if (isWorkerPin) return { label: "Valid PIN", color: "bg-success", width: "100%" };
    const hasNum = /\d/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
    if (newPassword.length >= 8 && hasNum && hasSpecial) return { label: "Strong", color: "bg-success", width: "100%" };
    return { label: "Moderate", color: "bg-warning", width: "65%" };
  };

  const strength = getStrength();

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < minLen) {
      toast.error(`Minimum ${minLen} characters required`);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords / PINs do not match");
      return;
    }

    setUpdating(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target_role: targetRole,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (res.status === 401 || res.status === 403) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        toast.error(data.detail || "Failed to update credentials");
        return;
      }

      toast.success(`Credentials updated for ${ROLE_META[targetRole].title}`, {
        description: "Active sessions for that role have been invalidated.",
      });
      setNewPassword("");
      setConfirmPassword("");
      if (targetRole === "admin") {
        onSessionExpired();
      } else {
        onClose();
      }
    } catch {
      toast.error("Backend connection error");
    } finally {
      setUpdating(false);
    }
  };

  const handleRevokeAll = async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/revoke-all`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast.warning("All active sessions revoked. Logging out...");
        onSessionExpired();
      }
    } catch {
      toast.error("Failed to revoke sessions");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="grid size-8 place-items-center rounded-lg bg-primary/15 text-primary">
              <KeyRound className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Security & Access Control</h3>
              <p className="text-[11px] text-muted-foreground">PBKDF2-SHA256 Encrypted Credential Vault</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Target Terminal Role
            </label>
            <select
              value={targetRole}
              onChange={(e) => {
                setTargetRole(e.target.value as Role);
                setNewPassword("");
                setConfirmPassword("");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="supervisor">Line Supervisor (Password)</option>
              <option value="worker">Sewing Operator Tablet (PIN)</option>
              <option value="admin">Industrial Engineer / Admin (Password)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="uppercase tracking-wider text-muted-foreground">
                New {isWorkerPin ? "Operator PIN (Min 4 digits)" : "Password (Min 6 chars)"}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{strength.label}</span>
            </div>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                inputMode={isWorkerPin ? "numeric" : "text"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isWorkerPin ? "e.g. 4589" : "Enter new password..."}
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 pr-10 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className={`h-full transition-all duration-300 ${strength.color}`} style={{ width: strength.width }} />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Confirm New {isWorkerPin ? "PIN" : "Password"}
            </label>
            <input
              type={showPass ? "text" : "password"}
              inputMode={isWorkerPin ? "numeric" : "text"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter to confirm..."
              required
              className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-border py-2 text-xs font-medium hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updating}
              className="flex-1 rounded-md bg-primary py-2 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {updating ? "Updating..." : "Save Credentials"}
            </button>
          </div>
        </form>

        <div className="border-t border-border pt-3 flex items-center justify-between">
          <div className="text-[11px] text-muted-foreground">Emergency Session Control</div>
          <button
            type="button"
            onClick={handleRevokeAll}
            className="inline-flex items-center gap-1 rounded-md border border-danger/40 bg-danger/10 px-2.5 py-1 text-[11px] font-medium text-danger hover:bg-danger/20"
          >
            <ShieldAlert className="size-3" /> Force Logout All Devices
          </button>
        </div>
      </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border bg-card p-4 ${className}`}>{children}</div>;
}

function Supervisor({ token, onSessionExpired }: { token: string | null; onSessionExpired: () => void }) {
  const [stations, setStations] = useState<Station[]>(fallbackStations);
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([]);
  const [mechanicAlerts, setMechanicAlerts] = useState<MechanicAlert[]>([]);
  const [decision, setDecision] = useState<"pending" | "accepted" | "ignored">("pending");
  const [efficiency, setEfficiency] = useState(84.2);
  const [dailyOutput, setDailyOutput] = useState(840);
  const [dhuRate, setDhuRate] = useState(1.43);
  const [styleCode, setStyleCode] = useState("ST-402");
  const [targetSmv, setTargetSmv] = useState(14.5);
  const [learningDay, setLearningDay] = useState(2);

  const bottleneckStation = stations.find((s) => s.status === "crit") || stations.find((s) => s.id === "M-05") || stations[4];

  useEffect(() => {
    const fetchLiveDashboard = async () => {
      try {
        const res = await fetch(`${API_URL}/api/dashboard`);
        if (!res.ok) return;
        const data = await res.json();

        setEfficiency(data.line_efficiency);
        setDailyOutput(data.daily_output_pcs);
        setDhuRate(data.dhu_rate ?? 1.43);
        setStyleCode(data.current_style);
        setTargetSmv(data.target_smv);
        setLearningDay(data.learning_curve_day);
        setRecentScans(data.recent_scans || []);
        setMechanicAlerts(data.mechanic_alerts || []);

        const isAccepted = data.reallocation_status === "accepted";
        if (isAccepted) {
          setDecision("accepted");
        } else if (decision === "accepted") {
          setDecision("pending");
        }

        if (data.stations && data.stations.length > 0) {
          setStations(mapBackendStations(data.stations, isAccepted));
        }
      } catch (err) {
        console.error("Backend fetch error:", err);
      }
    };

    fetchLiveDashboard();
    const interval = setInterval(fetchLiveDashboard, 3000);
    return () => clearInterval(interval);
  }, [decision]);

  const accept = async () => {
    try {
      const res = await fetch(`${API_URL}/api/supervisor/reallocate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 || res.status === 403) {
        toast.error("Session expired or unauthorized");
        onSessionExpired();
        return;
      }
      if (res.ok) {
        setDecision("accepted");
        const data = await res.json();
        if (data.line_efficiency) setEfficiency(data.line_efficiency);
        toast.success("Reallocation accepted & synced", {
          description: `Kamal Perera notified → balancing bottleneck at ${bottleneckStation.id}.`,
        });
      }
    } catch {
      toast.error("Failed to sync decision to backend");
    }
  };

  const resolveMechanic = async (alertId: number, stationId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/mechanic/resolve/${alertId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 || res.status === 403) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        setMechanicAlerts((prev) => prev.filter((a) => a.id !== alertId));
        toast.success(`Breakdown at ${stationId} marked resolved!`);
      }
    } catch {
      toast.error("Failed to resolve alert");
    }
  };

  const downloadCsvReport = () => {
    const headers = ["Station ID,Operation,Operator,Target SMV (s),Actual Cycle (s),WIP Bundles,Status"];
    const rows = stations.map(
      (s) => `${s.id},"${s.op}","${s.worker}",${s.targetSmv},${s.cycle},${s.wip},${s.status}`
    );
    const summary = [
      "",
      `Style Code,${styleCode}`,
      `Line Efficiency,${efficiency}%`,
      `Daily Output,${dailyOutput} pcs`,
      `Quality DHU,${dhuRate}%`,
    ];
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows, ...summary].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LineSense_Shift_Report_${styleCode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Shift Production CSV Report downloaded!");
  };

  const outputPct = Math.min(100, Math.round((dailyOutput / 1200) * 100));

  return (
    <div className="space-y-6">
      {mechanicAlerts.length > 0 && (
        <div className="rounded-xl border border-danger bg-danger/10 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-danger">
            <Wrench className="size-4 animate-bounce" /> Active Machine Breakdown Alerts ({mechanicAlerts.length})
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {mechanicAlerts.map((al) => (
              <div key={al.id} className="flex items-center justify-between rounded-lg border border-danger/30 bg-background/80 px-3 py-2 text-sm">
                <div>
                  <span className="font-mono font-bold text-danger">{al.station_id}</span> · <b>{al.worker_id}</b>: {al.issue}
                </div>
                <button
                  onClick={() => resolveMechanic(al.id, al.station_id)}
                  className="inline-flex items-center gap-1 rounded bg-success px-2.5 py-1 text-xs font-medium text-primary-foreground hover:opacity-90"
                >
                  <CheckCircle2 className="size-3.5" /> Mark Fixed
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground">
          Real-time telemetry synced with SQLite · Polling every 3s
        </div>
        <button
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"
        >
          <Download className="size-3.5 text-primary" /> Export Shift Report (.CSV)
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <Kpi icon={<Activity className="size-4" />} label="Line Efficiency" />
          <div className="mt-2 flex items-end gap-2">
            <span className="font-mono text-3xl font-semibold">{efficiency.toFixed(1)}%</span>
            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs text-success"><TrendingUp className="size-3" />Live</span>
          </div>
        </Card>
        <Card>
          <Kpi icon={<Users className="size-4" />} label="Quality · DHU Rate" />
          <div className="mt-2 flex items-end gap-2">
            <span className={`font-mono text-3xl font-semibold ${dhuRate > 2.5 ? "text-danger" : "text-foreground"}`}>
              {dhuRate.toFixed(2)}%
            </span>
            <span className="mb-1 text-xs text-muted-foreground">Target &lt; 2.5%</span>
          </div>
        </Card>
        <Card>
          <Kpi icon={<Shirt className="size-4" />} label="Current Style & SMV" />
          <div className="mt-2 text-sm font-semibold">Polo T-Shirt #{styleCode}</div>
          <div className="font-mono text-lg">SMV: {targetSmv} mins</div>
          <div className="mt-1 inline-block rounded bg-warning/15 px-2 py-0.5 text-[11px] text-warning">Day {learningDay} of Changeover</div>
        </Card>
        <Card>
          <Kpi icon={<Package className="size-4" />} label="Daily Output (Live)" />
          <div className="mt-2 font-mono text-3xl font-semibold">{dailyOutput.toLocaleString()}<span className="text-lg text-muted-foreground"> / 1,200 pcs</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${outputPct}%` }} /></div>
          <div className="mt-1 flex justify-between font-mono text-xs text-muted-foreground">
            <span>+{recentScans.length} live bundles</span>
            <span>{outputPct}%</span>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6 min-w-0">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Live Sewing Line Heat-Map</h2>
                <p className="text-xs text-muted-foreground">Production flow M-01 → M-12 · live SQLite bottleneck detection</p>
              </div>
              <div className="flex gap-3 text-xs">
                {(["ok", "warn", "crit"] as Status[]).map((s) => (
                  <span key={s} className="flex items-center gap-1.5 text-muted-foreground"><span className={`size-2 rounded-full ${statusStyle[s].dot}`} />{statusStyle[s].label}</span>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto pb-3">
              <div className="flex items-stretch gap-0 p-2">
                {stations.map((s, i) => (
                  <div key={s.id} className="flex items-center">
                    <StationCard s={s} />
                    {i < stations.length - 1 && <div className="h-px w-5 bg-border" />}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <YamazumiChart stations={stations} />

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-danger/50">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-danger"><AlertTriangle className="size-4" />High Priority · Predictive Alert</div>
              <p className="mt-3 text-sm">
                <span className="font-mono text-primary">Bottleneck Engine:</span>{" "}
                {bottleneckStation.status === "crit"
                  ? <>Active Bottleneck at <b>{bottleneckStation.id} ({bottleneckStation.op})</b> · Cycle {bottleneckStation.cycle}s vs {bottleneckStation.targetSmv}s target.</>
                  : <>All stations stabilized. Monitoring <b>{bottleneckStation.id}</b> for cycle drift.</>}
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-danger transition-all" style={{ width: bottleneckStation.status === "crit" ? "89%" : "24%" }} />
                </div>
                <span className="font-mono text-sm text-danger">{bottleneckStation.status === "crit" ? "89%" : "24%"}</span>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">Features: WIP queue ({bottleneckStation.wip} bdl), cycle-time drift, changeover day</div>
            </Card>
            <Card className="border-primary/40">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary"><Dna className="size-4" />Genetic Algorithm Recommendation</div>
              <p className="mt-3 text-sm">Suggested Action: Reallocate <b>Kamal Perera</b> (Skill Level 5/5, Fatigue: 1/2 shifts used) from Line 2 (M-03) to Line 1 (<b>{bottleneckStation.id}</b>).</p>
              <p className="mt-2 text-sm">Expected Efficiency Gain: <span className="font-mono font-semibold text-success">+6.4%</span></p>
              {decision === "pending" ? (
                <div className="mt-4 flex gap-2">
                  <button onClick={accept} className="inline-flex items-center gap-1.5 rounded-md bg-success px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"><Check className="size-4" />Accept & Notify</button>
                  <button onClick={() => { setDecision("ignored"); toast("Recommendation ignored"); }} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent"><X className="size-4" />Ignore</button>
                </div>
              ) : (
                <div className={`mt-4 text-sm ${decision === "accepted" ? "text-success" : "text-muted-foreground"}`}>
                  {decision === "accepted" ? `✓ Accepted — Line balanced & bottleneck resolved` : "Ignored by supervisor"}
                </div>
              )}
            </Card>
          </div>

          <LiveScanLog scans={recentScans} />
        </div>
        <Copilot stations={stations} efficiency={efficiency} />
      </div>
    </div>
  );
}

function YamazumiChart({ stations }: { stations: Station[] }) {
  const maxSec = Math.max(80, ...stations.map((s) => Math.max(s.cycle, s.targetSmv)));

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="size-4 text-primary" />
          <div>
            <h2 className="font-semibold">Yamazumi Line Balance Chart (Actual Cycle vs Target SMV)</h2>
            <p className="text-xs text-muted-foreground">Bars exceeding the target marker indicate bottleneck risk</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-success" />Optimal</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-danger" />Bottleneck</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-3 bg-foreground" />Target SMV</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-2 pt-2">
        {stations.map((s) => {
          const cyclePct = Math.min(100, Math.round((s.cycle / maxSec) * 100));
          const targetPct = Math.min(100, Math.round((s.targetSmv / maxSec) * 100));
          const st = statusStyle[s.status];

          return (
            <div key={s.id} className="flex flex-col items-center group">
              <div className="font-mono text-[10px] text-muted-foreground mb-1">{s.cycle}s</div>
              <div className="relative flex h-36 w-full max-w-[36px] items-end rounded-md bg-muted/50 p-1">
                <div
                  className={`w-full rounded-sm transition-all duration-500 ${st.bar}`}
                  style={{ height: `${cyclePct}%` }}
                  title={`${s.id} (${s.op}): Actual ${s.cycle}s / Target ${s.targetSmv}s`}
                />
                <div
                  className="absolute left-0 right-0 border-t-2 border-dashed border-foreground/80 z-10 pointer-events-none"
                  style={{ bottom: `${targetPct}%` }}
                  title={`Target SMV: ${s.targetSmv}s`}
                />
              </div>
              <div className="mt-1.5 font-mono text-[11px] font-semibold">{s.id}</div>
              <div className="font-mono text-[9px] text-muted-foreground">T:{s.targetSmv}s</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function LiveScanLog({ scans }: { scans: ScanRecord[] }) {
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <QrCode className="size-4 text-primary" />
          <div>
            <h2 className="font-semibold">Live QR Bundle Scan Log (SQLite Telemetry)</h2>
            <p className="text-xs text-muted-foreground">Real-time operator scans persisted in line_balancing.db</p>
          </div>
        </div>
        <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-xs text-primary">
          {scans.length} Recorded
        </span>
      </div>

      {scans.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
          No live QR scans recorded yet. Open <b>Sewing Operator</b> terminal in another tab and complete a bundle!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="py-2">Bundle ID</th>
                <th>Station</th>
                <th>Operator</th>
                <th>Cycle Time</th>
                <th>Defects</th>
                <th>Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {scans.slice(0, 6).map((sc) => (
                <tr key={sc.id} className="border-b border-border/50 last:border-0">
                  <td className="py-2 font-semibold text-primary">{sc.bundle_id}</td>
                  <td>{sc.station_id}</td>
                  <td className="font-sans">{sc.worker_id}</td>
                  <td>{sc.cycle_time_sec}s</td>
                  <td className={sc.defect_pcs > 0 ? "text-danger font-bold" : "text-muted-foreground"}>{sc.defect_pcs} pcs</td>
                  <td className="text-muted-foreground">{sc.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Kpi({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">{icon}{label}</div>;
}

function StationCard({ s }: { s: Station }) {
  const st = statusStyle[s.status];
  return (
    <button onClick={() => toast(`${s.id} · ${s.op}`, { description: `${s.worker} · ${s.cycle}s cycle (Target ${s.targetSmv}s) · ${s.wip} bundles WIP` })}
      className={`w-44 shrink-0 rounded-lg border bg-background/60 p-3 text-left transition-transform hover:-translate-y-0.5 ${st.border}`}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-semibold">{s.id}</span>
        <span className={`flex items-center gap-1 text-[10px] ${st.text}`}><span className={`size-1.5 rounded-full ${st.dot}`} />{st.label}</span>
      </div>
      <div className="mt-1 text-sm font-medium truncate">{s.op}</div>
      <div className="text-xs text-muted-foreground">{s.worker}</div>
      <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
        <div><div className="text-[10px] text-muted-foreground">CYCLE</div><span className={st.text}>{s.cycle}s</span></div>
        <div><div className="text-[10px] text-muted-foreground">WIP</div>{s.wip} bdl</div>
      </div>
      {s.status === "crit" && (
        <div className="mt-2 rounded bg-danger/15 px-2 py-1 text-[10px] font-semibold text-danger">
          {s.wip} Bundles Queued (CRITICAL)<br />Target: {s.targetSmv}s
        </div>
      )}
      {s.status === "stab" && <div className="mt-2 rounded bg-warning/15 px-2 py-1 text-[10px] text-warning">Support operator inbound · WIP draining</div>}
    </button>
  );
}

type Msg = { role: "user" | "ai"; text: string };

function Copilot({ stations, efficiency }: { stations: Station[]; efficiency: number }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "user", text: "Why is M-05 slowing down?" },
    { role: "ai", text: "Due to Day-2 Style Changeover on thick pique cotton fabric, actual cycle time is above target SMV. WIP has built up in the queue." },
    { role: "user", text: "Who can I move to help?" },
    { role: "ai", text: "Kamal Perera (Line 2, M-03) has skill 5/5 and only 1/2 shifts used. Moving him resolves the bottleneck and boosts efficiency." },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, typing]);

  const reply = (q: string) => {
    const l = q.toLowerCase();
    const crit = stations.find((s) => s.status === "crit");
    if (l.includes("m-05") || l.includes("slow") || l.includes("bottleneck")) {
      return crit
        ? `${crit.id} (${crit.op}) is running at ${crit.cycle}s vs ${crit.targetSmv}s target with ${crit.wip} bundles in WIP. Reallocating a float operator is recommended.`
        : "No critical bottlenecks detected right now. All stations are running within acceptable cycle limits.";
    }
    if (l.includes("target") || l.includes("output")) {
      return `Current line efficiency is ${efficiency.toFixed(1)}%. Keeping bottlenecks clear puts you on track for ~1,165 pcs by shift end.`;
    }
    if (l.includes("fatigue") || l.includes("break")) {
      return "Highest fatigue risk: operators on high-WIP stations (M-05, M-08). Suggest a 10-min micro-break rotation after reallocation.";
    }
    return `Analysing live SQLite telemetry… Line 1 is at ${efficiency.toFixed(1)}% efficiency. ${crit ? `Main constraint: ${crit.id} (${crit.op}).` : "Line flow is balanced."}`;
  };

  const send = (text: string) => {
    if (!text.trim() || typing) return;
    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setTyping(true);
    setTimeout(() => { setMsgs((m) => [...m, { role: "ai", text: reply(text) }]); setTyping(false); }, 600);
  };

  return (
    <Card className="flex h-[760px] flex-col p-0">
      <div className="flex items-center gap-2 border-b border-border p-4">
        <div className="grid size-8 place-items-center rounded-md bg-primary/15 text-primary"><Bot className="size-4" /></div>
        <div><div className="text-sm font-semibold">Line Copilot AI</div><div className="text-[11px] text-success">● Online · grounded on Line 1 telemetry</div></div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground" : "max-w-[95%] text-sm leading-relaxed text-foreground"}>{m.text}</div>
          </div>
        ))}
        {typing && <div className="text-xs text-muted-foreground animate-pulse">Copilot is thinking…</div>}
        <div ref={end} />
      </div>
      <div className="border-t border-border p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {["Will we hit today's target?", "Fatigue risks?", "Why is M-05 slow?"].map((c) => (
            <button key={c} onClick={() => send(c)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-primary">{c}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about the line…" className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring" />
          <button type="submit" className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground" aria-label="Send"><Send className="size-4" /></button>
        </form>
      </div>
    </Card>
  );
}

function WorkerStation() {
  const [stations, setStations] = useState<Station[]>(fallbackStations);
  const [selectedId, setSelectedId] = useState("M-05");
  const [cycleInput, setCycleInput] = useState("64.0");
  const [defectInput, setDefectInput] = useState("0");
  const [issueType, setIssueType] = useState("Thread Break / Tension Issue");
  const [bundleNo, setBundleNo] = useState(2214);

  const loadStations = () => {
    fetch(`${API_URL}/api/dashboard`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stations?.length) {
          setStations(mapBackendStations(data.stations, data.reallocation_status === "accepted"));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadStations();
    const interval = setInterval(loadStations, 4000);
    return () => clearInterval(interval);
  }, []);

  const currentStation = stations.find((s) => s.id === selectedId) || stations[4];

  const handleStationChange = (id: string) => {
    setSelectedId(id);
    const st = stations.find((s) => s.id === id);
    if (st) setCycleInput(String(st.cycle));
  };

  const completeBundle = async () => {
    const bundleId = `B-${bundleNo}`;
    const cycleVal = parseFloat(cycleInput) || currentStation.cycle;
    const defectVal = parseInt(defectInput) || 0;
    setBundleNo((n) => n + 1);
    setDefectInput("0");
    try {
      const res = await fetch(`${API_URL}/api/scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          station_id: currentStation.id,
          worker_id: currentStation.worker,
          bundle_id: bundleId,
          cycle_time_sec: cycleVal,
          defect_pcs: defectVal,
        }),
      });
      if (res.ok) {
        const result = await res.json();
        loadStations();
        toast.success(`Bundle #${bundleId} scanned at ${currentStation.id} (+50 pcs)`, {
          description: `Status: ${result.station_status?.toUpperCase()} · Defects: ${defectVal} pcs`,
        });
      }
    } catch {
      toast.error("Backend connect une na");
    }
  };

  const triggerMechanicCall = async () => {
    try {
      const res = await fetch(`${API_URL}/api/mechanic/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          station_id: currentStation.id,
          worker_id: currentStation.worker,
          issue: issueType,
        }),
      });
      if (res.ok) {
        loadStations();
        toast.error(`Mechanic Alert sent for ${currentStation.id}!`, {
          description: `Supervisor notified: ${issueType}`,
        });
      }
    } catch {
      toast.error("Backend connect une na");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Station {currentStation.id} · {currentStation.op}
            </div>
            <select
              value={selectedId}
              onChange={(e) => handleStationChange(e.target.value)}
              className="rounded-md border border-input bg-background px-2.5 py-1 font-mono text-xs"
            >
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.id} — {s.op}</option>
              ))}
            </select>
          </div>
          <div className="mt-2 text-2xl font-semibold">Operator: {currentStation.worker}</div>
          <div className="mt-6 grid grid-cols-3 gap-4 font-mono">
            <div>
              <div className="text-xs text-muted-foreground">CYCLE TIME (SEC)</div>
              <input
                type="number"
                step="0.5"
                value={cycleInput}
                onChange={(e) => setCycleInput(e.target.value)}
                className="mt-1 w-28 rounded-md border border-input bg-background px-2 py-1 text-2xl text-primary"
              />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">DEFECT PCS (50 BDL)</div>
              <input
                type="number"
                min="0"
                max="50"
                value={defectInput}
                onChange={(e) => setDefectInput(e.target.value)}
                className="mt-1 w-24 rounded-md border border-input bg-background px-2 py-1 text-2xl text-warning"
              />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">TARGET SMV</div>
              <div className="mt-1 text-3xl">{currentStation.targetSmv}s</div>
            </div>
          </div>
        </Card>
        <Card className="flex flex-col justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Bundle Queue (WIP)</div>
            <div className={`mt-1 font-mono text-4xl ${currentStation.status === "crit" ? "text-danger" : "text-foreground"}`}>
              {currentStation.wip}
            </div>
            <button onClick={completeBundle} className="mt-4 w-full rounded-md bg-success py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
              Complete Bundle (#B-{bundleNo})
            </button>
          </div>

          <div className="mt-4 border-t border-border pt-3 space-y-2">
            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
            >
              <option value="Thread Break / Tension Issue">Thread Break / Tension Issue</option>
              <option value="Needle Breakage">Needle Breakage</option>
              <option value="Motor / Feed Dog Jam">Motor / Feed Dog Jam</option>
            </select>
            <button onClick={triggerMechanicCall} className="w-full rounded-md border border-danger/50 bg-danger/10 py-2 text-xs font-semibold text-danger hover:bg-danger/20">
              Call Mechanic (Urgent)
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminSetup({ token, onSessionExpired }: { token: string | null; onSessionExpired: () => void }) {
  const [styleCode, setStyleCode] = useState("ST-505");
  const [fabricType, setFabricType] = useState("Heavy Fleece");
  const [targetSmv, setTargetSmv] = useState("16.5");
  const [saving, setSaving] = useState(false);
  const [stations, setStations] = useState<Station[]>(fallbackStations);

  const loadStations = () => {
    fetch(`${API_URL}/api/dashboard`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stations?.length) {
          setStations(mapBackendStations(data.stations, data.reallocation_status === "accepted"));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadStations();
  }, []);

  const handleSaveStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/style`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          style_code: styleCode.trim(),
          fabric_type: fabricType,
          target_smv: parseFloat(targetSmv) || 14.5,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        toast.error("Admin session expired or unauthorized");
        onSessionExpired();
        return;
      }

      if (res.ok) {
        toast.success(`Style #${styleCode} updated & authorized!`, {
          description: `Fabric: ${fabricType} · Target SMV: ${targetSmv} mins`,
        });
      } else {
        toast.error("Style update une na—values check karanna.");
      }
    } catch {
      toast.error("Python backend eka connect wenne na.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetSystem = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reset`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 || res.status === 403) {
        toast.error("Admin session expired or unauthorized");
        onSessionExpired();
        return;
      }
      if (res.ok) {
        loadStations();
        toast.success("Database reset to initial factory defaults!");
      }
    } catch {
      toast.error("Backend connect une na");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Change Active Style & SMV Configuration (Line 1)</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Protected Admin terminal · Token-authenticated changes sync immediately to Line 1.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetSystem}
            className="inline-flex items-center gap-1.5 rounded-md border border-danger/40 bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/20"
          >
            <RotateCcw className="size-3.5" /> Reset Line Data
          </button>
        </div>

        <form onSubmit={handleSaveStyle} className="mt-4 grid gap-4 sm:grid-cols-4 items-end">
          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-1">Style Code</label>
            <input
              value={styleCode}
              onChange={(e) => setStyleCode(e.target.value.toUpperCase())}
              placeholder="e.g. ST-505"
              required
              className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-1">Fabric Type</label>
            <select
              value={fabricType}
              onChange={(e) => setFabricType(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="Pique Cotton">Pique Cotton</option>
              <option value="Single Jersey">Single Jersey</option>
              <option value="Heavy Fleece">Heavy Fleece</option>
              <option value="Twill / Denim">Twill / Denim</option>
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-1">Target SMV (mins)</label>
            <input
              type="number"
              step="0.1"
              value={targetSmv}
              onChange={(e) => setTargetSmv(e.target.value)}
              required
              className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Apply Style to Line 1"}
          </button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold">Style #{styleCode} · Operation Breakdown (Live SQLite)</h2>
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr><th className="py-2">Machine</th><th>Operation</th><th>Target SMV (s)</th><th>Actual Cycle (s)</th><th>Assigned</th></tr>
          </thead>
          <tbody className="font-mono">
            {stations.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="py-2">{s.id}</td>
                <td className="font-sans">{s.op}</td>
                <td>{s.targetSmv}s</td>
                <td>{s.cycle}s</td>
                <td className="font-sans">{s.worker}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}