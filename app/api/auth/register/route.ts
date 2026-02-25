import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';

  if (!email || !password) {
    return NextResponse.json({ error: 'Email et mot de passe requis' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'Un compte existe déjà avec cet email' }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: displayName || null,
      calendars: {
        create: {
          name: 'Calendrier par défaut',
          color: '#2563eb',
          isDefault: true,
        },
      },
    },
  });

  return NextResponse.json({ id: user.id, email: user.email });
}

