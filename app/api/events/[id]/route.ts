import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

async function getOwnedEvent(eventId: string, userId: string) {
  return prisma.event.findFirst({
    where: { id: eventId, calendar: { ownerId: userId } },
    include: { calendar: true, reminders: true },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { id } = await params;
  const event = await getOwnedEvent(id, user.id);
  if (!event) return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });

  return NextResponse.json(event);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { id } = await params;
  const existing = await getOwnedEvent(id, user.id);
  if (!existing) return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const {
    title, description, location,
    startDateTime, endDateTime,
    calendarId, recurrenceType,
  } = body as {
    title?: string;
    description?: string;
    location?: string;
    startDateTime?: string;
    endDateTime?: string;
    calendarId?: string;
    recurrenceType?: "DAILY" | "WEEKLY" | "MONTHLY" | null;
  };

  if (!title?.trim()) {
    return NextResponse.json({ error: "Le titre est requis" }, { status: 400 });
  }

  const data: Record<string, unknown> = {
    title: title.trim(),
    description: description?.trim() || null,
    location: location?.trim() || null,
    recurrenceType: recurrenceType || null,
  };

  if (startDateTime) {
    const d = new Date(startDateTime);
    if (!isNaN(d.getTime())) {
      const isUnchanged = Math.abs(d.getTime() - existing.startDateTime.getTime()) < 60_000;
      if (d.getTime() < Date.now() && !isUnchanged) {
        return NextResponse.json(
          { error: "La date et l'heure de début ne peuvent pas être dans le passé" },
          { status: 400 },
        );
      }
      data.startDateTime = d;
    }
  }
  if (endDateTime) {
    const d = new Date(endDateTime);
    if (!isNaN(d.getTime())) data.endDateTime = d;
  }
  const finalStart = (data.startDateTime as Date) ?? existing.startDateTime;
  const finalEnd = (data.endDateTime as Date) ?? existing.endDateTime;
  if (finalEnd.getTime() <= finalStart.getTime()) {
    return NextResponse.json(
      { error: "L'heure de fin doit être après l'heure de début" },
      { status: 400 },
    );
  }
  if (calendarId) {
    const cal = await prisma.calendar.findFirst({
      where: { id: calendarId, ownerId: user.id },
    });
    if (cal) data.calendarId = calendarId;
  }

  const updated = await prisma.event.update({
    where: { id },
    data,
    include: { calendar: true, reminders: true },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { id } = await params;
  const existing = await getOwnedEvent(id, user.id);
  if (!existing) return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });

  await prisma.reminder.deleteMany({ where: { eventId: id } });
  await prisma.event.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
