import { createFileRoute, Link } from "@tanstack/react-router";
import { sampleShipments } from "@/lib/sampleShipments";
import { computeIntegrity } from "@/lib/integrityScore";
import { Snowflake, ShieldCheck, AlertTriangle, ShieldAlert, ArrowRight, Activity, Truck, Thermometer } from "lucide-react";
import { motion } from "framer-motion";

export const Route = createFileRoute("/")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "CryoTrace — Cold Chain Integrity Auditor" },
      { name: "description", content: "Reconstruct vaccine shipment temperature history and compute product integrity scores from sparse sensor logs." },
    ],
  }),
});

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; icon: any; text: string }> = {
    Safe: { bg: "bg-safe/10 text-safe border-safe/30", icon: ShieldCheck, text: "Safe" },
    Warning: { bg: "bg-warning/10 text-warning border-warning/30", icon: AlertTriangle, text: "Warning" },
    Unsafe: { bg: "bg-danger/10 text-danger border-danger/30", icon: ShieldAlert, text: "Unsafe" },
  };
  const m = map[status] || map.Warning;
  const Icon = m.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${m.bg}`}>
      <Icon className="w-3 h-3" /> {m.text}
    </span>
  );
}

function Dashboard() {
  const scored = sampleShipments.map((s) => ({
    ...s,
    result: computeIntegrity({
      timeSeriesData: s.data,
      safe_temp_min: s.safe_temp_min,
      safe_temp_max: s.safe_temp_max,
      idle_time: s.idle_time,
      insulation_quality: s.insulation_quality,
    }),
  }));

  const stats = {
    total: scored.length,
    safe: scored.filter((s) => s.result.status === "Safe").length,
    warn: scored.filter((s) => s.result.status === "Warning").length,
    unsafe: scored.filter((s) => s.result.status === "Unsafe").length,
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 relative">
      {/* Aurora background */}
      <div className="absolute inset-0 bg-gradient-aurora pointer-events-none -z-10" />

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12"
      >
        <div className="inline-flex items-center gap-2 mb-5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-magenta opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-magenta" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-widest text-magenta">Live integrity monitoring</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-4 text-foreground">
          Reconstruct the journey.<br />
          <span className="bg-gradient-vibrant bg-clip-text text-transparent">Audit the integrity.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          CryoTrace fuses sparse sensor logs, GPS traces, and ambient climate data to reconstruct the likely
          temperature history of every pharmaceutical shipment — and flags batches that need inspection.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link
            to="/integrity"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-vibrant text-primary-foreground font-semibold shadow-vibrant hover:scale-[1.02] transition"
          >
            Open Score Engine <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-card text-foreground font-semibold border border-border hover:bg-accent transition"
          >
            View Live Tracker
          </Link>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        {[
          { label: "Active shipments", value: stats.total, icon: Truck, color: "text-primary" },
          { label: "Safe batches", value: stats.safe, icon: ShieldCheck, color: "text-safe" },
          { label: "Needs review", value: stats.warn, icon: AlertTriangle, color: "text-warning" },
          { label: "Compromised", value: stats.unsafe, icon: ShieldAlert, color: "text-danger" },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="bg-gradient-card border border-border rounded-2xl p-5 shadow-card"
          >
            <s.icon className={`w-5 h-5 ${s.color} mb-3`} />
            <div className="text-3xl font-bold tracking-tight text-foreground">{s.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Shipment Table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg">Recent Shipments</h2>
            <p className="text-xs text-muted-foreground">Computed via the Cold Chain Integrity Engine</p>
          </div>
          <Thermometer className="w-5 h-5 text-primary" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Shipment</th>
                <th className="text-left px-6 py-3 font-medium">Vaccine</th>
                <th className="text-left px-6 py-3 font-medium">Route</th>
                <th className="text-left px-6 py-3 font-medium">Score</th>
                <th className="text-left px-6 py-3 font-medium">Max Temp</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {scored.map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-muted/30 transition">
                  <td className="px-6 py-4 font-mono text-xs font-semibold">{s.id}</td>
                  <td className="px-6 py-4">{s.vaccine}</td>
                  <td className="px-6 py-4 text-muted-foreground text-xs">{s.origin} → {s.destination}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            s.result.status === "Safe" ? "bg-safe" : s.result.status === "Warning" ? "bg-warning" : "bg-danger"
                          }`}
                          style={{ width: `${s.result.safety_score * 100}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs">{s.result.safety_score.toFixed(2)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">{s.result.max_temperature.toFixed(1)}°C</td>
                  <td className="px-6 py-4"><StatusPill status={s.result.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
