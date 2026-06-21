import { useState } from "react";
import { Bell, LogOut, ChevronRight, Sparkles } from "lucide-react";
import { useGetProfile, useUpdateProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { formatDuration } from "@/lib/format";

export default function Profile() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();

  const [weeklyGoal, setWeeklyGoal] = useState<string>("");
  const [units, setUnits] = useState<"km" | "mi">("km");
  const [notifications, setNotifications] = useState(true);
  const [initialized, setInitialized] = useState(false);

  if (profile && !initialized) {
    setWeeklyGoal(String(profile.weeklyGoalRuns));
    setUnits(profile.units as "km" | "mi");
    setInitialized(true);
  }

  async function saveGoal() {
    const n = parseInt(weeklyGoal, 10);
    if (isNaN(n) || n < 1 || n > 30) {
      toast({ title: "Enter a valid number (1–30)" });
      return;
    }
    await updateProfile.mutateAsync({ data: { weeklyGoalRuns: n } });
    await qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
    toast({ title: "Goal saved!" });
  }

  async function toggleUnits() {
    const next = units === "km" ? "mi" : "km";
    setUnits(next);
    await updateProfile.mutateAsync({ data: { units: next } });
    await qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
  }

  const totalHours = profile ? Math.floor(profile.totalDurationSeconds / 3600) : 0;
  const totalMins = profile ? Math.floor((profile.totalDurationSeconds % 3600) / 60) : 0;

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24 space-y-5">
        <h1 className="text-2xl font-black text-black">Profile</h1>

        {/* Avatar + name */}
        {isLoading ? (
          <Skeleton className="h-24 rounded-2xl" />
        ) : (
          <div className="bg-card rounded-2xl border border-card-border p-6 flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="bg-black text-white text-xl font-black">AM</AvatarFallback>
            </Avatar>
            <div>
              <div className="text-xl font-black text-black">{profile?.name ?? "Alex Morgan"}</div>
              <div className="text-sm text-muted-foreground">Personal runner</div>
            </div>
          </div>
        )}

        {/* Weekly goal */}
        <div className="bg-card rounded-2xl border border-card-border p-5">
          <h3 className="font-bold text-black mb-3">Weekly Goal</h3>
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <Label htmlFor="goal" className="text-xs text-muted-foreground mb-1 block">Runs per week</Label>
              <Input
                id="goal"
                type="number"
                min="1"
                max="30"
                value={weeklyGoal}
                onChange={e => setWeeklyGoal(e.target.value)}
                className="rounded-xl w-24"
              />
            </div>
            <Button
              onClick={saveGoal}
              disabled={updateProfile.isPending}
              className="rounded-xl font-bold text-black mt-4"
              style={{ backgroundColor: "#CAFF00" }}
            >
              Save
            </Button>
          </div>
        </div>

        {/* All-time stats */}
        {isLoading ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : (
          <div className="bg-card rounded-2xl border border-card-border p-5">
            <h3 className="font-bold text-black mb-4">All-Time Stats</h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Total Distance", value: `${profile?.totalDistanceKm?.toFixed(0) ?? 0} km` },
                { label: "Total Runs", value: String(profile?.totalRuns ?? 0) },
                { label: "Total Time", value: `${totalHours}h ${totalMins}m` },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl font-black text-black">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upgrade card */}
        <div className="rounded-2xl p-5 flex items-center gap-4" style={{ background: "linear-gradient(135deg, #1a1a1a, #2d2d2d)" }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#CAFF00" }}>
            <Sparkles className="w-5 h-5 text-black" />
          </div>
          <div className="flex-1">
            <div className="font-bold text-white text-sm">Upgrade to Pro</div>
            <div className="text-xs text-white/60 mt-0.5">Advanced analytics, training plans & more</div>
          </div>
          <Button
            disabled
            className="shrink-0 text-xs font-bold text-black rounded-xl h-8 px-4"
            style={{ backgroundColor: "#CAFF00" }}
          >
            Upgrade
          </Button>
        </div>

        {/* Settings */}
        <div className="bg-card rounded-2xl border border-card-border overflow-hidden">
          <h3 className="font-bold text-black px-5 pt-4 pb-3">Settings</h3>

          <div className="border-t border-border">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <span className="text-sm font-medium text-black">Units</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{units === "km" ? "Kilometers" : "Miles"}</span>
                <button
                  onClick={toggleUnits}
                  className="px-3 py-1 rounded-full text-xs font-bold border text-black transition-all"
                  style={{ backgroundColor: "#CAFF00", borderColor: "#CAFF00" }}
                >
                  {units === "km" ? "km" : "mi"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-black">Notifications</span>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>

            <button className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/40 transition-colors text-left">
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-black">Sign Out</span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
