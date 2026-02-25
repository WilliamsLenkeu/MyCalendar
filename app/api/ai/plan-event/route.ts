import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserAiConfig } from "@/lib/ai-user";
import { callAI, AiError } from "@/lib/ai-service";
import { addDays } from "@/lib/date-utils";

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

  const { description, targetDate } = body as {
    description?: string;
    targetDate?: string;
  };

  if (!description || description.trim().length < 3) {
    return NextResponse.json({ error: "Description trop courte" }, { status: 400 });
  }

  const desc = description.trim().toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let target: Date | null = null;

  if (/\bdemain\b/.test(desc)) {
    target = new Date(today);
    target.setDate(target.getDate() + 1);
  } else if (/\baprès-demain\b|\bapres-demain\b/.test(desc)) {
    target = new Date(today);
    target.setDate(target.getDate() + 2);
  } else if (/\baujourd'?hui\b/.test(desc)) {
    target = new Date(today);
  } else if (targetDate) {
    target = new Date(targetDate);
  }

  const dateISO = target ? target.toISOString().slice(0, 10) : "";
  const dayOfWeek = target ? ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][target.getDay()] : "";

  const rangeStart = new Date(today);
  rangeStart.setHours(0, 0, 0, 0);
  const rangeEnd = addDays(rangeStart, 7);
  rangeEnd.setMilliseconds(-1);

  const [profile, existingEvents] = await Promise.all([
    prisma.habitProfile.findUnique({
      where: { userId: user.id },
      select: { data: true },
    }),
    prisma.event.findMany({
      where: {
        calendar: { ownerId: user.id },
        startDateTime: { lte: rangeEnd },
        endDateTime: { gte: rangeStart },
      },
      orderBy: { startDateTime: "asc" },
      select: { title: true, startDateTime: true, endDateTime: true },
    }),
  ]);

  const eventsByDay = new Map<string, string[]>();
  for (const e of existingEvents) {
    const d = e.startDateTime.toISOString().slice(0, 10);
    const slot = `${e.startDateTime.toISOString().slice(11, 16)}-${e.endDateTime.toISOString().slice(11, 16)} ${e.title}`;
    if (!eventsByDay.has(d)) eventsByDay.set(d, []);
    eventsByDay.get(d)!.push(slot);
  }

  const dayLabels = ["aujourd'hui", "demain", "après-demain"];
  const scheduleLines: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(rangeStart, i);
    const dStr = d.toISOString().slice(0, 10);
    const label = i < 3 ? dayLabels[i] : `J+${i}`;
    const evts = eventsByDay.get(dStr) ?? [];
    const marker = dateISO && dStr === dateISO ? " ← CIBLE" : "";
    scheduleLines.push(`${dStr} = ${label}${marker}: ${evts.length > 0 ? evts.join(" | ") : "-"}`);
  }
  const scheduleText = scheduleLines.join("\n");

  const profileJson = profile?.data ? JSON.stringify(profile.data) : "{}";
  const nowISO = new Date().toISOString();
  const nowConstraint = ` startDateTime must be >= ${nowISO} (never in past).`;

  const dateInstruction = target
    ? `DATE CIBLE: ${dateISO} (${dayOfWeek}). startDateTime/endDateTime = ${dateISO}.`
    : `Aucune date précisée: CHOISIR le meilleur jour parmi les 7 ci-dessous selon le calendrier (éviter les jours surchargés) et les habitudes. Privilégier un créneau libre.`;

  const prompt = `Event JSON from: "${description.trim()}"

Jours (aujourd'hui→demain→après-demain→J+3...J+6):
${scheduleText}

${dateInstruction}
Profile: ${profileJson}

Output: {title,description,startDateTime,endDateTime,location}
Règles: pas de chevauchement, durée ~60min. "pause 12h-14h"→12:00-14:00.${nowConstraint}
JSON only.`;

  try {
    const raw = await callAI(config.provider, config.apiKey, prompt);
    const data = JSON.parse(raw);
    const now = new Date();

    if (data.startDateTime) {
      const start = new Date(data.startDateTime);
      const startDateStr = start.toISOString().slice(0, 10);

      if (target && startDateStr !== target.toISOString().slice(0, 10)) {
        start.setFullYear(target.getFullYear(), target.getMonth(), target.getDate());
        data.startDateTime = start.toISOString();
        if (data.endDateTime) {
          const end = new Date(data.endDateTime);
          end.setFullYear(target.getFullYear(), target.getMonth(), target.getDate());
          data.endDateTime = end.toISOString();
        }
      }
      if (start.getTime() < now.getTime()) {
        data.startDateTime = now.toISOString();
        const end = data.endDateTime ? new Date(data.endDateTime) : new Date(now.getTime() + 3600000);
        if (end.getTime() <= now.getTime()) data.endDateTime = new Date(now.getTime() + 3600000).toISOString();
        else data.endDateTime = end.toISOString();
      }
    }
    return NextResponse.json(data);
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
