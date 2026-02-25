import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SettingsClient } from "@/components/settings/SettingsClient";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <SettingsClient
      user={{
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        timezone: user.timezone,
      }}
      aiConfig={{
        provider: user.aiProvider ?? null,
        hasApiKey: !!user.aiApiKeyEncrypted,
      }}
    />
  );
}
