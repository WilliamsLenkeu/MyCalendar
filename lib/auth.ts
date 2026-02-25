import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { User } from '@prisma/client';
import { prisma } from './prisma';

const AUTH_COOKIE = 'auth_token';

function getJwtSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET manquant dans les variables d’environnement');
  }
  return secret;
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, getJwtSecret()) as { userId: string };
    if (!payload?.userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });
    return user;
  } catch {
    return null;
  }
}

export function createAuthToken(user: User): string {
  const secret = getJwtSecret();
  return jwt.sign({ userId: user.id }, secret, {
    expiresIn: '7d',
  });
}

export { AUTH_COOKIE };

