import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, promptSessions } from "@workspace/db";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  DeletePromptSessionParams,
  SavePromptSessionBody,
  OptimizePromptBody,
  ComparePromptsBody,
  TogglePromptFavoriteParams,
  TogglePromptFavoriteBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/prompts/history", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(promptSessions)
    .orderBy(promptSessions.createdAt);
  res.json(rows.reverse());
});

router.post("/prompts/history", async (req, res): Promise<void> => {
  const parsed = SavePromptSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [session] = await db
    .insert(promptSessions)
    .values(parsed.data)
    .returning();
  res.status(201).json(session);
});

router.delete("/prompts/history/:id", async (req, res): Promise<void> => {
  const params = DeletePromptSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(promptSessions)
    .where(eq(promptSessions.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  res.sendStatus(204);
});

router.patch("/prompts/history/:id/favorite", async (req, res): Promise<void> => {
  const params = TogglePromptFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = TogglePromptFavoriteBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [updated] = await db
    .update(promptSessions)
    .set({ isFavorite: body.data.isFavorite })
    .where(eq(promptSessions.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  res.json(updated);
});

router.post("/prompts/optimize", async (req, res): Promise<void> => {
  const parsed = OptimizePromptBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { prompt, systemPrompt } = parsed.data;

  const optimizeInstruction = `You are an elite prompt engineer. Analyze the prompt below and return a JSON object with exactly these keys:
- "improvedPrompt": the improved version of the prompt
- "reasoning": why the improved version is better (2-4 sentences)
- "weaknesses": the main weaknesses of the original prompt (2-4 sentences)
- "score": an optimization score from 1-10 for the ORIGINAL prompt

${systemPrompt ? `Current system prompt context: ${systemPrompt}\n` : ""}
Prompt to analyze: ${prompt}

Respond ONLY with valid JSON, no markdown.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: optimizeInstruction }] }],
    config: { maxOutputTokens: 8192, responseMimeType: "application/json" },
  });

  const raw = response.text ?? "{}";
  let parsed2: { improvedPrompt?: string; reasoning?: string; weaknesses?: string; score?: number } = {};
  try {
    parsed2 = JSON.parse(raw);
  } catch {
    parsed2 = { improvedPrompt: raw, reasoning: "", weaknesses: "", score: 5 };
  }

  res.json({
    improvedPrompt: parsed2.improvedPrompt ?? "",
    reasoning: parsed2.reasoning ?? "",
    weaknesses: parsed2.weaknesses ?? "",
    score: parsed2.score ?? 5,
  });
});

router.post("/prompts/compare", async (req, res): Promise<void> => {
  const parsed = ComparePromptsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { systemPromptA, systemPromptB, userPrompt, model } = parsed.data;
  const modelName = model ?? "gemini-2.5-flash";
  const userContent = [{ role: "user" as const, parts: [{ text: userPrompt }] }];

  const startA = Date.now();
  const responseA = await ai.models.generateContent({
    model: modelName,
    contents: userContent,
    config: {
      maxOutputTokens: 8192,
      ...(systemPromptA ? { systemInstruction: systemPromptA } : {}),
    },
  });
  const execA = Date.now() - startA;

  const startB = Date.now();
  const responseB = await ai.models.generateContent({
    model: modelName,
    contents: userContent,
    config: {
      maxOutputTokens: 8192,
      ...(systemPromptB ? { systemInstruction: systemPromptB } : {}),
    },
  });
  const execB = Date.now() - startB;

  res.json({
    responseA: responseA.text ?? "",
    responseB: responseB.text ?? "",
    executionTimeMsA: execA,
    executionTimeMsB: execB,
    tokenCountA: null,
    tokenCountB: null,
  });
});

export default router;
