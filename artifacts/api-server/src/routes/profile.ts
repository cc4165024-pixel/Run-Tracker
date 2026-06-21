import { Router, type IRouter } from "express";
import { eq, sum, count } from "drizzle-orm";
import { db, profileTable, runsTable } from "@workspace/db";
import {
  UpdateProfileBody,
  GetProfileResponse,
  UpdateProfileResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function ensureProfile() {
  const [existing] = await db.select().from(profileTable).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(profileTable).values({
    name: "Alex Morgan",
    weeklyGoalRuns: 5,
    units: "km",
  }).returning();
  return created;
}

router.get("/profile", async (req, res): Promise<void> => {
  const profile = await ensureProfile();

  const [agg] = await db
    .select({
      totalRuns: count(runsTable.id),
      totalDistanceKm: sum(runsTable.distanceKm),
      totalDurationSeconds: sum(runsTable.durationSeconds),
    })
    .from(runsTable);

  res.json(GetProfileResponse.parse({
    ...profile,
    totalRuns: Number(agg.totalRuns) || 0,
    totalDistanceKm: Number(agg.totalDistanceKm) || 0,
    totalDurationSeconds: Number(agg.totalDurationSeconds) || 0,
  }));
});

router.patch("/profile", async (req, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const profile = await ensureProfile();

  const [updated] = await db
    .update(profileTable)
    .set(parsed.data)
    .where(eq(profileTable.id, profile.id))
    .returning();

  const [agg] = await db
    .select({
      totalRuns: count(runsTable.id),
      totalDistanceKm: sum(runsTable.distanceKm),
      totalDurationSeconds: sum(runsTable.durationSeconds),
    })
    .from(runsTable);

  res.json(UpdateProfileResponse.parse({
    ...updated,
    totalRuns: Number(agg.totalRuns) || 0,
    totalDistanceKm: Number(agg.totalDistanceKm) || 0,
    totalDurationSeconds: Number(agg.totalDurationSeconds) || 0,
  }));
});

export default router;
