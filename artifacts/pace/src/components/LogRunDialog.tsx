import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateRun, getListRunsQueryKey, getGetWeeklyStatsQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const RUN_TYPES = ["Easy", "Tempo", "Long", "Recovery", "Interval"] as const;
type RunType = typeof RUN_TYPES[number];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function LogRunDialog({ open, onOpenChange }: Props) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const createRun = useCreateRun();

  const [type, setType] = useState<RunType>("Easy");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
  });
  const [name, setName] = useState("");

  function parseDuration(val: string): number {
    const parts = val.split(":").map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parseInt(val, 10) || 0;
  }

  async function handleSave() {
    const distKm = parseFloat(distance);
    const durSec = parseDuration(duration);
    if (!distKm || !durSec) {
      toast({ title: "Fill in distance and duration" });
      return;
    }

    const dateTime = new Date(`${date}T${time}`);
    const runName = name.trim() || `${type} Run`;
    const avgPace = distKm > 0 ? Math.round(durSec / distKm) : null;

    await createRun.mutateAsync({
      data: {
        name: runName,
        type,
        distanceKm: distKm,
        durationSeconds: durSec,
        date: dateTime.toISOString(),
        avgPaceSecPerKm: avgPace,
        calories: Math.round(distKm * 60),
      },
    });

    await Promise.all([
      qc.invalidateQueries({ queryKey: getListRunsQueryKey() }),
      qc.invalidateQueries({ queryKey: getGetWeeklyStatsQueryKey() }),
      qc.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey({ period: "7d" }) }),
    ]);

    toast({ title: "Run logged! Keep it up, Alex." });
    onOpenChange(false);

    // Reset
    setType("Easy");
    setDistance("");
    setDuration("");
    setName("");
    setDate(new Date().toISOString().slice(0, 10));
    const now = new Date();
    setTime(`${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Log a Run</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Run Type */}
          <div>
            <Label className="text-sm font-semibold mb-2 block">Type</Label>
            <div className="flex flex-wrap gap-2">
              {RUN_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-sm font-medium border transition-all",
                    type === t
                      ? "border-transparent text-black"
                      : "border-border text-muted-foreground hover:border-gray-300"
                  )}
                  style={type === t ? { backgroundColor: "#CAFF00", borderColor: "#CAFF00" } : {}}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Distance */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="distance" className="text-sm font-semibold mb-1.5 block">Distance (km)</Label>
              <Input
                id="distance"
                type="number"
                step="0.1"
                min="0"
                placeholder="0.0"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="duration" className="text-sm font-semibold mb-1.5 block">Duration (mm:ss)</Label>
              <Input
                id="duration"
                type="text"
                placeholder="45:00"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="rounded-xl"
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date" className="text-sm font-semibold mb-1.5 block">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="time" className="text-sm font-semibold mb-1.5 block">Time</Label>
              <Input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded-xl"
              />
            </div>
          </div>

          {/* Name */}
          <div>
            <Label htmlFor="run-name" className="text-sm font-semibold mb-1.5 block">Name (optional)</Label>
            <Input
              id="run-name"
              type="text"
              placeholder={`${type} Run`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl"
            />
          </div>

          {/* Save */}
          <Button
            onClick={handleSave}
            disabled={createRun.isPending}
            className="w-full h-12 rounded-xl font-bold text-base text-black active:scale-[0.98] transition-transform"
            style={{ backgroundColor: "#CAFF00" }}
          >
            {createRun.isPending ? "Saving..." : "Save Run"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
