import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  return NextResponse.json({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    timezone: user.timezone,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const { displayName, timezone } = body as {
    displayName?: string;
    timezone?: string;
  };

  const data: Record<string, string> = {};
  if (displayName !== undefined) data.displayName = displayName.trim();
  if (timezone) data.timezone = timezone;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: { id: true, email: true, displayName: true, timezone: true },
  });

  return NextResponse.json(updated);
}
