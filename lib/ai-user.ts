import type { User, AiProvider } from "@prisma/client";
import { decrypt } from "./crypto";

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
}

export function getUserAiConfig(user: User): AiConfig | null {
  if (!user.aiProvider || !user.aiApiKeyEncrypted) return null;

  try {
    const apiKey = decrypt(user.aiApiKeyEncrypted);
    return { provider: user.aiProvider, apiKey };
  } catch {
    return null;
  }
}
