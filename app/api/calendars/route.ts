import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const calendars = await prisma.calendar.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(calendars);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Nom de calendrier requis" }, { status: 400 });
  }

  const name = body.name.trim();
  const color =
    typeof body.color === "string" && body.color.trim()
      ? body.color.trim()
      : "#10b981";

  const calendar = await prisma.calendar.create({
    data: {
      name,
      color,
      ownerId: user.id,
    },
  });

  return NextResponse.json(calendar, { status: 201 });
}

