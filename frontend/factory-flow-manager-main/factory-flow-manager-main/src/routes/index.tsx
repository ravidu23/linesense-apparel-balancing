import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Star, RefreshCw, ScanBarcode, Camera, Cpu } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Admin & SMV Setup — LineFlow IE Console" },
      { name: "description", content: "Configure garment styles, SMV targets, worker skills and AI balancing settings." },
      { property: "og:title", content: "Admin & SMV Setup — LineFlow IE Console" },
      { property: "og:description", content: "Configure garment styles, SMV targets, worker skills and AI balancing settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSetup,
});

const OPS = [
  ["Collar Attach", 1.42, "Single Needle Lockstitch"],
  ["Collar Run-Stitch", 1.1, "Single Needle Lockstitch"],
  ["Placket Attach", 1.25, "Single Needle Lockstitch"],
  ["Shoulder Join", 0.85, "4-Thread Overlock"],
  ["Sleeve Attach", 1.6, "4-Thread Overlock"],
  ["Sleeve Hem", 0.9, "Flatlock / Coverstitch"],
  ["Side Seam", 1.35, "4-Thread Overlock"],
  ["Bottom Hem", 0.95, "Flatlock / Coverstitch"],
  ["Buttonhole", 0.7, "Buttonhole Machine"],
  ["Button Sew", 0.65, "Button Sewing Machine"],
  ["Label Attach", 0.45, "Single Needle Lockstitch"],
  ["Final Trim & QC", 0.78, "Manual Table"],
] as const;

const SKILLS = ["Collar", "Sleeve", "Overlock", "Buttonhole"] as const;
type Worker = { id: string; name: string; line: string; moves: number; skills: Record<(typeof SKILLS)[number], number> };
const INIT: Worker[] = [
  { id: "OP-1021", name: "K. Perera", line: "Line 03", moves: 1, skills: { Collar: 5, Sleeve: 3, Overlock: 4, Buttonhole: 2 } },
  { id: "OP-1034", name: "N. Fernando", line: "Line 03", moves: 2, skills: { Collar: 2, Sleeve: 5, Overlock: 4, Buttonhole: 3 } },
  { id: "OP-1047", name: "S. Jayasinghe", line: "Line 04", moves: 0, skills: { Collar: 4, Sleeve: 4, Overlock: 2, Buttonhole: 5 } },
  { id: "OP-1052", name: "R. Silva", line: "Line 05", moves: 1, skills: { Collar: 3, Sleeve: 2, Overlock: 5, Buttonhole: 1 } },
  { id: "OP-1068", name: "D. Wickrama", line: "Line 04", moves: 2, skills: { Collar: 1, Sleeve: 3, Overlock: 3, Buttonhole: 4 } },
  { id: "OP-1073", name: "A. Bandara", line: "Line 05", moves: 0, skills: { Collar: 4, Sleeve: 5, Overlock: 3, Buttonhole: 3 } },
];

function Stars({ n }: { n: number }) {
  return (
    <span className="flex">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-3 w-3 ${i <= n ? "fill-warning text-warning" : "text-muted-foreground/40"}`} />
      ))}
    </span>
  );
}

function AdminSetup() {
  const [code, setCode] = useState("#ST-402");
  const [fabric, setFabric] = useState("Pique Knit");
  const [smv, setSmv] = useState("12.00");
  const [day, setDay] = useState(7);
  const [workers, setWorkers] = useState(INIT);
  const [autoGA, setAutoGA] = useState(true);
  const [fair, setFair] = useState(true);
  const opsTotal = OPS.reduce((a, o) => a + o[1], 0);

  const setSkill = (id: string, k: (typeof SKILLS)[number], v: number) =>
    setWorkers((w) => w.map((x) => (x.id === id ? { ...x, skills: { ...x.skills, [k]: v } } : x)));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/60 px-6 py-4">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">LineFlow · IE Console</p>
        <h1 className="text-2xl font-semibold">Admin & SMV Setup</h1>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 p-6">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Style & SMV Configuration</CardTitle>
              <CardDescription>Add or edit the active garment style.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5"><Label>Style Code</Label><Input className="font-mono" value={code} onChange={(e) => setCode(e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label>Fabric Type</Label>
                <Select value={fabric} onValueChange={setFabric}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Cotton", "Silk", "Denim", "Pique Knit"].map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Total SMV (mins)</Label><Input type="number" step="0.01" className="font-mono" value={smv} onChange={(e) => setSmv(e.target.value)} /></div>
              <div className="flex items-center justify-between rounded-md border border-border bg-muted px-3 py-2">
                <span className="text-sm text-muted-foreground">Learning curve</span>
                <span className="font-mono font-semibold text-primary">Day {day}</span>
              </div>
              <Button className="w-full" onClick={() => setDay(1)}><RefreshCw /> Trigger Style Changeover</Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Operations — <span className="font-mono text-primary">{code}</span></CardTitle>
              <CardDescription>Operation breakdown total: <span className="font-mono">{opsTotal.toFixed(2)}</span> min</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Op #</TableHead><TableHead>Operation</TableHead><TableHead className="text-right">SMV Target</TableHead><TableHead>Machine Type</TableHead></TableRow></TableHeader>
                <TableBody>
                  {OPS.map(([n, s, m], i) => (
                    <TableRow key={n}>
                      <TableCell className="font-mono text-muted-foreground">#{i + 1}</TableCell>
                      <TableCell>{n}</TableCell>
                      <TableCell className="text-right font-mono">{s.toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground">{m}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Worker Skill Matrix & Fatigue Tracker</CardTitle>
            <CardDescription>Edit ratings directly. Reallocation limit: 2 moves per shift day.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operator</TableHead>
                  {SKILLS.map((s) => <TableHead key={s}>{s}</TableHead>)}
                  <TableHead>Line</TableHead><TableHead>Daily Reallocation Fatigue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workers.map((w) => {
                  const maxed = w.moves >= 2;
                  return (
                    <TableRow key={w.id}>
                      <TableCell><div className="font-medium">{w.name}</div><div className="font-mono text-xs text-muted-foreground">{w.id}</div></TableCell>
                      {SKILLS.map((s) => (
                        <TableCell key={s}>
                          <Select value={String(w.skills[s])} onValueChange={(v) => setSkill(w.id, s, Number(v))}>
                            <SelectTrigger className="h-8 w-[110px]"><Stars n={w.skills[s]} /></SelectTrigger>
                            <SelectContent>{[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}><Stars n={n} /></SelectItem>)}</SelectContent>
                          </Select>
                        </TableCell>
                      ))}
                      <TableCell className="font-mono">{w.line}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm">{w.moves} / 2 Shifts Used</span>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${maxed ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success"}`}>
                            {maxed ? "Max Moves Reached" : "Available for GA"}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Cpu className="h-4 w-4 text-primary" /> AI Engine & Hardware Settings</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted p-3 text-sm">
              Auto-Trigger Genetic Algorithm on &gt;80% Bottleneck Risk <Switch checked={autoGA} onCheckedChange={setAutoGA} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted p-3 text-sm">
              Fairness Constraint (Max 2 Moves/Worker/Day) <Switch checked={fair} onCheckedChange={setFair} />
            </label>
            <div className="space-y-2 rounded-md border border-border bg-muted p-3 text-sm">
              <div className="flex items-center justify-between"><span className="flex items-center gap-2"><ScanBarcode className="h-4 w-4" /> USB Barcode Scanner</span><span className="flex items-center gap-1.5 text-success"><span className="h-2 w-2 animate-pulse rounded-full bg-success" />Connected</span></div>
              <div className="flex items-center justify-between"><span className="flex items-center gap-2"><Camera className="h-4 w-4" /> Webcam WIP Counter</span><span className="flex items-center gap-1.5 text-warning"><span className="h-2 w-2 rounded-full bg-warning" />Standby</span></div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
