import { useState } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import {
  useGetStatsSummary,
  useGetStatsChart,
  useGetRunsByDayOfWeek,
  useGetPersonalRecords,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { formatDuration, formatPace, formatDate } from "@/lib/format";

const PERIODS = ["7d", "30d", "3m", "6m", "1y", "all"] as const;
type Period = typeof PERIODS[number];

const PERIOD_LABELS: Record<Period, string> = {
  "7d": "7D", "30d": "30D", "3m": "3M", "6m": "6M", "1y": "1Y", "all": "All"
};

function ChangeBadge({ pct }: { pct: number }) {
  const up = pct >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
      up ? "text-emerald-700 bg-emerald-50" : "text-red-600 bg-red-50"
    }`}>
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {Math.abs(Math.round(pct))}%
    </span>
  );
}

export default function Stats() {
  const [period, setPeriod] = useState<Period>("30d");

  const { data: summary, isLoading: summaryLoading } = useGetStatsSummary({ period });
  const { data: chart, isLoading: chartLoading } = useGetStatsChart({ period });
  const { data: byDay, isLoading: byDayLoading } = useGetRunsByDayOfWeek({ period });
  const { data: records } = useGetPersonalRecords();

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24">
        <h1 className="text-2xl font-black text-black mb-5">Stats</h1>

        {/* Period tabs */}
        <div className="flex gap-1 p-1 bg-muted rounded-2xl mb-6 w-fit">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition-all ${
                period === p ? "bg-white text-black shadow-sm" : "text-muted-foreground hover:text-black"
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        {/* KPI cards */}
        {summaryLoading ? (
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[0,1,2].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-card rounded-2xl p-4 border border-card-border">
              <div className="text-xs text-muted-foreground mb-1">Total Distance</div>
              <div className="text-xl font-black text-black">{summary?.totalDistanceKm?.toFixed(0) ?? 0}</div>
              <div className="text-xs text-muted-foreground mb-2">km</div>
              <ChangeBadge pct={summary?.distanceChangePct ?? 0} />
            </div>
            <div className="bg-card rounded-2xl p-4 border border-card-border">
              <div className="text-xs text-muted-foreground mb-1">Avg Pace</div>
              <div className="text-xl font-black text-black leading-tight">
                {summary?.avgPaceSecPerKm
                  ? formatPace(summary.avgPaceSecPerKm).replace("/km", "")
                  : "—"}
              </div>
              <div className="text-xs text-muted-foreground mb-2">/km</div>
              <ChangeBadge pct={summary?.paceChangePct ?? 0} />
            </div>
            <div className="bg-card rounded-2xl p-4 border border-card-border">
              <div className="text-xs text-muted-foreground mb-1">Total Time</div>
              <div className="text-xl font-black text-black leading-tight">
                {summary?.totalDurationSeconds
                  ? `${Math.floor(summary.totalDurationSeconds / 3600)}h`
                  : "0h"}
              </div>
              <div className="text-xs text-muted-foreground mb-2">
                {summary?.totalDurationSeconds
                  ? `${Math.floor((summary.totalDurationSeconds % 3600) / 60)}m`
                  : "0m"}
              </div>
              <ChangeBadge pct={0} />
            </div>
          </div>
        )}

        {/* Distance chart */}
        <div className="bg-card rounded-2xl p-5 border border-card-border mb-5">
          <h3 className="font-bold text-black mb-4">Distance Over Time</h3>
          {chartLoading ? (
            <Skeleton className="h-48" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chart ?? []} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="limeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#CAFF00" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#CAFF00" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 90%)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => {
                    try { return new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" }); } catch { return v; }
                  }}
                  tick={{ fontSize: 10, fill: "hsl(0 0% 45%)" }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 10, fill: "hsl(0 0% 45%)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid hsl(0 0% 90%)", fontSize: 12 }}
                  formatter={(v: number) => [`${v} km`, "Distance"]}
                  labelFormatter={(l) => {
                    try { return new Date(l).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); } catch { return l; }
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="distanceKm"
                  stroke="#CAFF00"
                  strokeWidth={2.5}
                  fill="url(#limeGrad)"
                  dot={false}
                  activeDot={{ r: 5, fill: "#CAFF00", stroke: "#000", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Runs by day of week */}
        <div className="bg-card rounded-2xl p-5 border border-card-border mb-5">
          <h3 className="font-bold text-black mb-4">Runs by Day of Week</h3>
          {byDayLoading ? (
            <Skeleton className="h-40" />
          ) : (
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={byDay ?? []} margin={{ top: 0, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 90%)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(0 0% 45%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid hsl(0 0% 90%)", fontSize: 12 }}
                  formatter={(v: number) => [v, "Runs"]}
                />
                <Bar dataKey="count" fill="#CAFF00" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Personal records */}
        <div className="bg-card rounded-2xl border border-card-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="font-bold text-black">Personal Records</h3>
          </div>
          <div className="divide-y divide-border">
            {[
              {
                label: "Fastest 5K",
                value: records?.fastest5kSeconds ? formatDuration(records.fastest5kSeconds) : "—",
                date: records?.fastest5kDate ? formatDate(records.fastest5kDate, "MMM d, yyyy") : null,
              },
              {
                label: "Fastest 10K",
                value: records?.fastest10kSeconds ? formatDuration(records.fastest10kSeconds) : "—",
                date: records?.fastest10kDate ? formatDate(records.fastest10kDate, "MMM d, yyyy") : null,
              },
              {
                label: "Longest Run",
                value: records?.longestRunKm ? `${records.longestRunKm.toFixed(1)} km` : "—",
                date: records?.longestRunDate ? formatDate(records.longestRunDate, "MMM d, yyyy") : null,
              },
            ].map(r => (
              <div key={r.label} className="flex items-center justify-between px-5 py-3.5">
                <span className="text-sm font-medium text-muted-foreground">{r.label}</span>
                <div className="text-right">
                  <div className="text-sm font-bold text-black">{r.value}</div>
                  {r.date && <div className="text-xs text-muted-foreground">{r.date}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
