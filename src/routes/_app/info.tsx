import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { vaccineInfo } from "@/lib/sampleShipments";
import { Search, Info, Snowflake, Thermometer } from "lucide-react";

export const Route = createFileRoute("/_app/info")({
  component: InfoPage,
  head: () => ({
    meta: [
      { title: "Vaccine Storage Info — ChainGuard" },
      { name: "description", content: "Reference table of required cold-chain temperatures for major vaccines and biologics." },
    ],
  }),
});

function tempBand(min: number, max: number) {
  if (max <= -50) return { label: "Ultra-cold", cls: "bg-cool/15 text-cool border-cool/30" };
  if (max <= -10) return { label: "Frozen", cls: "bg-primary/10 text-primary border-primary/30" };
  return { label: "Refrigerated", cls: "bg-safe/10 text-safe border-safe/30" };
}

function InfoPage() {
  const [q, setQ] = useState("");
  const filtered = vaccineInfo.filter((v) => v.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft">
          <Info className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Vaccine Storage Reference</h1>
          <p className="text-sm text-muted-foreground">Required temperature ranges for common vaccines and biologics</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4 my-6">
        <BandCard icon={<Snowflake className="w-5 h-5" />} title="Ultra-cold" range="−80 to −60 °C" example="Pfizer-BioNTech" cls="bg-cool/10 border-cool/30 text-cool" />
        <BandCard icon={<Snowflake className="w-5 h-5" />} title="Frozen" range="−25 to −15 °C" example="Moderna, OPV" cls="bg-primary/10 border-primary/30 text-primary" />
        <BandCard icon={<Thermometer className="w-5 h-5" />} title="Refrigerated" range="+2 to +8 °C" example="Most vaccines" cls="bg-safe/10 border-safe/30 text-safe" />
      </div>

      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search vaccines..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border focus:border-primary outline-none text-sm"
        />
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Vaccine / Product</th>
                <th className="text-left px-6 py-3 font-medium">Temp Range</th>
                <th className="text-left px-6 py-3 font-medium">Category</th>
                <th className="text-left px-6 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => {
                const band = tempBand(v.min, v.max);
                return (
                  <tr key={v.name} className="border-t border-border hover:bg-muted/30">
                    <td className="px-6 py-3 font-semibold">{v.name}</td>
                    <td className="px-6 py-3 font-mono text-xs">
                      {v.min === v.max ? `${v.min} °C` : `${v.min} to ${v.max} °C`}
                    </td>
                    <td className="px-6 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${band.cls}`}>
                        {band.label}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-muted-foreground">{v.notes}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground text-sm">No matches</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-4">
        Sources: WHO PQS, manufacturer product inserts, CDC Vaccine Storage & Handling Toolkit. Always cross-check with current monographs before clinical decisions.
      </p>
    </div>
  );
}

function BandCard({ icon, title, range, example, cls }: any) {
  return (
    <div className={`border rounded-2xl p-5 ${cls}`}>
      <div className="flex items-center gap-2 mb-2 opacity-90">{icon}<span className="text-xs uppercase tracking-widest font-semibold">{title}</span></div>
      <div className="text-2xl font-bold tracking-tight font-mono">{range}</div>
      <div className="text-xs mt-1 opacity-80">e.g. {example}</div>
    </div>
  );
}
