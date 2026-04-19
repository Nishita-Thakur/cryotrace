// Cold Chain Integrity Score Engine

export type TimePoint = {
  timestamp?: string | number | Date;
  inside_temp: number;
  outside_temp: number;
};

export type InsulationQuality = "high" | "medium" | "low";

export type IntegrityInputs = {
  timeSeriesData: TimePoint[];
  safe_temp_min: number;
  safe_temp_max: number;
  idle_time: number; // hours
  insulation_quality: InsulationQuality;
};

export type IntegrityResult = {
  safety_score: number;
  status: "Safe" | "Warning" | "Unsafe" | "Insufficient Data";
  total_damage: number;
  time_outside_safe_range: number; // in hours
  max_temperature: number;
  min_temperature: number;
  insufficient: boolean;
};

const LAMBDA = 0.1;
const DELTA = 0.02;
const ETA = 0.15;

const GAMMA: Record<InsulationQuality, number> = {
  high: 0.015,
  medium: 0.02,
  low: 0.03,
};

export function computeIntegrity(inputs: IntegrityInputs): IntegrityResult {
  const { timeSeriesData, safe_temp_min, safe_temp_max, idle_time, insulation_quality } = inputs;

  if (!timeSeriesData || timeSeriesData.length === 0) {
    return {
      safety_score: 0,
      status: "Insufficient Data",
      total_damage: 0,
      time_outside_safe_range: 0,
      max_temperature: 0,
      min_temperature: 0,
      insufficient: true,
    };
  }

  const gamma = GAMMA[insulation_quality];
  let damage = 0;
  let riskZone = 0;
  let timeOutside = 0;
  let maxT = -Infinity;
  let minT = Infinity;

  // Determine intervals (hours) between consecutive points
  const intervals: number[] = [];
  const haveTs = timeSeriesData.every((p) => p.timestamp !== undefined && p.timestamp !== null);
  if (haveTs && timeSeriesData.length > 1) {
    for (let i = 0; i < timeSeriesData.length; i++) {
      if (i === timeSeriesData.length - 1) {
        intervals.push(intervals[intervals.length - 1] ?? 1);
      } else {
        const a = new Date(timeSeriesData[i].timestamp as any).getTime();
        const b = new Date(timeSeriesData[i + 1].timestamp as any).getTime();
        const hrs = Math.max(0, (b - a) / (1000 * 60 * 60));
        intervals.push(hrs || 1);
      }
    }
  } else {
    for (let i = 0; i < timeSeriesData.length; i++) intervals.push(1);
  }

  for (let i = 0; i < timeSeriesData.length; i++) {
    const { inside_temp, outside_temp } = timeSeriesData[i];
    if (inside_temp > maxT) maxT = inside_temp;
    if (inside_temp < minT) minT = inside_temp;

    let penalty = 0;
    if (inside_temp > safe_temp_max) penalty = (inside_temp - safe_temp_max) ** 2;
    else if (inside_temp < safe_temp_min) penalty = (safe_temp_min - inside_temp) ** 2;

    if (penalty > 0) timeOutside += intervals[i];

    // Outside adjustment — clamp to non-negative
    const adjusted = Math.max(0, penalty * (1 + gamma * (outside_temp - inside_temp)));

    damage += adjusted * intervals[i];

    if (outside_temp > 45) riskZone += 2;
    else if (outside_temp > 35) riskZone += 1;
  }

  const D = damage + DELTA * idle_time + ETA * riskZone;
  let score = Math.exp(-LAMBDA * D);
  score = Math.max(0, Math.min(1, score));

  let status: IntegrityResult["status"];
  if (score >= 0.85) status = "Safe";
  else if (score >= 0.6) status = "Warning";
  else status = "Unsafe";

  return {
    safety_score: score,
    status,
    total_damage: D,
    time_outside_safe_range: timeOutside,
    max_temperature: maxT,
    min_temperature: minT,
    insufficient: false,
  };
}
