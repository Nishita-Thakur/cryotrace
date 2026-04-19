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

  const data = s.data.map((p, i) => ({
    i,
    label: p.timestamp ? new Date(p.timestamp as any).toLocaleString(undefined, { hour: "2-digit", day: "2-digit", month: "short" }) : `${i}h`,
    inside: p.inside_temp,
    outside: p.outside_temp,
    excursion: p.inside_temp > s.safe_temp_max ? p.inside_temp - s.safe_temp_max
              : p.inside_temp < s.safe_temp_min ? p.inside_temp - s.safe_temp_min : 0,
  }));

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
            onClick={() => setIdx(i)}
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
              <Line type="monotone" dataKey="inside" stroke="oklch(0.55 0.18 220)" strokeWidth={2.5} dot={false} name="Inside °C" />
              <Line type="monotone" dataKey="outside" stroke="oklch(0.78 0.16 75)" strokeWidth={2} dot={false} name="Outside °C" strokeDasharray="4 3" />
            </LineChart>
          </ResponsiveContainer>
        </div>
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
