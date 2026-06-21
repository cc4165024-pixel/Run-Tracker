import { Info } from "lucide-react";

function getWeekDays() {
  const today = new Date();
  const days = [];
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));

  const workouts: Record<number, { name: string; detail: string } | null> = {
    0: { name: "Easy Run", detail: "6 km · Zone 2" },
    1: null,
    2: { name: "Tempo Run", detail: "8 km · 5:30/km" },
    3: null,
    4: { name: "Long Run", detail: "15 km · easy pace" },
    5: { name: "Recovery Run", detail: "4 km · very easy" },
    6: null,
  };

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push({
      label: dayNames[i],
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      isToday: d.toDateString() === today.toDateString(),
      workout: workouts[i],
    });
  }

  return days;
}

export default function Plan() {
  const days = getWeekDays();

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-24">
        <h1 className="text-2xl font-black text-black mb-2">Training Plan</h1>

        {/* Coming soon banner */}
        <div className="flex items-center gap-2.5 p-4 rounded-2xl mb-6 border" style={{ backgroundColor: "#CAFF00" + "20", borderColor: "#CAFF00" + "40" }}>
          <Info className="w-4 h-4 text-black shrink-0" />
          <p className="text-sm font-medium text-black">
            Smart training plans coming soon — for now here's a sample week.
          </p>
        </div>

        {/* Weekly calendar */}
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wide mb-3">This Week</h3>
        <div className="space-y-2">
          {days.map((day, i) => (
            <div
              key={i}
              className={`rounded-2xl border p-4 transition-all ${
                day.isToday
                  ? "border-transparent shadow-sm"
                  : "border-card-border bg-card"
              }`}
              style={day.isToday ? { backgroundColor: "#CAFF00", borderColor: "#CAFF00" } : {}}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-xs font-bold uppercase tracking-wide ${day.isToday ? "text-black/60" : "text-muted-foreground"}`}>
                    {day.label} · {day.date}
                    {day.isToday && " · Today"}
                  </div>
                  {day.workout ? (
                    <>
                      <div className={`font-bold text-sm mt-1 ${day.isToday ? "text-black" : "text-black"}`}>
                        {day.workout.name}
                      </div>
                      <div className={`text-xs mt-0.5 ${day.isToday ? "text-black/60" : "text-muted-foreground"}`}>
                        {day.workout.detail}
                      </div>
                    </>
                  ) : (
                    <div className={`text-sm mt-1 font-medium ${day.isToday ? "text-black/60" : "text-muted-foreground"}`}>
                      Rest day
                    </div>
                  )}
                </div>
                {day.workout && (
                  <button
                    disabled
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      day.isToday
                        ? "border-black/20 text-black/60"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    View
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Upgrade hint */}
        <div className="mt-8 rounded-2xl border border-card-border bg-card p-6 text-center">
          <div className="text-3xl mb-3">✦</div>
          <h3 className="font-bold text-black mb-1">Unlock Training Plans</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Adaptive plans that adjust based on your fitness, schedule, and goals.
          </p>
          <button
            disabled
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-black"
            style={{ backgroundColor: "#CAFF00" }}
          >
            Upgrade to Pro
          </button>
        </div>
      </div>
    </div>
  );
}
