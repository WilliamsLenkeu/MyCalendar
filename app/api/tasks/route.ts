import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const calendarId = searchParams.get("calendarId") ?? undefined;

  const where = calendarId
    ? { calendarId, calendar: { ownerId: user.id } }
    : { calendar: { ownerId: user.id } };

  const tasks = await prisma.task.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json(tasks);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const {
    title,
    description,
    dueDate,
    calendarId,
    priority,
  } = body as {
    title?: string;
    description?: string;
    dueDate?: string;
    calendarId?: string;
    priority?: "LOW" | "NORMAL" | "HIGH";
  };

  if (!title) {
    return NextResponse.json({ error: "Titre requis" }, { status: 400 });
  }

  let targetCalendarId = calendarId;
  if (!targetCalendarId) {
    const defaultCalendar = await prisma.calendar.findFirst({
      where: { ownerId: user.id, isDefault: true },
    });
    if (!defaultCalendar) {
      return NextResponse.json(
        { error: "Aucun calendrier par défaut trouvé" },
        { status: 400 }
      );
    }
    targetCalendarId = defaultCalendar.id;
  }

  const task = await prisma.task.create({
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      calendarId: targetCalendarId,
      priority: priority ?? "NORMAL",
    },
  });

  return NextResponse.json(task, { status: 201 });
}

