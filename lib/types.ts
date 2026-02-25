export type CalendarView = "day" | "week" | "month";

export interface CalendarUser {
  id: string;
  email: string;
  displayName: string | null;
}

export interface CalendarData {
  id: string;
  name: string;
  color: string;
  isDefault: boolean;
}

export interface EventData {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startDateTime: string;
  endDateTime: string;
  calendarId: string;
  recurrenceType: "DAILY" | "WEEKLY" | "MONTHLY" | null;
  recurrenceInterval: number | null;
  recurrenceCount: number | null;
  recurrenceUntil: string | null;
  calendar: CalendarData;
}

export type CreateMode = "manual" | "ai";

export interface ModalState {
  open: boolean;
  defaultStart?: Date;
  defaultEnd?: Date;
  editEvent?: EventData;
  mode?: CreateMode;
}
