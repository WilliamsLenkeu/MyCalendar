import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CalendarApp } from "@/components/calendar/CalendarApp";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <CalendarApp
      user={{ id: user.id, email: user.email, displayName: user.displayName }}
    />
  );
}
