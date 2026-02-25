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
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  const where: Record<string, unknown> = calendarId
    ? { calendarId, calendar: { ownerId: user.id } }
    : { calendar: { ownerId: user.id } };

  if (start && end) {
    where.startDateTime = { lte: new Date(end) };
    where.endDateTime = { gte: new Date(start) };
  }

  const events = await prisma.event.findMany({
    where,
    include: { calendar: true },
    orderBy: { startDateTime: "asc" },
  });

  return NextResponse.json(events);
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
    location,
    startDateTime,
    endDateTime,
    calendarId,
    recurrenceType,
    recurrenceInterval,
    recurrenceCount,
    recurrenceUntil,
  } = body as {
    title?: string;
    description?: string;
    location?: string;
    startDateTime?: string;
    endDateTime?: string;
    calendarId?: string;
    recurrenceType?: "DAILY" | "WEEKLY" | "MONTHLY" | null;
    recurrenceInterval?: number | null;
    recurrenceCount?: number | null;
    recurrenceUntil?: string | null;
  };

  if (!title || !startDateTime || !endDateTime) {
    return NextResponse.json(
      { error: "Titre, début et fin sont requis" },
      { status: 400 }
    );
  }

  const startDate = new Date(startDateTime);
  const endDate = new Date(endDateTime);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return NextResponse.json({ error: "Dates invalides" }, { status: 400 });
  }

  const now = new Date();
  if (startDate.getTime() < now.getTime()) {
    return NextResponse.json(
      { error: "La date et l'heure de début ne peuvent pas être dans le passé" },
      { status: 400 },
    );
  }

  if (endDate.getTime() <= startDate.getTime()) {
    return NextResponse.json(
      { error: "L'heure de fin doit être après l'heure de début" },
      { status: 400 },
    );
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

  const event = await prisma.event.create({
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      location: location?.trim() || null,
      startDateTime: startDate,
      endDateTime: endDate,
      timezone: user.timezone,
      calendarId: targetCalendarId,
      recurrenceType: recurrenceType || null,
      recurrenceInterval: recurrenceInterval ?? null,
      recurrenceCount: recurrenceCount ?? null,
      recurrenceUntil: recurrenceUntil ? new Date(recurrenceUntil) : null,
      reminders: {
        create: [
          { offsetMinutes: 30, channel: "NOTIFICATION" },
          { offsetMinutes: 0, channel: "NOTIFICATION" },
        ],
      },
    },
    include: { calendar: true, reminders: true },
  });

  return NextResponse.json(event, { status: 201 });
}
