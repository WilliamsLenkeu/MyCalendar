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

  const body = await request.json().catch(() => ({}));
  const { date: dateStr } = body as { date?: string };

  const targetDate = dateStr ? new Date(dateStr) : new Date();
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);

  const events = await prisma.event.findMany({
    where: {
      calendar: { ownerId: user.id },
      startDateTime: { lte: dayEnd },
      endDateTime: { gte: dayStart },
    },
    orderBy: { startDateTime: "asc" },
    select: {
      title: true,
      startDateTime: true,
      endDateTime: true,
    },
  });

  if (events.length === 0) {
    return NextResponse.json(
      { error: "Aucun événement trouvé pour cette journée" },
      { status: 404 },
    );
  }

  const agendaText = events.map((e) => `${e.startDateTime.toISOString().slice(11, 16)}-${e.endDateTime.toISOString().slice(11, 16)} ${e.title}`).join("\n");
  const dateISO = dayStart.toISOString().slice(0, 10);

  const prompt = `Analyze ${dateISO}:\n${agendaText}
JSON: {date:"${dateISO}",stats:{nbr_taches,duree_totale_min,debut_moyen,fin_moyen},categories:{R,D,A,P,O:{nb,duree_totale}},plages_productives:[{debut,fin,intensite}]. R=meetings,D=dev,A=admin,P=personal,O=other. intensite: haute|moyenne|basse. JSON only.`;

  try {
    const raw = await callAI(config.provider, config.apiKey, prompt);
    const data = JSON.parse(raw);

    const normalizedDate = new Date(dateISO + "T00:00:00.000Z");

    await prisma.dailyAnalysis.upsert({
      where: { userId_date: { userId: user.id, date: normalizedDate } },
      create: { userId: user.id, date: normalizedDate, data },
      update: { data },
    });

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
