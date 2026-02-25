import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const { calendarId, email, role } = body as {
    calendarId?: string;
    email?: string;
    role?: "READ" | "WRITE";
  };

  if (!calendarId || !email) {
    return NextResponse.json(
      { error: "calendarId et email sont requis" },
      { status: 400 }
    );
  }

  const calendar = await prisma.calendar.findFirst({
    where: { id: calendarId, ownerId: user.id },
  });
  if (!calendar) {
    return NextResponse.json({ error: "Calendrier introuvable" }, { status: 404 });
  }

  const targetUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!targetUser) {
    return NextResponse.json(
      { error: "Utilisateur cible introuvable" },
      { status: 404 }
    );
  }

  const existing = await prisma.calendarShare.findFirst({
    where: {
      calendarId: calendar.id,
      sharedWithUserId: targetUser.id,
    },
  });

  let share;
  if (existing) {
    share = await prisma.calendarShare.update({
      where: { id: existing.id },
      data: { role: role ?? "READ" },
    });
  } else {
    share = await prisma.calendarShare.create({
      data: {
        calendarId: calendar.id,
        sharedWithUserId: targetUser.id,
        role: role ?? "READ",
      },
    });
  }

  return NextResponse.json(share, { status: 201 });
}
