import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserAiConfig, type AiConfig } from "@/lib/ai-user";
import { callAI } from "@/lib/ai-service";

async function consolidateProfile(userId: string, config: AiConfig): Promise<string> {
  const analyses = await prisma.dailyAnalysis.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 7,
    select: { data: true, date: true },
  });

  if (analyses.length < 2) return "skip_not_enough_data";

  const existingProfile = await prisma.habitProfile.findUnique({
    where: { userId },
    select: { data: true },
  });

  const dailyJson = JSON.stringify(analyses.map((a) => a.data));
  const dates = analyses.map((a) => a.date.toISOString().slice(0, 10));
  const periode = `${dates[dates.length - 1]}_${dates[0]}`;
  const versionDate = new Date().toISOString().slice(0, 10);

  const existingCtx = existingProfile?.data ? `\nRefine existing:\n${JSON.stringify(existingProfile.data)}` : "";

  const prompt = `Consolidate ${analyses.length} days into profile.${existingCtx}
Data:\n${dailyJson}
Output: {version:"${versionDate}",periode:"${periode}",moyennes:{nbr_taches_jour,duree_totale_jour,debut_typique,fin_typique},repartition_categories:{cat:{freq_jour,duree_moy}},plages_productives_typiques:[{debut,fin,score}],regles_inferees:[{cat,contrainte,heure}]}. Merge if existing. JSON only.`;

  const raw = await callAI(config.provider, config.apiKey, prompt);
  const data = JSON.parse(raw);

  await prisma.habitProfile.upsert({
    where: { userId },
    create: { userId, version: versionDate, periode, data },
    update: { version: versionDate, periode, data },
  });

  return "consolidated";
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;

  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const usersWithAi = await prisma.user.findMany({
    where: {
      aiProvider: { not: null },
      aiApiKeyEncrypted: { not: null },
    },
  });

  const today = new Date();
  const dayStart = new Date(today);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(today);
  dayEnd.setHours(23, 59, 59, 999);
  const dateISO = dayStart.toISOString().slice(0, 10);
  const normalizedDate = new Date(dateISO + "T00:00:00.000Z");

  const results: { userId: string; status: string; consolidation?: string }[] = [];

  for (const user of usersWithAi) {
    try {
      const config = getUserAiConfig(user);
      if (!config) {
        results.push({ userId: user.id, status: "skip_no_config" });
        continue;
      }

      const events = await prisma.event.findMany({
        where: {
          calendar: { ownerId: user.id },
          startDateTime: { lte: dayEnd },
          endDateTime: { gte: dayStart },
        },
        orderBy: { startDateTime: "asc" },
        select: { title: true, startDateTime: true, endDateTime: true },
      });

      if (events.length === 0) {
        results.push({ userId: user.id, status: "skip_no_events" });
        continue;
      }

      const agendaText = events.map((e) => `${e.startDateTime.toISOString().slice(11, 16)}-${e.endDateTime.toISOString().slice(11, 16)} ${e.title}`).join("\n");

      const prompt = `Analyze ${dateISO}:\n${agendaText}
JSON: {date:"${dateISO}",stats:{nbr_taches,duree_totale_min,debut_moyen,fin_moyen},categories:{R,D,A,P,O:{nb,duree_totale}},plages_productives:[{debut,fin,intensite}]. R=meetings,D=dev,A=admin,P=personal,O=other. intensite: haute|moyenne|basse. JSON only.`;

      const raw = await callAI(config.provider, config.apiKey, prompt);
      const data = JSON.parse(raw);

      await prisma.dailyAnalysis.upsert({
        where: { userId_date: { userId: user.id, date: normalizedDate } },
        create: { userId: user.id, date: normalizedDate, data },
        update: { data },
      });

      const consolidation = await consolidateProfile(user.id, config);
      results.push({ userId: user.id, status: "ok", consolidation });
    } catch (e) {
      results.push({
        userId: user.id,
        status: `error: ${e instanceof Error ? e.message : "unknown"}`,
      });
    }
  }

  return NextResponse.json({
    processed: results.length,
    results,
  });
}
