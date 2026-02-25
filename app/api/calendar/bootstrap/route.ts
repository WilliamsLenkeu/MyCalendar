import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

/**
 * Endpoint bootstrap : retourne calendars, events, hasAi et reminders en une seule requête.
 * Réduit le nombre d'appels API au chargement du calendrier.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!start || !end) {
    return NextResponse.json(
      { error: "Paramètres start et end requis (ISO dates)" },
      { status: 400 },
    );
  }

  const startDate = new Date(start);
  const endDate = new Date(end);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return NextResponse.json({ error: "Dates invalides" }, { status: 400 });
  }

  const now = new Date();
  const reminderWindowMs = 45 * 60 * 1000;

  const [calendars, events, reminders] = await Promise.all([
    prisma.calendar.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "asc" },
    }),
    prisma.event.findMany({
      where: {
        calendar: { ownerId: user.id },
        startDateTime: { lte: endDate },
        endDateTime: { gte: startDate },
      },
      include: { calendar: true },
      orderBy: { startDateTime: "asc" },
    }),
    prisma.reminder.findMany({
      where: {
        event: {
          calendar: { ownerId: user.id },
          startDateTime: {
            gte: new Date(now.getTime() - 2 * 60 * 1000),
            lte: new Date(now.getTime() + reminderWindowMs),
          },
        },
      },
      include: { event: { include: { calendar: true } } },
    }),
  ]);

  const toNotify = reminders.filter((r) => {
    const triggerTime = new Date(
      new Date(r.event.startDateTime).getTime() - r.offsetMinutes * 60 * 1000,
    );
    const diffMs = now.getTime() - triggerTime.getTime();
    return diffMs >= 0 && diffMs < 90_000;
  });

  const reminderResults = toNotify.map((r) => ({
    reminderId: r.id,
    eventId: r.event.id,
    title: r.event.title,
    startDateTime: r.event.startDateTime,
    calendarName: r.event.calendar.name,
    calendarColor: r.event.calendar.color,
    offsetMinutes: r.offsetMinutes,
  }));

  return NextResponse.json({
    calendars,
    events,
    hasAi: !!(user.aiProvider && user.aiApiKeyEncrypted),
    reminders: reminderResults,
  });
}
