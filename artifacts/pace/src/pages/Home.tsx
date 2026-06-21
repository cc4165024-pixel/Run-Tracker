import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowUpRight, ArrowDownRight, MapPin, Clock, Flame, Play, ChevronRight, Trash2, Trophy, Moon } from "lucide-react";
import { useListRuns, useGetWeeklyStats, useGetPersonalRecords, useDeleteRun, getListRunsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import RunMap from "@/components/RunMap";
import RouteThumbnail from "@/components/RouteThumbnail";
import SparkLine from "@/components/SparkLine";
import LogRunDialog from "@/components/LogRunDialog";
import { formatDuration, formatPace, formatDistance, formatDate } from "@/lib/format";
import { RUN_TYPE_COLORS, RUN_TYPE_DOT } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function ChangeBadge({ pct }: { pct: number }) {
  const up = pct >= 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-semibold ${up ? "text-emerald-600" : "text-red-500"}`}>
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {Math.abs(pct)}% vs last week
    </span>
  );
}

export default function Home() {
  const [, navigate] = useLocation();
  const [logOpen, setLogOpen] = useState(false);
  const [hoveredRunId, setHoveredRunId] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: allRuns, isLoading: runsLoading } = useListRuns({ limit: 10 });
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyStats();
  const { data: records } = useGetPersonalRecords();
  const deleteRun = useDeleteRun();

  const recentRuns = allRuns?.slice(0, 3) ?? [];
  const lastRun = allRuns?.[0];
  const lastRunCoords: [number, number][] = (() => {
    try { return JSON.parse(lastRun?.routeCoordinates ?? "[]"); } catch { return []; }
  })();

  async function handleDelete(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    await deleteRun.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListRunsQueryKey() });
    toast({ title: "Run deleted" });
  }

  const statsCards = weeklyLoading ? null : [
    {
      label: "Distance",
      value: `${weekly?.distanceKm?.toFixed(1) ?? "0"} km`,
      pct: weekly?.distanceChangePct ?? 0,
      color: "#CAFF00",
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      label: "Time",
      value: formatDuration(weekly?.durationSeconds),
      pct: weekly?.timeChangePct ?? 0,
      color: "#60a5fa",
      icon: <Clock className="w-4 h-4" />,
    },
    {
      label: "Elevation",
      value: `${weekly?.elevationM ?? 0} m`,
      pct: weekly?.elevationChangePct ?? 0,
      color: "#a78bfa",
      icon: <ArrowUpRight className="w-4 h-4" />,
      note: "est.",
    },
    {
      label: "Runs",
      value: String(weekly?.runsCount ?? 0),
      pct: weekly?.runsChangePct ?? 0,
      color: "#CAFF00",
      icon: <Play className="w-4 h-4" />,
    },
  ];

  const completedPct = weekly
    ? Math.round((weekly.completedRuns / Math.max(weekly.goalRuns, 1)) * 100)
    : 0;

  // Achievement from records
  const achievement1 = records?.fastest10kSeconds
    ? {
        icon: <Trophy className="w-5 h-5 text-amber-500" />,
        bg: "bg-amber-50",
        name: "10K Crusher",
        desc: `Completed a 10K in ${formatDuration(records.fastest10kSeconds).replace(/^(\d+):/, "$1 min ").replace(/:(\d+)$/, " sec")}`,
      }
    : null;

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24 space-y-5">

        {/* Greeting */}
        <div>
          <h1 className="text-2xl font-bold text-black">{greeting()}, Alex</h1>
          <p className="text-muted-foreground mt-0.5">Ready for your next run?</p>
        </div>

        {/* Hero banner */}
        <div
          className="relative rounded-3xl overflow-hidden h-52 flex items-end p-6"
          style={{
            background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 50%, #1a1a1a 100%)",
          }}
        >
          <div className="absolute inset-0 opacity-30"
            style={{
              background: "url('https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800&q=80') center/cover",
            }}
          />
          <div className="absolute inset-0" style={{
            background: "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.3) 100%)"
          }} />
          <div className="relative z-10">
            <h2 className="text-xl font-black text-white leading-tight">
              You don't find willpower,<br />you create it.
            </h2>
            <p className="text-white/60 text-sm mt-1 mb-4">Keep showing up.</p>
            <button
              onClick={() => setLogOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold text-black active:scale-95 transition-transform"
              style={{ backgroundColor: "#CAFF00" }}
            >
              <Play className="w-3.5 h-3.5 fill-black" />
              Start a Run
            </button>
          </div>
        </div>

        {/* This Week stats */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">This Week</h3>
          {weeklyLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {[0,1,2,3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {statsCards?.map((card) => (
                <div key={card.label} className="bg-card rounded-2xl p-4 border border-card-border">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-muted-foreground">{card.icon}</span>
                    <span className="text-xs text-muted-foreground font-medium">{card.label}{card.note ? ` (${card.note})` : ""}</span>
                  </div>
                  <div className="text-2xl font-black text-black mt-1">{card.value}</div>
                  <ChangeBadge pct={card.pct} />
                  <div className="mt-2">
                    <SparkLine color={card.color} width={80} height={20} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weekly Progress */}
        <div className="bg-card rounded-2xl p-5 border border-card-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-black">Weekly Progress</h3>
            <span className="text-xs font-medium text-muted-foreground cursor-pointer hover:text-black transition-colors">View goals</span>
          </div>

          {weeklyLoading ? <Skeleton className="h-20" /> : (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{weekly?.completedRuns} of {weekly?.goalRuns} runs</span>
                <span className="text-3xl font-black text-black">{completedPct}%</span>
              </div>
              <div className="h-2.5 bg-muted rounded-full overflow-hidden mb-4">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(completedPct, 100)}%`,
                    background: "linear-gradient(to right, #CAFF00, #a3e635)",
                  }}
                />
              </div>
              <div className="flex gap-2">
                {weekly?.days.map((day, i) => {
                  const isToday = day.isToday;
                  const hasRun = day.hasRun;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs text-muted-foreground font-medium">{day.label}</span>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        isToday
                          ? "bg-black text-white"
                          : hasRun
                          ? "text-black"
                          : "border border-border text-muted-foreground"
                      }`}
                        style={hasRun && !isToday ? { backgroundColor: "#CAFF00" } : {}}
                      >
                        {hasRun && !isToday ? "✓" : day.date.slice(-2)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Your Last Run */}
        <div className="bg-card rounded-2xl overflow-hidden border border-card-border">
          <div className="p-5 pb-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-black">Your Last Run</h3>
              {lastRun && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/runs/${lastRun.id}`)}
                  className="text-xs font-semibold rounded-full h-7 px-3 text-black"
                  style={{ backgroundColor: "#CAFF00" }}
                >
                  View Run
                </Button>
              )}
            </div>
            {runsLoading ? (
              <Skeleton className="h-40 rounded-xl" />
            ) : lastRun ? (
              <>
                <span className="text-xs text-muted-foreground">{formatDate(lastRun.date, "EEEE, MMM d")}</span>
                <RunMap coordinates={lastRunCoords} height={180} className="mt-2" />
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {[
                    { label: "Distance", value: formatDistance(lastRun.distanceKm) },
                    { label: "Time", value: formatDuration(lastRun.durationSeconds) },
                    { label: "Pace", value: formatPace(lastRun.avgPaceSecPerKm) },
                    { label: "Cal", value: `${lastRun.calories ?? "—"} kcal` },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <div className="text-xs text-muted-foreground">{s.label}</div>
                      <div className="text-sm font-bold text-black mt-0.5">{s.value}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">No runs yet</div>
            )}
          </div>
        </div>

        {/* Recent Runs */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-black">Recent Runs</h3>
            <button
              onClick={() => navigate("/runs")}
              className="flex items-center gap-0.5 text-xs font-semibold text-muted-foreground hover:text-black transition-colors"
            >
              See all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="bg-card rounded-2xl border border-card-border overflow-hidden">
            {runsLoading
              ? [0,1,2].map(i => <Skeleton key={i} className="h-16 m-3 rounded-xl" />)
              : recentRuns.map((run, i) => {
                const coords: [number, number][] = (() => {
                  try { return JSON.parse(run.routeCoordinates ?? "[]"); } catch { return []; }
                })();
                return (
                  <div
                    key={run.id}
                    onClick={() => navigate(`/runs/${run.id}`)}
                    onMouseEnter={() => setHoveredRunId(run.id)}
                    onMouseLeave={() => setHoveredRunId(null)}
                    className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors relative ${
                      i < recentRuns.length - 1 ? "border-b border-border" : ""
                    } hover:bg-muted/50`}
                  >
                    <RouteThumbnail coordinates={coords} size={44} />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-black truncate">{run.name}</div>
                      <div className="text-xs text-muted-foreground">{formatDate(run.date, "EEE, MMM d")}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-black">{run.distanceKm.toFixed(1)} km</div>
                      <div className="text-xs text-muted-foreground">{formatPace(run.avgPaceSecPerKm)}</div>
                    </div>
                    {hoveredRunId === run.id && (
                      <button
                        onClick={(e) => handleDelete(run.id, e)}
                        className="ml-2 p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Upcoming Workout */}
        <div className="bg-card rounded-2xl p-5 border border-card-border">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-black">Upcoming Workout</h3>
            <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: "#CAFF00" }}>
              <Play className="w-3 h-3 text-black fill-black" />
            </div>
          </div>
          <div className="text-xs text-muted-foreground mb-3">Coming soon</div>
          <div className="font-bold text-lg text-black">Tempo Run</div>
          <div className="text-sm text-muted-foreground mb-4">Tomorrow · 6:30 AM</div>
          <div className="flex gap-4 mb-4">
            {[
              { label: "Distance", value: "8 km" },
              { label: "Target Pace", value: "5:40/km" },
              { label: "Intensity", value: "Moderate" },
            ].map(s => (
              <div key={s.label}>
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <div className="text-sm font-semibold text-black">{s.value}</div>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="text-xs rounded-xl" disabled>
            View workout
          </Button>
        </div>

        {/* Achievements */}
        <div className="bg-card rounded-2xl p-5 border border-card-border">
          <h3 className="font-bold text-black mb-4">Recent Achievements</h3>
          <div className="space-y-3">
            {achievement1 && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                  {achievement1.icon}
                </div>
                <div>
                  <div className="font-semibold text-sm text-black">{achievement1.name}</div>
                  <div className="text-xs text-muted-foreground">{achievement1.desc}</div>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#CAFF00" }}>
                <Moon className="w-5 h-5 text-black" />
              </div>
              <div>
                <div className="font-semibold text-sm text-black">Early Bird</div>
                <div className="text-xs text-muted-foreground">Completed 5 runs before 7 AM</div>
              </div>
            </div>
          </div>
        </div>

      </div>

      <LogRunDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}
