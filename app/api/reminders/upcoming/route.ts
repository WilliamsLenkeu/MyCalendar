import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const now = new Date();
  const windowMs = 45 * 60 * 1000;

  const reminders = await prisma.reminder.findMany({
    where: {
      event: {
        calendar: { ownerId: user.id },
        startDateTime: {
          gte: new Date(now.getTime() - 2 * 60 * 1000),
          lte: new Date(now.getTime() + windowMs),
        },
      },
    },
    include: {
      event: { include: { calendar: true } },
    },
  });

  const toNotify = reminders.filter((r) => {
    const triggerTime = new Date(
      new Date(r.event.startDateTime).getTime() - r.offsetMinutes * 60 * 1000
    );
    const diffMs = now.getTime() - triggerTime.getTime();
    return diffMs >= 0 && diffMs < 90_000;
  });

  const results = toNotify.map((r) => ({
    reminderId: r.id,
    eventId: r.event.id,
    title: r.event.title,
    startDateTime: r.event.startDateTime,
    calendarName: r.event.calendar.name,
    calendarColor: r.event.calendar.color,
    offsetMinutes: r.offsetMinutes,
  }));

  return NextResponse.json(results);
}
