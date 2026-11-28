import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Worker Station — M-05 Sleeve Attach" },
      { name: "description", content: "Touch-friendly operator station for bundle scanning and live target tracking." },
      { property: "og:title", content: "Worker Station — M-05 Sleeve Attach" },
      { property: "og:description", content: "Scan bundles, track targets and report machine issues from the floor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkerStation,
});

const TARGET = 24;
const PCS = 50;
const ISSUES = ["Needle Break", "Tension Issue", "Mechanic Needed"] as const;

type Scan = { id: string; ts: string; status: "Synced" | "Queued" };

function stamp(d = new Date()) {
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function WorkerStation() {
  const [online, setOnline] = useState(true);
  const [done, setDone] = useState(18);
  const [nextNo, setNextNo] = useState(89);
  const [manual, setManual] = useState("");
  const [flash, setFlash] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const [issueOpen, setIssueOpen] = useState(false);
  const [alertSent, setAlertSent] = useState<string | null>(null);

  const pct = Math.min(100, (done / TARGET) * 100);

  async function scan() {
    const id = manual.trim() || `BND-2026-${String(nextNo).padStart(3, "0")}`;
    if (!manual.trim()) setNextNo((n) => n + 1);
    setManual("");
    setDone((d) => d + 1);
    setFlash((f) => f + 1);

    let scanStatus: Scan["status"] = "Queued";

    // Online nam kelinma Python FastAPI backend ekata data yawanawa
    if (online) {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/scans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            station_id: "M-05",
            worker_id: "W-102",
            bundle_id: id,
            cycle_time_sec: 860.0,
          }),
        });

        if (response.ok) {
          scanStatus = "Synced";
        }
      } catch (error) {
        console.error("Backend connect une na, Queued widihata save una:", error);
      }
    }

    setScans((s) => [{ id, ts: stamp(), status: scanStatus }, ...s].slice(0, 20));
  }

  function report(issue: string) {
    setIssueOpen(false);
    setAlertSent(`${issue} alert sent to supervisor · ${stamp().slice(11)}`);
    setTimeout(() => setAlertSent(null), 4000);
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      {flash > 0 && <div key={flash} className="pointer-events-none fixed inset-0 z-40 bg-success animate-flash" />}

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-card px-6 py-4">
        <p className="text-lg font-semibold">
          Operator: <b>Nimal Perera</b> <span className="text-muted-foreground">|</span> Station: <b>M-05 - Sleeve Attach</b>{" "}
          <span className="text-muted-foreground">|</span> Style: <b>#ST-402</b>
        </p>
        <button
          onClick={() => setOnline((o) => !o)}
          className={`flex min-h-12 items-center gap-3 rounded-full px-5 text-base font-bold ${online ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}`}
        >
          <span className="size-3 rounded-full bg-current" />
          {online ? "Online - Synced" : `Offline Mode - ${2 + scans.filter((s) => s.status === "Queued").length} Scans Queued in IndexedDB`}
        </button>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <section className="rounded-3xl bg-card p-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl font-semibold text-muted-foreground">Today's Bundle Target</h2>
            <p className="text-3xl font-extrabold">
              {done} / {TARGET} Bundles <span className="text-xl text-muted-foreground">({(done * PCS).toLocaleString()} / {(TARGET * PCS).toLocaleString()} pcs)</span>
            </p>
          </div>
          <div className="mt-4 h-10 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-progress transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          {done >= TARGET && <p className="mt-3 text-xl font-bold text-success">🎉 Target reached! Excellent work.</p>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-secondary p-5">
              <p className="text-muted-foreground">Current Efficiency</p>
              <p className="text-4xl font-extrabold text-success">92% <span className="text-2xl">- Great Pace!</span></p>
            </div>
            <div className="rounded-2xl bg-secondary p-5">
              <p className="text-muted-foreground">Avg Cycle Time / Bundle</p>
              <p className="text-4xl font-extrabold">14m 20s <span className="text-xl text-muted-foreground">vs SMV 14m 30s</span></p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border-2 border-primary bg-card p-6 animate-pulse-glow">
          <button
            onClick={scan}
            className="flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-2xl bg-primary text-primary-foreground shadow-glow transition active:scale-[0.98]"
          >
            <svg viewBox="0 0 24 24" className="size-14" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4M7 8v8M11 8v8M15 8v8M18 8v8" />
            </svg>
            <span className="text-3xl font-extrabold">Scan Completed Bundle QR</span>
          </button>
          <div className="mt-5 flex gap-3">
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && manual.trim() && scan()}
              placeholder="Manual Bundle ID e.g. BND-2026-089"
              className="min-h-16 flex-1 rounded-2xl border-2 border-input bg-background px-5 font-mono text-xl outline-none focus:border-primary"
            />
            <button
              onClick={scan}
              disabled={!manual.trim()}
              className="min-h-16 rounded-2xl bg-secondary px-8 text-xl font-bold disabled:opacity-40"
            >
              Submit
            </button>
          </div>
        </section>

        <section className="rounded-3xl bg-card p-6">
          <h2 className="mb-4 text-xl font-bold">Recent Scans Log</h2>
          {scans.length === 0 ? (
            <p className="text-muted-foreground">No scans yet this session.</p>
          ) : (
            <table className="w-full text-left text-lg">
              <thead className="text-muted-foreground">
                <tr><th className="py-2">Bundle ID</th><th>Timestamp</th><th>Status</th></tr>
              </thead>
              <tbody>
                {scans.map((s, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="py-3 font-mono font-semibold">{s.id}</td>
                    <td className="font-mono">{s.ts}</td>
                    <td className={s.status === "Synced" ? "font-bold text-success" : "font-bold text-warning"}>{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {alertSent && <p className="rounded-2xl bg-destructive p-4 text-center text-lg font-bold text-destructive-foreground">{alertSent}</p>}
        <button
          onClick={() => setIssueOpen(true)}
          className="min-h-20 w-full rounded-2xl border-4 border-destructive text-2xl font-bold text-destructive active:bg-destructive/10"
        >
          ⚠ Report Machine Issue / Thread Break
        </button>
      </main>

      {issueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6" onClick={() => setIssueOpen(false)}>
          <div className="w-full max-w-lg space-y-4 rounded-3xl border-2 border-destructive bg-card p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-2xl font-bold">What's the issue?</h3>
            {ISSUES.map((i) => (
              <button key={i} onClick={() => report(i)} className="min-h-20 w-full rounded-2xl bg-destructive text-2xl font-bold text-destructive-foreground active:scale-[0.98]">
                {i}
              </button>
            ))}
            <button onClick={() => setIssueOpen(false)} className="min-h-14 w-full rounded-2xl bg-secondary text-xl font-semibold">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}