import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserAiConfig } from "@/lib/ai-user";
import { callAI, AiError } from "@/lib/ai-service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const config = getUserAiConfig(user);
  if (!config) {
    return NextResponse.json(
      { error: "IA non configurée. Ajoutez votre clé API dans les paramètres." },
      { status: 400 },
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const { title, duration, category, targetDate } = body as {
    title?: string;
    duration?: number;
    category?: string;
    targetDate?: string;
  };

  if (!title || !duration) {
    return NextResponse.json(
      { error: "Titre et durée requis" },
      { status: 400 },
    );
  }

  const target = targetDate ? new Date(targetDate) : new Date();
  const dayStart = new Date(target);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(target);
  dayEnd.setHours(23, 59, 59, 999);

  const [profile, existingEvents] = await Promise.all([
    prisma.habitProfile.findUnique({
      where: { userId: user.id },
      select: { data: true },
    }),
    prisma.event.findMany({
      where: {
        calendar: { ownerId: user.id },
        startDateTime: { lte: dayEnd },
        endDateTime: { gte: dayStart },
      },
      orderBy: { startDateTime: "asc" },
      select: { title: true, startDateTime: true, endDateTime: true },
    }),
  ]);

  const scheduleText = existingEvents.length > 0
    ? existingEvents.map((e) => `${e.startDateTime.toISOString().slice(11, 16)}-${e.endDateTime.toISOString().slice(11, 16)} ${e.title}`).join("\n")
    : "-";

  const profileJson = profile?.data ? JSON.stringify(profile.data) : "{}";
  const dateStr = target.toISOString().slice(0, 10);
  const isToday = dateStr === new Date().toISOString().slice(0, 10);
  const minSlot = isToday ? new Date().toISOString().slice(11, 16) : null;
  const noPastRule = minSlot ? ` Slots must start >= ${minSlot}.` : "";

  const prompt = `2-3 slots for "${title}" (${duration}min${category ? `, cat:${category}` : ""})
Date: ${dateStr}. Profile: ${profileJson}. Schedule:\n${scheduleText}
Rules: no overlap, use habits.${noPastRule}
Output: [{"slot":"HH:MM-HH:MM","reason":"M_prod|A_prod|free_slot|avoid_conflict|habit_match"}]
JSON only.`;

  try {
    const raw = await callAI(config.provider, config.apiKey, prompt);
    let suggestions = JSON.parse(raw);
    if (!Array.isArray(suggestions)) suggestions = [];
    if (minSlot) {
      suggestions = (suggestions as { slot?: string }[]).filter((s) => {
        const start = s.slot?.split("-")[0];
        return start && start >= minSlot;
      });
    }
    return NextResponse.json(suggestions);
  } catch (e) {
    if (e instanceof AiError) {
      return NextResponse.json({ error: e.message }, { status: e.status ?? 502 });
    }
    if (e instanceof SyntaxError) {
      return NextResponse.json({ error: "Réponse IA invalide (JSON malformé)" }, { status: 502 });
    }
    throw e;
  }
}
