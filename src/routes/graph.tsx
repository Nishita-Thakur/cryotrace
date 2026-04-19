import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { sampleShipments } from "@/lib/sampleShipments";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea, CartesianGrid, Legend, Area, AreaChart } from "recharts";
import { LineChart as LineIcon, Sparkles, Wand2, Loader2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/graph")({
  component: GraphPage,
  head: () => ({
    meta: [
      { title: "Temperature Graph — CryoTrace" },
      { name: "description", content: "Visualize the inside vs outside temperature trace and safe-range excursions for each shipment." },
    ],
  }),
});

function GraphPage() {
  const [idx, setIdx] = useState(1);
  const s = sampleShipments[idx];

  // Smart-gap state
  const [gapStart, setGapStart] = useState<number>(6);
  const [gapEnd, setGapEnd] = useState<number>(10);
  const [containerNote, setContainerNote] = useState("Refrigerated truck stuck in traffic, ambient ~32°C, doors closed");
  const [reconstructed, setReconstructed] = useState<{ i: number; inside_temp: number; confidence: number }[] | null>(null);
  const [reasoning, setReasoning] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const reconstructedMap = useMemo(() => {
    const m = new Map<number, number>();
    reconstructed?.forEach((r) => m.set(r.i, r.inside_temp));
    return m;
  }, [reconstructed]);

  const data = s.data.map((p, i) => {
    const inGap = i >= gapStart && i <= gapEnd;
    const known = !inGap;
    return {
      i,
      label: p.timestamp ? new Date(p.timestamp as any).toLocaleString(undefined, { hour: "2-digit", day: "2-digit", month: "short" }) : `${i}h`,
      inside: known ? p.inside_temp : null,
      reconstructed: reconstructedMap.has(i) ? reconstructedMap.get(i)! : null,
      outside: p.outside_temp,
      excursion: p.inside_temp > s.safe_temp_max ? p.inside_temp - s.safe_temp_max
                : p.inside_temp < s.safe_temp_min ? p.inside_temp - s.safe_temp_min : 0,
    };
  });

  async function runReconstruction() {
    if (gapStart < 1 || gapEnd >= s.data.length - 1 || gapEnd < gapStart) {
      toast.error("Gap must sit inside the series, with known points on both sides.");
      return;
    }
    setLoading(true);
    setReconstructed(null);
    setReasoning("");
    try {
      const known_before = s.data.slice(Math.max(0, gapStart - 3), gapStart).map((p, k) => ({
        i: Math.max(0, gapStart - 3) + k, inside: p.inside_temp, outside: p.outside_temp,
      }));
      const known_after = s.data.slice(gapEnd + 1, Math.min(s.data.length, gapEnd + 4)).map((p, k) => ({
        i: gapEnd + 1 + k, inside: p.inside_temp, outside: p.outside_temp,
      }));
      const outside_during = s.data.slice(gapStart, gapEnd + 1).map((p, k) => ({
        i: gapStart + k, outside: p.outside_temp,
      }));

      const { data: result, error } = await supabase.functions.invoke("reconstruct-gap", {
        body: {
          gap_start_index: gapStart,
          gap_end_index: gapEnd,
          known_before,
          known_after,
          outside_during,
          safe_min: s.safe_temp_min,
          safe_max: s.safe_temp_max,
          insulation: s.insulation_quality,
          container_note: containerNote,
        },
      });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);
      setReconstructed(result.reconstructed);
      setReasoning(result.reasoning);
      toast.success("Gap reconstructed with AI physics model.");
    } catch (e: any) {
      toast.error(e.message || "Reconstruction failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft">
          <LineIcon className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Temperature Graph</h1>
          <p className="text-sm text-muted-foreground">Inside vs ambient · safe band overlay · excursion trace</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-6 mb-6">
        {sampleShipments.map((sh, i) => (
          <button
            key={sh.id}
            onClick={() => { setIdx(i); setReconstructed(null); setReasoning(""); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              idx === i ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border hover:bg-muted"
            }`}
          >
            {sh.id} · {sh.vaccine.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="font-bold text-lg">{s.vaccine}</h2>
            <p className="text-xs text-muted-foreground">{s.origin} → {s.destination} · safe range {s.safe_temp_min}°C to {s.safe_temp_max}°C</p>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="oklch(0.92 0.01 240)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="oklch(0.5 0.02 240)" fontSize={10} interval="preserveStartEnd" />
              <YAxis stroke="oklch(0.5 0.02 240)" fontSize={11} />
              <Tooltip contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.01 240)", borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceArea y1={s.safe_temp_min} y2={s.safe_temp_max} fill="oklch(0.65 0.16 155)" fillOpacity={0.1} label={{ value: "Safe band", position: "insideTopLeft", fontSize: 10, fill: "oklch(0.45 0.12 155)" }} />
              <ReferenceArea x1={gapStart} x2={gapEnd} fill="oklch(0.62 0.22 25)" fillOpacity={0.08} label={{ value: "Data gap", position: "insideTop", fontSize: 10, fill: "oklch(0.5 0.2 25)" }} />
              <Line type="monotone" dataKey="inside" stroke="oklch(0.55 0.18 220)" strokeWidth={2.5} dot={false} name="Inside °C (sensor)" connectNulls={false} />
              <Line type="monotone" dataKey="reconstructed" stroke="oklch(0.62 0.22 295)" strokeWidth={2.5} strokeDasharray="6 3" dot={{ r: 3 }} name="AI reconstructed °C" connectNulls={true} />
              <Line type="monotone" dataKey="outside" stroke="oklch(0.78 0.16 75)" strokeWidth={2} dot={false} name="Outside °C" strokeDasharray="4 3" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Smart Gap Reconstruction */}
      <div className="bg-gradient-card border border-border rounded-2xl p-6 shadow-card mt-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-vibrant flex items-center justify-center shadow-vibrant flex-shrink-0">
            <Wand2 className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Smart Graph Maker — Sensor Gap Reconstruction</h3>
            <p className="text-sm text-muted-foreground">When sensor logs go dark, the AI physics model reconstructs the likely inside temperature using ambient climate, container insulation, and your logistical context.</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Gap Start (index)</label>
            <input
              type="number" min={1} max={s.data.length - 2} value={gapStart}
              onChange={(e) => setGapStart(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-card border border-border font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Gap End (index)</label>
            <input
              type="number" min={1} max={s.data.length - 2} value={gapEnd}
              onChange={(e) => setGapEnd(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-card border border-border font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex items-end">
            <div className="px-3 py-2 rounded-lg bg-muted/40 text-xs text-muted-foreground w-full">
              <span className="font-semibold text-foreground">{Math.max(0, gapEnd - gapStart + 1)}</span> hour gap · insulation: <span className="font-semibold text-foreground">{s.insulation_quality}</span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Logistical context during gap</label>
          <textarea
            value={containerNote}
            onChange={(e) => setContainerNote(e.target.value)}
            rows={2}
            placeholder="e.g. Truck idle for 3 hours at unloading bay, doors opened twice, ambient ~38°C"
            className="mt-1 w-full px-3 py-2 rounded-lg bg-card border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={runReconstruction}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-vibrant text-primary-foreground font-semibold shadow-vibrant hover:scale-[1.02] transition disabled:opacity-60 disabled:cursor-not-allowed disabled:scale-100"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Calibrating…" : "Calibrate missing data"}
          </button>
          {reconstructed && (
            <button
              onClick={() => { setReconstructed(null); setReasoning(""); }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear reconstruction
            </button>
          )}
        </div>

        {reconstructed && (
          <div className="mt-6 bg-card border border-border rounded-xl p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h4 className="font-bold text-sm">Reconstructed Gap — Zoomed View</h4>
              <span className="text-xs text-muted-foreground font-mono">index {gapStart} → {gapEnd}</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart
                  data={(() => {
                    const recMap = new Map(reconstructed.map((r) => [r.i, r.inside_temp]));
                    const lo = Math.max(0, gapStart - 2);
                    const hi = Math.min(s.data.length - 1, gapEnd + 2);
                    return Array.from({ length: hi - lo + 1 }, (_, k) => {
                      const i = lo + k;
                      const inGap = i >= gapStart && i <= gapEnd;
                      return {
                        i,
                        sensor: inGap ? null : s.data[i].inside_temp,
                        ai: recMap.has(i) ? recMap.get(i)! : (i === gapStart - 1 || i === gapEnd + 1 ? s.data[i].inside_temp : null),
                        outside: s.data[i].outside_temp,
                      };
                    });
                  })()}
                  margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke="oklch(0.92 0.01 240)" strokeDasharray="3 3" />
                  <XAxis dataKey="i" stroke="oklch(0.5 0.02 240)" fontSize={10} />
                  <YAxis stroke="oklch(0.5 0.02 240)" fontSize={11} domain={["dataMin - 1", "dataMax + 1"]} />
                  <Tooltip contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.01 240)", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceArea y1={s.safe_temp_min} y2={s.safe_temp_max} fill="oklch(0.65 0.16 155)" fillOpacity={0.1} />
                  <ReferenceArea x1={gapStart} x2={gapEnd} fill="oklch(0.62 0.22 295)" fillOpacity={0.08} />
                  <Line type="monotone" dataKey="sensor" stroke="oklch(0.55 0.18 220)" strokeWidth={2.5} dot={{ r: 3 }} name="Known sensor °C" connectNulls={false} />
                  <Line type="monotone" dataKey="ai" stroke="oklch(0.62 0.22 295)" strokeWidth={3} strokeDasharray="6 3" dot={{ r: 4 }} name="AI reconstructed °C" connectNulls={true} />
                  <Line type="monotone" dataKey="outside" stroke="oklch(0.78 0.16 75)" strokeWidth={1.5} dot={false} name="Outside °C" strokeDasharray="3 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Purple dashed = AI-modeled rise/fall through the dark window, anchored to the last known sensor reading on each side.
            </p>
          </div>
        )}

        {reasoning && (
          <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/20 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Physics rationale</div>
              <p className="text-sm text-foreground">{reasoning}</p>
              {reconstructed && (
                <p className="text-xs text-muted-foreground mt-2">
                  {reconstructed.length} points reconstructed · avg confidence {(reconstructed.reduce((a, r) => a + r.confidence, 0) / reconstructed.length).toFixed(2)}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mt-6">
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-bold mb-3">Excursion Magnitude</h3>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={data}>
                <CartesianGrid stroke="oklch(0.92 0.01 240)" strokeDasharray="3 3" />
                <XAxis dataKey="i" stroke="oklch(0.5 0.02 240)" fontSize={10} />
                <YAxis stroke="oklch(0.5 0.02 240)" fontSize={11} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.01 240)", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="excursion" stroke="oklch(0.62 0.22 25)" fill="oklch(0.62 0.22 25)" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Distance from the safe band; non-zero = penalty applied.</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-bold mb-3">Ambient Climate</h3>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={data}>
                <CartesianGrid stroke="oklch(0.92 0.01 240)" strokeDasharray="3 3" />
                <XAxis dataKey="i" stroke="oklch(0.5 0.02 240)" fontSize={10} />
                <YAxis stroke="oklch(0.5 0.02 240)" fontSize={11} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.01 240)", borderRadius: 8, fontSize: 12 }} />
                <ReferenceArea y1={35} y2={1000} fill="oklch(0.78 0.16 75)" fillOpacity={0.12} />
                <ReferenceArea y1={45} y2={1000} fill="oklch(0.62 0.22 25)" fillOpacity={0.15} />
                <Area type="monotone" dataKey="outside" stroke="oklch(0.78 0.16 75)" fill="oklch(0.78 0.16 75)" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Yellow band ≥ 35°C, red ≥ 45°C — risk-zone thresholds.</p>
        </div>
      </div>
    </div>
  );
}
