import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Papa from "papaparse";
import { computeIntegrity, type TimePoint, type InsulationQuality } from "@/lib/integrityScore";
import { sampleShipments } from "@/lib/sampleShipments";
import { Calculator, Sparkles, Upload, Loader2, ShieldCheck, AlertTriangle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_app/integrity")({
  component: IntegrityPage,
  head: () => ({
    meta: [
      { title: "Integrity Score Engine — ChainGuard" },
      { name: "description", content: "Compute pharmaceutical cold-chain safety scores from sensor data, with AI-reconstructed ambient climate." },
    ],
  }),
});

function IntegrityPage() {
  const [data, setData] = useState<TimePoint[]>(sampleShipments[1].data);
  const [safeMin, setSafeMin] = useState(2);
  const [safeMax, setSafeMax] = useState(8);
  const [idleTime, setIdleTime] = useState(2);
  const [insulation, setInsulation] = useState<InsulationQuality>("medium");

  // AI reconstruct
  const [origin, setOrigin] = useState("Mumbai, India");
  const [destination, setDestination] = useState("Delhi, India");
  const [vaccine, setVaccine] = useState("AstraZeneca Covishield");
  const [hours, setHours] = useState(20);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>("");

  const result = useMemo(
    () =>
      computeIntegrity({
        timeSeriesData: data,
        safe_temp_min: safeMin,
        safe_temp_max: safeMax,
        idle_time: idleTime,
        insulation_quality: insulation,
      }),
    [data, safeMin, safeMax, idleTime, insulation]
  );

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (res) => {
        try {
          const rows = (res.data as any[])
            .map((r) => {
              const inside = r.inside_temp ?? r.internal_temp ?? r.temperature ?? r.temp;
              const outside = r.outside_temp ?? r.ambient_temp ?? r.external_temp ?? inside;
              const ts = r.timestamp ?? r.time ?? r.date;
              if (inside === undefined || inside === null) return null;
              return {
                timestamp: ts,
                inside_temp: Number(inside),
                outside_temp: Number(outside),
              } as TimePoint;
            })
            .filter(Boolean) as TimePoint[];
          if (rows.length === 0) {
            toast.error("No valid rows found. Need columns like inside_temp, outside_temp, timestamp.");
            return;
          }
          setData(rows);
          toast.success(`Loaded ${rows.length} sensor readings`);
        } catch {
          toast.error("Failed to parse CSV");
        }
      },
    });
  };

  const reconstructAI = async () => {
    setAiLoading(true);
    setAiSummary("");
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reconstruct-temperature`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ origin, destination, vaccine, hours }),
      });
      if (res.status === 429) { toast.error("Rate limit reached. Try again shortly."); return; }
      if (res.status === 402) { toast.error("AI credits exhausted. Add funds in workspace settings."); return; }
      if (!res.ok) { toast.error("AI reconstruction failed."); return; }
      const json = await res.json();
      const start = Date.now();
      const points: TimePoint[] = json.hourly.map((h: any, i: number) => ({
        timestamp: new Date(start + i * 3600 * 1000).toISOString(),
        inside_temp: h.inside_temp,
        outside_temp: h.outside_temp,
      }));
      setData(points);
      setAiSummary(json.summary || "");
      toast.success("Temperature profile reconstructed via Gemini");
    } catch (e) {
      toast.error("Network error during reconstruction");
    } finally {
      setAiLoading(false);
    }
  };

  const loadSample = (idx: number) => {
    const s = sampleShipments[idx];
    setData(s.data);
    setSafeMin(s.safe_temp_min);
    setSafeMax(s.safe_temp_max);
    setIdleTime(s.idle_time);
    setInsulation(s.insulation_quality);
    toast.success(`Loaded ${s.id}`);
  };

  const statusColor =
    result.status === "Safe" ? "text-safe" : result.status === "Warning" ? "text-warning" : "text-danger";
  const StatusIcon =
    result.status === "Safe" ? ShieldCheck : result.status === "Warning" ? AlertTriangle : ShieldAlert;

  const chartData = data.map((d, i) => ({ idx: i, inside: d.inside_temp, outside: d.outside_temp }));

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft">
          <Calculator className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Integrity Score Engine</h1>
          <p className="text-sm text-muted-foreground">Compute the safety score using the formal cold-chain damage model.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-8">
        {/* Inputs */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Reconstruction Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-card border border-border rounded-2xl p-6 shadow-card"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h3 className="font-bold">AI Temperature Reconstruction</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Gemini estimates the ambient + inside temperature profile for the route.
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Origin">
                <input value={origin} onChange={(e) => setOrigin(e.target.value)} className="input" />
              </Field>
              <Field label="Destination">
                <input value={destination} onChange={(e) => setDestination(e.target.value)} className="input" />
              </Field>
              <Field label="Vaccine / Product">
                <input value={vaccine} onChange={(e) => setVaccine(e.target.value)} className="input" />
              </Field>
              <Field label="Duration (hours)">
                <input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="input" min={1} max={48} />
              </Field>
            </div>
            <button
              onClick={reconstructAI}
              disabled={aiLoading}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold shadow-soft hover:opacity-90 disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Reconstruct with Gemini
            </button>
            {aiSummary && (
              <div className="mt-3 p-3 rounded-lg bg-accent/40 text-sm text-accent-foreground border border-border">
                {aiSummary}
              </div>
            )}
          </motion.div>

          {/* Parameters */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
            <h3 className="font-bold mb-4">Parameters</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Safe Temp Min (°C)">
                <input type="number" value={safeMin} onChange={(e) => setSafeMin(Number(e.target.value))} className="input" />
              </Field>
              <Field label="Safe Temp Max (°C)">
                <input type="number" value={safeMax} onChange={(e) => setSafeMax(Number(e.target.value))} className="input" />
              </Field>
              <Field label="Idle Time (hours)">
                <input type="number" value={idleTime} step="0.5" onChange={(e) => setIdleTime(Number(e.target.value))} className="input" />
              </Field>
              <Field label="Insulation Quality">
                <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationQuality)} className="input">
                  <option value="high">High (γ=0.015)</option>
                  <option value="medium">Medium (γ=0.020)</option>
                  <option value="low">Low (γ=0.030)</option>
                </select>
              </Field>
            </div>

            <div className="mt-5 pt-5 border-t border-border flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-2">Quick load:</span>
              {sampleShipments.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => loadSample(i)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-muted hover:bg-accent border border-border transition"
                >
                  {s.id}
                </button>
              ))}
              <label className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-foreground text-background text-xs font-semibold cursor-pointer hover:opacity-90">
                <Upload className="w-3 h-3" /> Upload CSV
                <input type="file" accept=".csv" onChange={handleUpload} className="hidden" />
              </label>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              CSV columns: <code className="font-mono">timestamp, inside_temp, outside_temp</code>
            </p>
          </div>

          {/* Mini Chart */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
            <h3 className="font-bold mb-3">Temperature Trace ({data.length} pts)</h3>
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <CartesianGrid stroke="oklch(0.92 0.01 240)" strokeDasharray="3 3" />
                  <XAxis dataKey="idx" stroke="oklch(0.5 0.02 240)" fontSize={11} />
                  <YAxis stroke="oklch(0.5 0.02 240)" fontSize={11} />
                  <Tooltip contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.01 240)", borderRadius: 8, fontSize: 12 }} />
                  <ReferenceArea y1={safeMin} y2={safeMax} fill="oklch(0.65 0.16 155)" fillOpacity={0.08} />
                  <Line type="monotone" dataKey="inside" stroke="oklch(0.55 0.18 220)" strokeWidth={2} dot={false} name="Inside °C" />
                  <Line type="monotone" dataKey="outside" stroke="oklch(0.78 0.16 75)" strokeWidth={2} dot={false} name="Outside °C" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Result */}
        <div className="space-y-4">
          <motion.div
            key={result.safety_score}
            initial={{ scale: 0.97, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gradient-card border border-border rounded-2xl p-6 shadow-card"
          >
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Safety Score</div>
            {result.insufficient ? (
              <div className="py-8 text-center">
                <AlertTriangle className="w-10 h-10 text-warning mx-auto mb-2" />
                <div className="font-semibold">Insufficient Data</div>
              </div>
            ) : (
              <>
                <div className={`text-6xl font-bold tracking-tight ${statusColor}`}>
                  {result.safety_score.toFixed(2)}
                </div>
                <div className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${statusColor} bg-current/10`}>
                  <StatusIcon className="w-4 h-4" /> {result.status}
                </div>
                <div className="mt-5 h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.safety_score * 100}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className={
                      result.status === "Safe" ? "h-full bg-safe" :
                      result.status === "Warning" ? "h-full bg-warning" : "h-full bg-danger"
                    }
                  />
                </div>
              </>
            )}
          </motion.div>

          <div className="bg-card border border-border rounded-2xl p-5 shadow-card space-y-3">
            <Metric label="Total Damage (D)" value={result.total_damage.toFixed(3)} />
            <Metric label="Time Outside Safe Range" value={`${result.time_outside_safe_range.toFixed(1)} h`} />
            <Metric label="Max Temperature" value={`${result.max_temperature.toFixed(1)} °C`} />
            <Metric label="Min Temperature" value={`${result.min_temperature.toFixed(1)} °C`} />
            <Metric label="Data Points" value={data.length.toString()} />
          </div>

          <div className="bg-muted/30 border border-border rounded-2xl p-5 text-xs text-muted-foreground">
            <div className="font-semibold text-foreground mb-1">Formula</div>
            <div className="font-mono text-[11px] space-y-0.5">
              <div>D = damage + δ·idle + η·risk</div>
              <div>safety = exp(−λ · D)</div>
              <div>λ=0.1, δ=0.02, η=0.15</div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .input {
          width: 100%;
          padding: 8px 12px;
          border-radius: 8px;
          background: var(--background);
          border: 1px solid var(--border);
          font-size: 14px;
          color: var(--foreground);
          transition: border-color 0.15s;
        }
        .input:focus {
          outline: none;
          border-color: var(--ring);
          box-shadow: 0 0 0 3px oklch(0.55 0.18 220 / 0.15);
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
