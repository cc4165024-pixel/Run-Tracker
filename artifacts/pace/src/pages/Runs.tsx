import { useState } from "react";
import { useLocation } from "wouter";
import { Search, Trash2 } from "lucide-react";
import { useListRuns, useDeleteRun, getListRunsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import RouteThumbnail from "@/components/RouteThumbnail";
import { formatDate, formatDuration, formatPace } from "@/lib/format";
import { RUN_TYPE_COLORS } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const RUN_TYPE_OPTIONS = ["All", "Easy", "Tempo", "Long", "Recovery", "Interval"];

export default function Runs() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const deleteRun = useDeleteRun();

  const { data: runs, isLoading } = useListRuns(
    typeFilter !== "All"
      ? { type: typeFilter }
      : search
      ? { search }
      : {}
  );

  const filtered = (runs ?? []).filter(r => {
    if (!search) return true;
    return r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.type.toLowerCase().includes(search.toLowerCase());
  });

  // Group by month
  const byMonth: Record<string, typeof filtered> = {};
  for (const run of filtered) {
    const key = formatDate(run.date, "MMMM yyyy");
    if (!byMonth[key]) byMonth[key] = [];
    byMonth[key].push(run);
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await deleteRun.mutateAsync({ id: deleteId });
    await qc.invalidateQueries({ queryKey: getListRunsQueryKey() });
    toast({ title: "Run deleted" });
    setDeleteId(null);
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-2xl font-black text-black">All Runs</h1>
          <div className="relative w-44">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9 rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Type filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 scrollbar-hide">
          {RUN_TYPE_OPTIONS.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all ${
                typeFilter === t
                  ? "border-transparent text-black"
                  : "border-border text-muted-foreground hover:border-gray-300"
              }`}
              style={typeFilter === t ? { backgroundColor: "#CAFF00", borderColor: "#CAFF00" } : {}}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Runs list */}
        {isLoading ? (
          <div className="space-y-2">
            {[0,1,2,3,4].map(i => <Skeleton key={i} className="h-16 rounded-2xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <p className="text-lg font-semibold">No runs found</p>
            <p className="text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(byMonth).map(([month, monthRuns]) => (
              <div key={month}>
                <div className="sticky top-16 z-10 bg-background/90 backdrop-blur-sm py-2 mb-2">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{month}</h3>
                </div>
                <div className="bg-card rounded-2xl border border-card-border overflow-hidden">
                  {monthRuns.map((run, i) => {
                    const coords: [number, number][] = (() => {
                      try { return JSON.parse(run.routeCoordinates ?? "[]"); } catch { return []; }
                    })();
                    return (
                      <div
                        key={run.id}
                        onClick={() => navigate(`/runs/${run.id}`)}
                        onMouseEnter={() => setHoveredId(run.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors relative ${
                          i < monthRuns.length - 1 ? "border-b border-border" : ""
                        } hover:bg-muted/40`}
                      >
                        <RouteThumbnail coordinates={coords} size={44} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RUN_TYPE_COLORS[run.type] ?? "bg-gray-100 text-gray-700"}`}>
                              {run.type}
                            </span>
                          </div>
                          <div className="font-semibold text-sm text-black truncate">{run.name}</div>
                          <div className="text-xs text-muted-foreground">{formatDate(run.date, "EEE, MMM d · h:mm a")}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-black">{run.distanceKm.toFixed(1)} km</div>
                          <div className="text-xs text-muted-foreground">{formatPace(run.avgPaceSecPerKm)}</div>
                          <div className="text-xs text-muted-foreground">{formatDuration(run.durationSeconds)}</div>
                        </div>
                        {hoveredId === run.id && (
                          <button
                            onClick={e => { e.stopPropagation(); setDeleteId(run.id); }}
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
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={v => !v && setDeleteId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this run?</AlertDialogTitle>
            <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="rounded-xl bg-destructive text-white hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
