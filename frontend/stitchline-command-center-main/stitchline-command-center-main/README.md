# 🧵 LineSense – Apparel Line Balancing & Bottleneck Prediction System

**LineSense** is a full-stack industrial engineering and production monitoring dashboard designed for apparel manufacturing floors. It bridges the gap between shop-floor bundle tracking and real-time supervisory decision-making to minimize bottlenecks and optimize line efficiency.

---

## ✨ Key Features

* **📊 Supervisor Dashboard:** Real-time monitoring of line efficiency, daily output (pcs), target SMV, and learning curve progress with automated 3-second live polling.
* **⚡ Bottleneck Alerts & Reallocation:** Instant detection of line imbalances with one-click operator reallocation (`Accept & Notify`) that dynamically updates line performance.
* **👷 Worker Station:** Streamlined QR/bundle completion logging that records cycle times and immediately increments floor output.
* **⚙️ Admin & SMV Setup:** Dynamic configuration for style codes, fabric types, target SMVs, and learning curve resets, plus a database reset option for quick demos.
* **🔐 Role-Based Access Control (RBAC):** Dedicated interfaces for Supervisors, Workers, and Admins with a **1-Click Demo Login** for effortless testing.

---

## 🛠️ Tech Stack

* **Frontend:** React, TypeScript, TanStack Router, Tailwind CSS
* **Backend:** Python, FastAPI, Uvicorn
* **Database:** SQLite (Persistent local storage)

---

## 📂 Project Structure

```text
apparel-line-balancing/
├── backend/
│   ├── main.py              # FastAPI endpoints & SQLite initialization
│   ├── schemas.py           # Pydantic data validation models
│   ├── requirements.txt     # Python dependencies
│   └── line_balancing.db    # Auto-generated SQLite database
├── frontend/
│   └── stitchline-command-center-main/
│       └── src/
│           └── routes/
│               └── index.tsx # Main application views (Supervisor, Worker, Admin)
└── screenshots/
    ├── supervisor.png
    ├── worker.png
    └── admin.png