import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import type { AiProvider } from "@prisma/client";

const VALID_PROVIDERS: AiProvider[] = ["GEMINI", "MISTRAL"];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  return NextResponse.json({
    provider: user.aiProvider ?? null,
    hasApiKey: !!user.aiApiKeyEncrypted,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const { provider, apiKey } = body as { provider?: string; apiKey?: string };

  if (!provider || !VALID_PROVIDERS.includes(provider as AiProvider)) {
    return NextResponse.json(
      { error: "Provider invalide (GEMINI ou MISTRAL)" },
      { status: 400 },
    );
  }

  if (!apiKey || apiKey.trim().length < 10) {
    return NextResponse.json(
      { error: "Clé API invalide" },
      { status: 400 },
    );
  }

  const encryptedKey = encrypt(apiKey.trim());

  await prisma.user.update({
    where: { id: user.id },
    data: {
      aiProvider: provider as AiProvider,
      aiApiKeyEncrypted: encryptedKey,
    },
  });

  return NextResponse.json({
    provider,
    hasApiKey: true,
  });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  await prisma.user.update({
    where: { id: user.id },
    data: {
      aiProvider: null,
      aiApiKeyEncrypted: null,
    },
  });

  return NextResponse.json({ provider: null, hasApiKey: false });
}
