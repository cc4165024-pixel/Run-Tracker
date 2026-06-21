import { Router, type IRouter } from "express";
import { gte, lt, and, sql, desc, asc } from "drizzle-orm";
import { db, runsTable } from "@workspace/db";
import {
  GetStatsSummaryQueryParams,
  GetStatsSummaryResponse,
  GetWeeklyStatsResponse,
  GetStatsChartQueryParams,
  GetStatsChartResponse,
  GetPersonalRecordsResponse,
  GetRunsByDayOfWeekQueryParams,
  GetRunsByDayOfWeekResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getPeriodDates(period: string): { start: Date; prevStart: Date } {
  const now = new Date();
  const end = now;

  let daysBack: number;
  switch (period) {
    case "7d": daysBack = 7; break;
    case "30d": daysBack = 30; break;
    case "3m": daysBack = 90; break;
    case "6m": daysBack = 180; break;
    case "1y": daysBack = 365; break;
    default: daysBack = 3650; break;
  }

  const start = new Date(end);
  start.setDate(start.getDate() - daysBack);

  const prevStart = new Date(start);
  prevStart.setDate(prevStart.getDate() - daysBack);

  return { start, prevStart };
}

router.get("/stats/summary", async (req, res): Promise<void> => {
  const parsed = GetStatsSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { period } = parsed.data;
  const { start, prevStart } = getPeriodDates(period);

  const currentRuns = await db
    .select()
    .from(runsTable)
    .where(gte(runsTable.date, start));

  const prevRuns = await db
    .select()
    .from(runsTable)
    .where(and(gte(runsTable.date, prevStart), lt(runsTable.date, start)));

  const sumDist = (runs: typeof currentRuns) =>
    runs.reduce((s, r) => s + r.distanceKm, 0);
  const sumDur = (runs: typeof currentRuns) =>
    runs.reduce((s, r) => s + r.durationSeconds, 0);
  const avgPace = (runs: typeof currentRuns) => {
    const withPace = runs.filter(r => r.avgPaceSecPerKm);
    if (!withPace.length) return null;
    return Math.round(withPace.reduce((s, r) => s + (r.avgPaceSecPerKm ?? 0), 0) / withPace.length);
  };
  const sumElev = (runs: typeof currentRuns) =>
    runs.reduce((s, r) => s + (r.elevationM ?? 0), 0);

  const currentDist = sumDist(currentRuns);
  const prevDist = sumDist(prevRuns);
  const currentDur = sumDur(currentRuns);
  const prevDur = sumDur(prevRuns);
  const currentPace = avgPace(currentRuns);
  const prevPace = avgPace(prevRuns);

  const pct = (curr: number, prev: number) =>
    prev === 0 ? (curr > 0 ? 100 : 0) : Math.round(((curr - prev) / prev) * 100);

  res.json(GetStatsSummaryResponse.parse({
    totalDistanceKm: Math.round(currentDist * 10) / 10,
    totalRuns: currentRuns.length,
    totalDurationSeconds: currentDur,
    avgPaceSecPerKm: currentPace,
    totalElevationM: sumElev(currentRuns),
    distanceChangePct: pct(currentDist, prevDist),
    runsChangePct: pct(currentRuns.length, prevRuns.length),
    paceChangePct: currentPace && prevPace ? pct(currentPace, prevPace) : 0,
  }));
});

router.get("/stats/weekly", async (req, res): Promise<void> => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
  monday.setHours(0, 0, 0, 0);

  const lastMonday = new Date(monday);
  lastMonday.setDate(lastMonday.getDate() - 7);

  const thisWeekRuns = await db
    .select()
    .from(runsTable)
    .where(gte(runsTable.date, monday));

  const lastWeekRuns = await db
    .select()
    .from(runsTable)
    .where(and(gte(runsTable.date, lastMonday), lt(runsTable.date, monday)));

  const sumDist = (runs: typeof thisWeekRuns) =>
    runs.reduce((s, r) => s + r.distanceKm, 0);
  const sumDur = (runs: typeof thisWeekRuns) =>
    runs.reduce((s, r) => s + r.durationSeconds, 0);
  const sumElev = (runs: typeof thisWeekRuns) =>
    runs.reduce((s, r) => s + (r.elevationM ?? 0), 0);
  const pct = (curr: number, prev: number) =>
    prev === 0 ? (curr > 0 ? 100 : 0) : Math.round(((curr - prev) / prev) * 100);

  const days: Array<{ date: string; label: string; hasRun: boolean; isToday: boolean }> = [];
  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    const isToday = d.toDateString() === now.toDateString();
    const hasRun = thisWeekRuns.some(r => {
      const rd = new Date(r.date);
      return rd.toDateString() === d.toDateString();
    });
    days.push({ date: dateStr, label: dayLabels[i], hasRun, isToday });
  }

  const currentDist = sumDist(thisWeekRuns);
  const prevDist = sumDist(lastWeekRuns);
  const currentDur = sumDur(thisWeekRuns);
  const prevDur = sumDur(lastWeekRuns);
  const currentElev = sumElev(thisWeekRuns);
  const prevElev = sumElev(lastWeekRuns);

  res.json(GetWeeklyStatsResponse.parse({
    distanceKm: Math.round(currentDist * 10) / 10,
    durationSeconds: currentDur,
    elevationM: currentElev,
    runsCount: thisWeekRuns.length,
    distanceChangePct: pct(currentDist, prevDist),
    timeChangePct: pct(currentDur, prevDur),
    elevationChangePct: pct(currentElev, prevElev),
    runsChangePct: pct(thisWeekRuns.length, lastWeekRuns.length),
    days,
    goalRuns: 5,
    completedRuns: thisWeekRuns.length,
  }));
});

router.get("/stats/chart", async (req, res): Promise<void> => {
  const parsed = GetStatsChartQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { period } = parsed.data;
  const { start } = getPeriodDates(period);

  const runs = await db
    .select()
    .from(runsTable)
    .where(gte(runsTable.date, start))
    .orderBy(asc(runsTable.date));

  const byDate: Record<string, number> = {};
  for (const run of runs) {
    const d = new Date(run.date).toISOString().slice(0, 10);
    byDate[d] = (byDate[d] || 0) + run.distanceKm;
  }

  const chartData = Object.entries(byDate).map(([date, distanceKm]) => ({
    date,
    distanceKm: Math.round(distanceKm * 10) / 10,
  }));

  res.json(GetStatsChartResponse.parse(chartData));
});

router.get("/stats/records", async (req, res): Promise<void> => {
  const runs = await db
    .select()
    .from(runsTable)
    .orderBy(desc(runsTable.date));

  let fastest5k: { seconds: number; date: string } | null = null;
  let fastest10k: { seconds: number; date: string } | null = null;
  let longestRun: { km: number; date: string } | null = null;

  for (const run of runs) {
    if (run.avgPaceSecPerKm && run.distanceKm >= 5) {
      const time5k = run.avgPaceSecPerKm * 5;
      if (!fastest5k || time5k < fastest5k.seconds) {
        fastest5k = { seconds: time5k, date: new Date(run.date).toISOString().slice(0, 10) };
      }
    }
    if (run.avgPaceSecPerKm && run.distanceKm >= 10) {
      const time10k = run.avgPaceSecPerKm * 10;
      if (!fastest10k || time10k < fastest10k.seconds) {
        fastest10k = { seconds: time10k, date: new Date(run.date).toISOString().slice(0, 10) };
      }
    }
    if (!longestRun || run.distanceKm > longestRun.km) {
      longestRun = { km: run.distanceKm, date: new Date(run.date).toISOString().slice(0, 10) };
    }
  }

  res.json(GetPersonalRecordsResponse.parse({
    fastest5kSeconds: fastest5k?.seconds ?? null,
    fastest5kDate: fastest5k?.date ?? null,
    fastest10kSeconds: fastest10k?.seconds ?? null,
    fastest10kDate: fastest10k?.date ?? null,
    longestRunKm: longestRun?.km ?? null,
    longestRunDate: longestRun?.date ?? null,
  }));
});

router.get("/stats/runs-by-day", async (req, res): Promise<void> => {
  const parsed = GetRunsByDayOfWeekQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { period } = parsed.data;
  const { start } = getPeriodDates(period);

  const runs = await db
    .select()
    .from(runsTable)
    .where(gte(runsTable.date, start));

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const counts: Record<string, number> = {};
  for (const d of dayNames) counts[d] = 0;

  for (const run of runs) {
    const d = new Date(run.date);
    const dayName = dayNames[d.getDay()];
    counts[dayName] = (counts[dayName] || 0) + 1;
  }

  const orderedDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const result = orderedDays.map(day => ({ day, count: counts[day] || 0 }));

  res.json(GetRunsByDayOfWeekResponse.parse(result));
});

export default router;
