import type { EventData, CalendarData } from "./types";

const DB_NAME = "agenda_offline";
const DB_VERSION = 2;

interface PendingAction {
  id?: number;
  url: string;
  method: string;
  body?: Record<string, unknown>;
  createdAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains("events"))
        db.createObjectStore("events", { keyPath: "id" });
      if (!db.objectStoreNames.contains("calendars"))
        db.createObjectStore("calendars", { keyPath: "id" });
      if (!db.objectStoreNames.contains("pending_actions"))
        db.createObjectStore("pending_actions", { keyPath: "id", autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAll<T>(storeName: string): Promise<T[]> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

function putAll<T>(storeName: string, items: T[]): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const store = tx.objectStore(storeName);
        store.clear();
        for (const item of items) store.put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
}

function addOne<T>(storeName: string, item: T): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).add(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
}

export function saveEventsLocally(events: EventData[]): Promise<void> {
  return putAll("events", events);
}

export function getLocalEvents(): Promise<EventData[]> {
  return getAll<EventData>("events");
}

export function saveCalendarsLocally(calendars: CalendarData[]): Promise<void> {
  return putAll("calendars", calendars);
}

export function getLocalCalendars(): Promise<CalendarData[]> {
  return getAll<CalendarData>("calendars");
}

export function queueOfflineAction(action: Omit<PendingAction, "id" | "createdAt">): Promise<void> {
  return addOne("pending_actions", { ...action, createdAt: Date.now() });
}

export function getPendingActions(): Promise<PendingAction[]> {
  return getAll<PendingAction>("pending_actions");
}

export function clearPendingActions(): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("pending_actions", "readwrite");
        tx.objectStore("pending_actions").clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
}
