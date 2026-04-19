// Sample shipment data modeled on Kaggle vaccine distribution dataset structure

import type { TimePoint, InsulationQuality } from "./integrityScore";

export type Shipment = {
  id: string;
  vaccine: string;
  origin: string;
  destination: string;
  origin_lon: number;
  origin_lat: number;
  dest_lon: number;
  dest_lat: number;
  safe_temp_min: number;
  safe_temp_max: number;
  insulation_quality: InsulationQuality;
  idle_time: number;
  data: TimePoint[];
  status_hint: "ok" | "risky" | "broken";
};

function gen(
  baseInside: number,
  baseOutside: number,
  count: number,
  startTs: string,
  variance: number,
  spike?: { at: number; amount: number; duration: number },
): TimePoint[] {
  const out: TimePoint[] = [];
  const start = new Date(startTs).getTime();
  for (let i = 0; i < count; i++) {
    const ts = new Date(start + i * 60 * 60 * 1000).toISOString();
    let inside = baseInside + (Math.sin(i / 3) * variance) + (Math.random() - 0.5) * 0.6;
    let outside = baseOutside + Math.sin(i / 5) * 4 + (Math.random() - 0.5) * 2;
    if (spike && i >= spike.at && i < spike.at + spike.duration) {
      inside += spike.amount;
      outside += spike.amount * 0.6;
    }
    out.push({
      timestamp: ts,
      inside_temp: Number(inside.toFixed(2)),
      outside_temp: Number(outside.toFixed(2)),
    });
  }
  return out;
}

// Real geographic coordinates (lon, lat) for Indian cities — including J&K route
export const sampleShipments: Shipment[] = [
  {
    id: "SHP-1041",
    vaccine: "Pfizer-BioNTech COVID-19",
    origin: "Mumbai",
    destination: "Delhi",
    origin_lon: 72.87, origin_lat: 19.07,
    dest_lon: 77.21, dest_lat: 28.61,
    safe_temp_min: -80, safe_temp_max: -60,
    insulation_quality: "high",
    idle_time: 1.5,
    data: gen(-70, 28, 24, "2025-01-12T06:00:00Z", 1.5),
    status_hint: "ok",
  },
  {
    id: "SHP-2087",
    vaccine: "Moderna mRNA-1273",
    origin: "Chennai",
    destination: "Bengaluru",
    origin_lon: 80.27, origin_lat: 13.08,
    dest_lon: 77.59, dest_lat: 12.97,
    safe_temp_min: -25, safe_temp_max: -15,
    insulation_quality: "medium",
    idle_time: 3,
    data: gen(-20, 32, 18, "2025-02-03T08:00:00Z", 1.2, { at: 9, amount: 8, duration: 4 }),
    status_hint: "risky",
  },
  {
    id: "SHP-3155",
    vaccine: "AstraZeneca Covishield",
    origin: "Hyderabad",
    destination: "Kolkata",
    origin_lon: 78.49, origin_lat: 17.39,
    dest_lon: 88.36, dest_lat: 22.57,
    safe_temp_min: 2, safe_temp_max: 8,
    insulation_quality: "medium",
    idle_time: 2,
    data: gen(5, 30, 20, "2025-02-15T05:00:00Z", 0.8),
    status_hint: "ok",
  },
  {
    id: "SHP-4291",
    vaccine: "Insulin Glargine",
    origin: "Pune",
    destination: "Ahmedabad",
    origin_lon: 73.86, origin_lat: 18.52,
    dest_lon: 72.57, dest_lat: 23.02,
    safe_temp_min: 2, safe_temp_max: 8,
    insulation_quality: "low",
    idle_time: 6,
    data: gen(7, 38, 30, "2025-03-01T07:00:00Z", 1.5, { at: 14, amount: 12, duration: 8 }),
    status_hint: "broken",
  },
  {
    id: "SHP-5320",
    vaccine: "Rabies Vaccine (Verorab)",
    origin: "Delhi",
    destination: "Srinagar",
    origin_lon: 77.21, origin_lat: 28.61,
    dest_lon: 74.79, dest_lat: 34.08,
    safe_temp_min: 2, safe_temp_max: 8,
    insulation_quality: "high",
    idle_time: 1,
    data: gen(4, 18, 16, "2025-03-10T06:30:00Z", 0.6),
    status_hint: "ok",
  },
  {
    id: "SHP-6418",
    vaccine: "Hepatitis B (Engerix-B)",
    origin: "Bhopal",
    destination: "Guwahati",
    origin_lon: 77.41, origin_lat: 23.26,
    dest_lon: 91.74, dest_lat: 26.14,
    safe_temp_min: 2, safe_temp_max: 8,
    insulation_quality: "medium",
    idle_time: 4,
    data: gen(6, 36, 22, "2025-03-22T09:00:00Z", 1.1, { at: 8, amount: 5, duration: 6 }),
    status_hint: "risky",
  },
];

export const vaccineInfo = [
  { name: "Pfizer-BioNTech COVID-19", min: -80, max: -60, notes: "Ultra-cold chain. Limited 31-day stability at 2–8 °C after thaw." },
  { name: "Moderna mRNA-1273", min: -25, max: -15, notes: "Frozen storage; 30 days refrigerated post-thaw." },
  { name: "AstraZeneca Covishield", min: 2, max: 8, notes: "Standard refrigeration. Do not freeze." },
  { name: "Johnson & Johnson Janssen", min: 2, max: 8, notes: "Refrigerated; 4.5 months stability." },
  { name: "Sputnik V", min: -18, max: -18, notes: "Frozen formulation; lyophilised version 2–8 °C." },
  { name: "Sinovac CoronaVac", min: 2, max: 8, notes: "Refrigerated; do not freeze." },
  { name: "MMR (Measles, Mumps, Rubella)", min: 2, max: 8, notes: "Light-sensitive; protect from light." },
  { name: "Varicella (Chickenpox)", min: -50, max: -15, notes: "Frozen storage required." },
  { name: "Polio (IPV)", min: 2, max: 8, notes: "Standard cold chain." },
  { name: "Polio (OPV)", min: -25, max: -15, notes: "Frozen at distribution; 6 months at 2–8 °C." },
  { name: "Hepatitis B (Engerix-B)", min: 2, max: 8, notes: "Do not freeze — efficacy lost." },
  { name: "Influenza (Fluzone)", min: 2, max: 8, notes: "Standard refrigeration." },
  { name: "Yellow Fever", min: 2, max: 8, notes: "Reconstituted: use within 1 hour." },
  { name: "Rabies (Verorab)", min: 2, max: 8, notes: "Do not freeze." },
  { name: "Tetanus Toxoid", min: 2, max: 8, notes: "Do not freeze." },
  { name: "BCG", min: 2, max: 8, notes: "Reconstituted: use within 6 hours." },
  { name: "Rotavirus", min: 2, max: 8, notes: "Protect from light." },
  { name: "HPV (Gardasil 9)", min: 2, max: 8, notes: "Protect from light. Do not freeze." },
  { name: "Insulin Glargine", min: 2, max: 8, notes: "Unopened refrigerated; in-use 28 days room temp." },
  { name: "Monoclonal Antibodies", min: 2, max: 8, notes: "Do not shake; protect from light." },
];
