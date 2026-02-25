import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, AUTH_COOKIE } from "@/lib/auth";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  await prisma.reminder.deleteMany({ where: { event: { calendar: { ownerId: user.id } } } });
  await prisma.event.deleteMany({ where: { calendar: { ownerId: user.id } } });
  await prisma.task.deleteMany({ where: { calendar: { ownerId: user.id } } });
  await prisma.calendarShare.deleteMany({ where: { calendarId: { in: (await prisma.calendar.findMany({ where: { ownerId: user.id }, select: { id: true } })).map((c) => c.id) } } });
  await prisma.calendarShare.deleteMany({ where: { sharedWithUserId: user.id } });
  await prisma.calendar.deleteMany({ where: { ownerId: user.id } });
  await prisma.user.delete({ where: { id: user.id } });

  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, "", { maxAge: 0, path: "/" });

  return NextResponse.json({ success: true });
}
