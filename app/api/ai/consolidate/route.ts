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
  const { days = 7 } = body as { days?: number };

  const analyses = await prisma.dailyAnalysis.findMany({
    where: { userId: user.id },
    orderBy: { date: "desc" },
    take: days,
    select: { data: true, date: true },
  });

  if (analyses.length < 2) {
    return NextResponse.json(
      { error: `Pas assez de données (${analyses.length} jour(s)). Minimum 2 jours requis.` },
      { status: 400 },
    );
  }

  const existingProfile = await prisma.habitProfile.findUnique({
    where: { userId: user.id },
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

  try {
    const raw = await callAI(config.provider, config.apiKey, prompt);
    const data = JSON.parse(raw);

    await prisma.habitProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        version: versionDate,
        periode,
        data,
      },
      update: {
        version: versionDate,
        periode,
        data,
      },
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
