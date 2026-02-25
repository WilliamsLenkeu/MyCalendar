import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
  twoWeeksAgo.setHours(0, 0, 0, 0);

  const [analyses, profile] = await Promise.all([
    prisma.dailyAnalysis.findMany({
      where: { userId: user.id, date: { gte: twoWeeksAgo } },
      orderBy: { date: "desc" },
      select: { date: true, data: true },
    }),
    prisma.habitProfile.findUnique({
      where: { userId: user.id },
      select: { version: true, periode: true, data: true, updatedAt: true },
    }),
  ]);

  return NextResponse.json({ analyses, profile });
}
