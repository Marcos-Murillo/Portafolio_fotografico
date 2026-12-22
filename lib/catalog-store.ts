import {
  defaultRooms,
  motions,
  renumber,
  type Motion,
  type Room,
  type Work,
} from "@/lib/exhibition";
import { readFirestoreCatalog, writeFirestoreCatalog } from "@/lib/firestore-catalog";

export type Catalog = { rooms: Room[] };

function isMotion(value: unknown): value is Motion {
  return typeof value === "string" && motions.includes(value as Motion);
}

function cleanWork(value: unknown): Work | null {
  if (!value || typeof value !== "object") return null;
  const work = value as Partial<Work>;
  if (typeof work.id !== "string" || typeof work.src !== "string" || typeof work.full !== "string") {
    return null;
  }
  if (!work.id.trim() || !work.src.trim() || !work.full.trim()) return null;
  return { id: work.id.trim(), src: work.src.trim(), full: work.full.trim() };
}

function cleanRoom(value: unknown): Room | null {
  if (!value || typeof value !== "object") return null;
  const room = value as Partial<Room>;
  if (typeof room.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(room.id)) return null;
  if (typeof room.title !== "string" || !room.title.trim()) return null;
  if (!isMotion(room.motion)) return null;
  const works = Array.isArray(room.works) ? room.works.map(cleanWork).filter((work) => work !== null) : [];
  const next: Room = {
    id: room.id,
    index: "00",
    title: room.title.trim(),
    year: typeof room.year === "string" ? room.year.trim() : "",
    line: typeof room.line === "string" ? room.line.trim() : "",
    hint: typeof room.hint === "string" ? room.hint.trim() : "",
    motion: room.motion,
    works,
  };
  if (typeof room.video === "string" && room.video.trim()) next.video = room.video.trim();
  return next;
}

export function parseCatalog(value: unknown): Catalog | null {
  if (!value || typeof value !== "object") return null;
  const rooms = (value as { rooms?: unknown }).rooms;
  if (!Array.isArray(rooms) || rooms.length === 0) return null;
  const cleaned = rooms.map(cleanRoom);
  if (cleaned.some((room) => room === null)) return null;
  const list = cleaned as Room[];
  const ids = new Set(list.map((room) => room.id));
  if (ids.size !== list.length) return null;
  return { rooms: renumber(list) };
}

export async function readCatalog(): Promise<Catalog> {
  try {
    return await readFirestoreCatalog();
  } catch {
    return { rooms: renumber(defaultRooms) };
  }
}

export async function writeCatalog(catalog: Catalog) {
  await writeFirestoreCatalog(catalog);
}
