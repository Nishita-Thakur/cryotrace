import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { sampleShipments } from "@/lib/sampleShipments";
import { motion } from "framer-motion";
import { Truck, MapPin, Snowflake, Pause, Play, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/_app/map")({
  component: MapPage,
  head: () => ({
    meta: [
      { title: "Live Truck Map — ChainGuard" },
      { name: "description", content: "Pixel-art live truck tracker showing pharmaceutical shipments crossing the cold chain." },
    ],
  }),
});

// Build a wavy SVG path between two normalized coords
function wavyPath(a: [number, number], b: [number, number]) {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // perpendicular offsets for two control points
  const perp = { x: -dy, y: dx };
  const len = Math.sqrt(perp.x * perp.x + perp.y * perp.y) || 1;
  const nx = perp.x / len;
  const ny = perp.y / len;
  const amp = 14;
  const c1x = x1 + dx * 0.33 + nx * amp;
  const c1y = y1 + dy * 0.33 + ny * amp;
  const c2x = x1 + dx * 0.66 - nx * amp;
  const c2y = y1 + dy * 0.66 - ny * amp;
  return `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${mx} ${my} S ${x2 + nx * 4} ${y2 + ny * 4}, ${x2} ${y2}`;
}

// Sample point along cubic-ish path approximation by t
function pointAlong(a: [number, number], b: [number, number], t: number): { x: number; y: number; angle: number } {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const perp = { x: -dy, y: dx };
  const len = Math.sqrt(perp.x * perp.x + perp.y * perp.y) || 1;
  const nx = perp.x / len;
  const ny = perp.y / len;
  const amp = 14;
  // Cubic Bezier
  const p0 = { x: x1, y: y1 };
  const p1 = { x: x1 + dx * 0.33 + nx * amp, y: y1 + dy * 0.33 + ny * amp };
  const p2 = { x: x1 + dx * 0.66 - nx * amp, y: y1 + dy * 0.66 - ny * amp };
  const p3 = { x: x2, y: y2 };
  const it = 1 - t;
  const x = it * it * it * p0.x + 3 * it * it * t * p1.x + 3 * it * t * t * p2.x + t * t * t * p3.x;
  const y = it * it * it * p0.y + 3 * it * it * t * p1.y + 3 * it * t * t * p2.y + t * t * t * p3.y;
  // approximate tangent
  const tx = 3 * it * it * (p1.x - p0.x) + 6 * it * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const ty = 3 * it * it * (p1.y - p0.y) + 6 * it * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI };
}

function MapPage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);

  const shipment = sampleShipments[activeIdx];
  const path = useMemo(() => wavyPath(shipment.origin_coords, shipment.destination_coords), [activeIdx]);
  const pos = pointAlong(shipment.origin_coords, shipment.destination_coords, t);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setT((prev) => (prev >= 1 ? 0 : prev + 0.005));
    }, 80);
    return () => clearInterval(id);
  }, [playing]);

  const dataIdx = Math.floor(t * (shipment.data.length - 1));
  const cur = shipment.data[dataIdx];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft">
          <Truck className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Live Truck Map</h1>
          <p className="text-sm text-muted-foreground">Minecraft-flavored shipment tracker · wavy paths · pixel blocks</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6 mt-8">
        {/* Map */}
        <div className="lg:col-span-3 relative">
          <div className="pixel-grid rounded-2xl overflow-hidden border-4 border-foreground shadow-pixel relative aspect-[16/10]">
            {/* Pixel terrain decorations */}
            <PixelTerrain />

            {/* SVG overlay */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              {/* Path shadow */}
              <path d={path} fill="none" stroke="oklch(0.18 0.02 240)" strokeWidth={2.4} strokeLinecap="round" />
              {/* Dashed road */}
              <path
                d={path}
                fill="none"
                stroke="oklch(0.99 0 0)"
                strokeWidth={1.2}
                strokeDasharray="2 2"
                strokeLinecap="round"
              />

              {/* Origin marker */}
              <g>
                <rect
                  x={shipment.origin_coords[0] - 2.2}
                  y={shipment.origin_coords[1] - 2.2}
                  width={4.4}
                  height={4.4}
                  fill="oklch(0.62 0.18 140)"
                  stroke="oklch(0.18 0.02 240)"
                  strokeWidth={0.6}
                />
              </g>
              {/* Destination marker */}
              <g>
                <rect
                  x={shipment.destination_coords[0] - 2.2}
                  y={shipment.destination_coords[1] - 2.2}
                  width={4.4}
                  height={4.4}
                  fill="oklch(0.62 0.22 25)"
                  stroke="oklch(0.18 0.02 240)"
                  strokeWidth={0.6}
                />
              </g>
            </svg>

            {/* Pixel truck */}
            <motion.div
              className="absolute truck-bounce"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: `translate(-50%, -50%)`,
              }}
            >
              <PixelTruck />
            </motion.div>

            {/* City labels */}
            <CityLabel x={shipment.origin_coords[0]} y={shipment.origin_coords[1]} text={shipment.origin} variant="origin" />
            <CityLabel x={shipment.destination_coords[0]} y={shipment.destination_coords[1]} text={shipment.destination} variant="dest" />

            {/* HUD */}
            <div className="absolute top-3 left-3 bg-foreground text-background font-pixel text-2xl px-3 py-1 leading-none border-2 border-background shadow-pixel">
              {shipment.id}
            </div>
            <div className="absolute top-3 right-3 bg-foreground text-background font-pixel text-2xl px-3 py-1 leading-none border-2 border-background shadow-pixel">
              {Math.round(t * 100)}%
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-foreground text-background font-semibold shadow-pixel hover:translate-y-0.5 transition"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              onClick={() => setT(0)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-muted text-foreground font-semibold border border-border hover:bg-accent"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
            <input
              type="range" min={0} max={1} step={0.001} value={t}
              onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
              className="flex-1"
            />
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-primary" /> Live Telemetry
            </h3>
            <div className="space-y-2 text-sm">
              <Row label="Inside" value={`${cur.inside_temp.toFixed(1)} °C`} />
              <Row label="Outside" value={`${cur.outside_temp.toFixed(1)} °C`} />
              <Row label="Range" value={`${shipment.safe_temp_min} to ${shipment.safe_temp_max} °C`} />
              <Row label="Insulation" value={shipment.insulation_quality} />
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-3 shadow-card">
            <h3 className="font-bold px-2 py-1 text-sm">Active Shipments</h3>
            <div className="space-y-1 mt-1">
              {sampleShipments.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => { setActiveIdx(i); setT(0); }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-center gap-2 ${
                    activeIdx === i ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  <MapPin className="w-3 h-3 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{s.id} · {s.vaccine.split(" ")[0]}</div>
                    <div className={`truncate text-[10px] ${activeIdx === i ? "opacity-90" : "text-muted-foreground"}`}>
                      {s.origin} → {s.destination}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}

function CityLabel({ x, y, text, variant }: { x: number; y: number; text: string; variant: "origin" | "dest" }) {
  return (
    <div
      className={`absolute font-pixel text-base leading-none px-1.5 py-0.5 border-2 ${
        variant === "origin" ? "bg-pixel-grass" : "bg-danger text-background"
      } border-foreground whitespace-nowrap`}
      style={{
        left: `${x}%`,
        top: `${y - 6}%`,
        transform: "translate(-50%, -100%)",
      }}
    >
      {text}
    </div>
  );
}

function PixelTruck() {
  // Simple pixel truck made of CSS blocks
  return (
    <div className="relative" style={{ width: 36, height: 22, imageRendering: "pixelated" }}>
      <div className="absolute inset-0 grid grid-cols-9 grid-rows-5 gap-0">
        {/* cab */}
        <div className="col-start-7 col-span-2 row-start-2 row-span-2 bg-primary pixel-block" />
        {/* container (refrigerated white) */}
        <div className="col-start-1 col-span-6 row-start-1 row-span-3 bg-background border-2 border-foreground pixel-block" />
        {/* snowflake stripe */}
        <div className="col-start-2 col-span-4 row-start-2 row-span-1 bg-cool" />
        {/* wheels */}
        <div className="col-start-2 col-span-1 row-start-5 row-span-1 bg-foreground" />
        <div className="col-start-5 col-span-1 row-start-5 row-span-1 bg-foreground" />
        <div className="col-start-7 col-span-1 row-start-5 row-span-1 bg-foreground" />
      </div>
    </div>
  );
}

function PixelTerrain() {
  // Decorative pixel trees and water blobs scattered
  const items = [
    { x: 12, y: 25, kind: "tree" },
    { x: 30, y: 15, kind: "tree" },
    { x: 70, y: 60, kind: "water" },
    { x: 85, y: 75, kind: "tree" },
    { x: 8, y: 85, kind: "water" },
    { x: 45, y: 88, kind: "tree" },
    { x: 65, y: 18, kind: "tree" },
    { x: 20, y: 45, kind: "stone" },
    { x: 78, y: 45, kind: "stone" },
    { x: 50, y: 5, kind: "tree" },
  ];
  return (
    <div className="absolute inset-0 pointer-events-none">
      {items.map((it, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: `${it.x}%`, top: `${it.y}%`, transform: "translate(-50%,-50%)" }}
        >
          {it.kind === "tree" && <PixelTree />}
          {it.kind === "water" && <div className="w-6 h-3 bg-pixel-water pixel-block" />}
          {it.kind === "stone" && <div className="w-4 h-4 bg-pixel-stone pixel-block" />}
        </div>
      ))}
    </div>
  );
}

function PixelTree() {
  return (
    <div className="flex flex-col items-center" style={{ imageRendering: "pixelated" }}>
      <div className="w-5 h-5 bg-pixel-grass pixel-block" />
      <div className="w-1.5 h-2 bg-pixel-dirt" />
    </div>
  );
}
