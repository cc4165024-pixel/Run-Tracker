import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, MoreHorizontal, Trash2, Edit } from "lucide-react";
import { useGetRun, useDeleteRun, getListRunsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import RunMap from "@/components/RunMap";
import { formatDate, formatDuration, formatPace, formatDistance } from "@/lib/format";
import { RUN_TYPE_COLORS } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

interface Props {
  id: string;
}

export default function RunDetail({ id }: Props) {
  const [, navigate] = useLocation();
  const [showDelete, setShowDelete] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const runId = parseInt(id, 10);
  const { data: run, isLoading } = useGetRun(runId, {
    query: { enabled: !!runId },
  });

  const deleteRun = useDeleteRun();

  const coords: [number, number][] = (() => {
    try { return JSON.parse(run?.routeCoordinates ?? "[]"); } catch { return []; }
  })();

  const splits: number[] = (() => {
    try { return JSON.parse(run?.splits ?? "[]"); } catch { return []; }
  })();

  async function handleDelete() {
    await deleteRun.mutateAsync({ id: runId });
    await qc.invalidateQueries({ queryKey: getListRunsQueryKey() });
    toast({ title: "Run deleted" });
    navigate("/runs");
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-2xl mx-auto px-4 space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="min-h-screen bg-background pt-24 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold text-black">Run not found</p>
          <button onClick={() => navigate("/runs")} className="text-sm text-muted-foreground mt-2 hover:text-black">
            Back to runs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24">
        {/* Back + actions */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate("/runs")}
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <MoreHorizontal className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              <DropdownMenuItem className="gap-2 cursor-pointer">
                <Edit className="w-4 h-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                onClick={() => setShowDelete(true)}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Title */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${RUN_TYPE_COLORS[run.type] ?? "bg-gray-100 text-gray-700"}`}>
              {run.type}
            </span>
          </div>
          <h1 className="text-2xl font-black text-black">{run.name}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{formatDate(run.date, "EEEE, MMMM d, yyyy · h:mm a")}</p>
        </div>

        {/* Map */}
        <RunMap coordinates={coords} height={280} className="mb-5" />

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            { label: "Distance", value: formatDistance(run.distanceKm) },
            { label: "Duration", value: formatDuration(run.durationSeconds) },
            { label: "Avg Pace", value: formatPace(run.avgPaceSecPerKm) },
            { label: "Calories", value: run.calories ? `${run.calories} kcal` : "—" },
          ].map(s => (
            <div key={s.label} className="bg-card rounded-2xl p-3 border border-card-border text-center">
              <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
              <div className="text-sm font-bold text-black leading-tight">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Splits */}
        {splits.length > 0 && (
          <div className="bg-card rounded-2xl border border-card-border overflow-hidden mb-5">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="font-bold text-black">Kilometer Splits</h3>
            </div>
            <div className="divide-y divide-border">
              {splits.map((sec, i) => {
                const pace = formatPace(sec);
                const isFirst = i === 0;
                const isFastest = sec === Math.min(...splits);
                return (
                  <div key={i} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm text-muted-foreground font-medium">km {i + 1}</span>
                    <div className="flex items-center gap-2">
                      {isFastest && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-black" style={{ backgroundColor: "#CAFF00" }}>
                          Fastest
                        </span>
                      )}
                      <span className="text-sm font-bold text-black">{pace}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Notes */}
        {run.notes && (
          <div className="bg-card rounded-2xl p-5 border border-card-border mb-5">
            <h3 className="font-bold text-black mb-2">Notes</h3>
            <p className="text-sm text-muted-foreground">{run.notes}</p>
          </div>
        )}
      </div>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{run.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-xl bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
