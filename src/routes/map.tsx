import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { sampleShipments } from "@/lib/sampleShipments";
import { motion } from "framer-motion";
import { Truck, MapPin, Snowflake, Pause, Play, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/map")({
  component: MapPage,
  head: () => ({
    meta: [
      { title: "Live Tracker — CryoTrace" },
      { name: "description", content: "Live shipment tracker on a real India map showing pharmaceutical cold-chain transport." },
    ],
  }),
});

// Real India outline (simplified from natural-earth) — viewBox 0 0 1000 1100
// Coordinates: lon 68→97 maps to x 0→1000; lat 37→6 maps to y 0→1100
// Includes Jammu & Kashmir (top), NE states, peninsular tip.
const INDIA_PATH = "M 230 95 L 255 75 L 285 60 L 320 50 L 360 60 L 395 85 L 425 105 L 415 135 L 395 155 L 410 180 L 445 175 L 480 155 L 515 145 L 550 165 L 585 175 L 620 165 L 655 175 L 690 195 L 720 215 L 755 220 L 790 215 L 820 235 L 855 250 L 880 275 L 895 305 L 905 340 L 895 370 L 870 380 L 845 360 L 820 365 L 810 395 L 830 425 L 855 450 L 870 485 L 855 510 L 825 510 L 795 495 L 770 505 L 745 530 L 725 565 L 705 600 L 680 635 L 655 670 L 625 705 L 600 745 L 580 790 L 560 835 L 535 875 L 500 905 L 460 920 L 420 905 L 385 875 L 360 830 L 345 780 L 345 730 L 360 685 L 385 645 L 400 605 L 385 575 L 360 555 L 330 540 L 305 515 L 285 485 L 270 450 L 260 415 L 250 380 L 240 345 L 230 310 L 220 275 L 215 240 L 220 205 L 225 170 L 230 135 Z";

// Convert lon/lat to SVG x/y on the 1000x1100 viewBox
function project(lon: number, lat: number): [number, number] {
  const x = ((lon - 68) / (97 - 68)) * 1000;
  const y = ((37 - lat) / (37 - 6)) * 1100;
  return [x, y];
}

// Smooth cubic Bezier route between two points
function smoothPath(a: [number, number], b: [number, number]) {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // gentle curve perpendicular to the route
  const perp = { x: -dy, y: dx };
  const len = Math.sqrt(perp.x * perp.x + perp.y * perp.y) || 1;
  const nx = perp.x / len;
  const ny = perp.y / len;
  const amp = Math.min(60, len * 0.18);
  const c1x = x1 + dx * 0.35 + nx * amp;
  const c1y = y1 + dy * 0.35 + ny * amp;
  const c2x = x1 + dx * 0.65 + nx * amp;
  const c2y = y1 + dy * 0.65 + ny * amp;
  return { d: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`, ctrl: { c1x, c1y, c2x, c2y, p0: { x: x1, y: y1 }, p3: { x: x2, y: y2 } } };
}

function pointAt(ctrl: { c1x: number; c1y: number; c2x: number; c2y: number; p0: { x: number; y: number }; p3: { x: number; y: number } }, t: number) {
  const it = 1 - t;
  const { p0, p3, c1x, c1y, c2x, c2y } = ctrl;
  const x = it * it * it * p0.x + 3 * it * it * t * c1x + 3 * it * t * t * c2x + t * t * t * p3.x;
  const y = it * it * it * p0.y + 3 * it * it * t * c1y + 3 * it * t * t * c2y + t * t * t * p3.y;
  const tx = 3 * it * it * (c1x - p0.x) + 6 * it * t * (c2x - c1x) + 3 * t * t * (p3.x - c2x);
  const ty = 3 * it * it * (c1y - p0.y) + 6 * it * t * (c2y - c1y) + 3 * t * t * (p3.y - c2y);
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI };
}

function MapPage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);

  const shipment = sampleShipments[activeIdx];

  const { originXY, destXY, route } = useMemo(() => {
    const o = project(shipment.origin_lon, shipment.origin_lat);
    const d = project(shipment.dest_lon, shipment.dest_lat);
    return { originXY: o, destXY: d, route: smoothPath(o, d) };
  }, [activeIdx]);

  const pos = pointAt(route.ctrl, t);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setT((prev) => (prev >= 1 ? 0 : prev + 0.004));
    }, 60);
    return () => clearInterval(id);
  }, [playing]);

  const dataIdx = Math.floor(t * (shipment.data.length - 1));
  const cur = shipment.data[dataIdx];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-vibrant flex items-center justify-center shadow-vibrant">
          <Truck className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Live Tracker</h1>
          <p className="text-sm text-muted-foreground">Real-time shipment positions on the India route network.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6 mt-8">
        {/* Map */}
        <div className="lg:col-span-3 relative">
          <div className="rounded-2xl overflow-hidden border border-border shadow-card relative aspect-[10/11] bg-gradient-to-br from-[oklch(0.97_0.02_240)] to-[oklch(0.94_0.04_280)]">
            <svg viewBox="0 0 1000 1100" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 w-full h-full">
              <defs>
                <linearGradient id="indiaFill" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="oklch(0.96 0.04 280)" />
                  <stop offset="100%" stopColor="oklch(0.92 0.06 320)" />
                </linearGradient>
                <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="oklch(0.58 0.24 285)" />
                  <stop offset="100%" stopColor="oklch(0.65 0.27 340)" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* India landmass */}
              <path
                d={INDIA_PATH}
                fill="url(#indiaFill)"
                stroke="oklch(0.45 0.1 285)"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />

              {/* Subtle grid lines (lat) */}
              {[10, 15, 20, 25, 30, 35].map((lat) => {
                const y = ((37 - lat) / 31) * 1100;
                return (
                  <line key={lat} x1={0} y1={y} x2={1000} y2={y} stroke="oklch(0.5 0.05 285 / 0.08)" strokeDasharray="3 6" />
                );
              })}

              {/* Route shadow */}
              <path d={route.d} fill="none" stroke="oklch(0.18 0.03 270 / 0.15)" strokeWidth={8} strokeLinecap="round" />
              {/* Route */}
              <path
                d={route.d}
                fill="none"
                stroke="url(#routeGrad)"
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="0"
                filter="url(#glow)"
              />
              {/* Animated dashed overlay */}
              <path
                d={route.d}
                fill="none"
                stroke="oklch(1 0 0 / 0.85)"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeDasharray="6 10"
              >
                <animate attributeName="stroke-dashoffset" from="0" to="-32" dur="1.2s" repeatCount="indefinite" />
              </path>

              {/* Origin marker */}
              <g>
                <circle cx={originXY[0]} cy={originXY[1]} r={14} fill="oklch(0.68 0.2 155 / 0.25)" />
                <circle cx={originXY[0]} cy={originXY[1]} r={7} fill="oklch(0.68 0.2 155)" stroke="white" strokeWidth={2.5} />
              </g>
              {/* Destination marker */}
              <g>
                <circle cx={destXY[0]} cy={destXY[1]} r={14} fill="oklch(0.63 0.25 22 / 0.25)" />
                <circle cx={destXY[0]} cy={destXY[1]} r={7} fill="oklch(0.63 0.25 22)" stroke="white" strokeWidth={2.5} />
              </g>

              {/* City labels in SVG so they scale */}
              <g fontFamily="Space Grotesk, sans-serif" fontSize={18} fontWeight={600}>
                <rect x={originXY[0] - 50} y={originXY[1] - 38} width={100} height={20} rx={5} fill="white" stroke="oklch(0.68 0.2 155)" strokeWidth={1.5} />
                <text x={originXY[0]} y={originXY[1] - 24} textAnchor="middle" fill="oklch(0.3 0.05 270)">{shipment.origin}</text>
                <rect x={destXY[0] - 50} y={destXY[1] - 38} width={100} height={20} rx={5} fill="white" stroke="oklch(0.63 0.25 22)" strokeWidth={1.5} />
                <text x={destXY[0]} y={destXY[1] - 24} textAnchor="middle" fill="oklch(0.3 0.05 270)">{shipment.destination}</text>
              </g>

              {/* Truck icon at position */}
              <g transform={`translate(${pos.x}, ${pos.y}) rotate(${pos.angle})`}>
                <circle r={22} fill="oklch(0.58 0.24 285 / 0.2)">
                  <animate attributeName="r" values="18;26;18" dur="1.6s" repeatCount="indefinite" />
                </circle>
                <circle r={14} fill="white" stroke="oklch(0.58 0.24 285)" strokeWidth={2.5} />
                <g transform="rotate(0)">
                  <rect x={-9} y={-5} width={18} height={10} rx={1.5} fill="oklch(0.58 0.24 285)" />
                  <rect x={-7} y={-3.5} width={14} height={3} fill="white" opacity={0.9} />
                </g>
              </g>
            </svg>

            {/* HUD */}
            <div className="absolute top-3 left-3 bg-gradient-vibrant text-primary-foreground font-mono text-sm px-3 py-1.5 rounded-lg shadow-vibrant">
              {shipment.id}
            </div>
            <div className="absolute top-3 right-3 bg-card text-foreground font-mono text-sm px-3 py-1.5 rounded-lg border border-border shadow-card">
              {Math.round(t * 100)}%
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-vibrant text-primary-foreground font-semibold shadow-vibrant hover:scale-[1.02] transition"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              onClick={() => setT(0)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-card text-foreground font-semibold border border-border hover:bg-accent"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
            <input
              type="range" min={0} max={1} step={0.001} value={t}
              onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
              className="flex-1 accent-primary"
            />
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          <motion.div
            key={shipment.id + dataIdx}
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            className="bg-gradient-card border border-border rounded-2xl p-5 shadow-card"
          >
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-primary" /> Live Telemetry
            </h3>
            <div className="space-y-2 text-sm">
              <Row label="Inside" value={`${cur.inside_temp.toFixed(1)} °C`} />
              <Row label="Outside" value={`${cur.outside_temp.toFixed(1)} °C`} />
              <Row label="Range" value={`${shipment.safe_temp_min} to ${shipment.safe_temp_max} °C`} />
              <Row label="Insulation" value={shipment.insulation_quality} />
            </div>
          </motion.div>

          <div className="bg-card border border-border rounded-2xl p-3 shadow-card">
            <h3 className="font-bold px-2 py-1 text-sm">Active Shipments</h3>
            <div className="space-y-1 mt-1">
              {sampleShipments.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => { setActiveIdx(i); setT(0); }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-center gap-2 ${
                    activeIdx === i ? "bg-gradient-vibrant text-primary-foreground shadow-soft" : "hover:bg-muted"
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
