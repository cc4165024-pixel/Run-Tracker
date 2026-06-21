import { Router, type IRouter } from "express";
import { eq, desc, ilike, or } from "drizzle-orm";
import { db, runsTable } from "@workspace/db";
import {
  ListRunsQueryParams,
  ListRunsResponse,
  CreateRunBody,
  GetRunParams,
  GetRunResponse,
  UpdateRunParams,
  UpdateRunBody,
  UpdateRunResponse,
  DeleteRunParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/runs", async (req, res): Promise<void> => {
  const parsed = ListRunsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, type, limit = 100, offset = 0 } = parsed.data;

  let query = db.select().from(runsTable).$dynamic();

  if (search) {
    query = query.where(
      or(
        ilike(runsTable.name, `%${search}%`),
        ilike(runsTable.type, `%${search}%`)
      )
    );
  } else if (type) {
    query = query.where(ilike(runsTable.type, `%${type}%`));
  }

  const runs = await query
    .orderBy(desc(runsTable.date))
    .limit(limit)
    .offset(offset);

  res.json(ListRunsResponse.parse(runs));
});

router.post("/runs", async (req, res): Promise<void> => {
  const parsed = CreateRunBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const avgPace = data.avgPaceSecPerKm ??
    (data.distanceKm > 0 ? Math.round(data.durationSeconds / data.distanceKm) : null);

  const [run] = await db.insert(runsTable).values({
    ...data,
    date: new Date(data.date),
    avgPaceSecPerKm: avgPace,
    calories: data.calories ?? Math.round(data.distanceKm * 60),
  }).returning();

  res.status(201).json(GetRunResponse.parse(run));
});

router.get("/runs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetRunParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [run] = await db.select().from(runsTable).where(eq(runsTable.id, params.data.id));
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }

  res.json(GetRunResponse.parse(run));
});

router.patch("/runs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateRunParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRunBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (updateData.date) {
    updateData.date = new Date(updateData.date as string);
  }

  const [run] = await db
    .update(runsTable)
    .set(updateData)
    .where(eq(runsTable.id, params.data.id))
    .returning();

  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }

  res.json(UpdateRunResponse.parse(run));
});

router.delete("/runs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteRunParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [run] = await db
    .delete(runsTable)
    .where(eq(runsTable.id, params.data.id))
    .returning();

  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
