import { doc, writeBatch } from "firebase/firestore";
import { execute, field } from "firebase/firestore/pipelines";
import { defaultRooms, renumber, type Room } from "@/lib/exhibition";
import { getFirebaseDb } from "@/lib/firebase";
import { parseCatalog, type Catalog } from "@/lib/catalog-store";

type RoomDocument = Room & { order: number };

function roomDocument(room: Room, order: number): RoomDocument {
  const next: RoomDocument = {
    id: room.id,
    index: room.index,
    title: room.title,
    year: room.year,
    line: room.line,
    hint: room.hint,
    motion: room.motion,
    works: room.works,
    order,
  };
  if (room.video) next.video = room.video;
  return next;
}

export async function readFirestoreCatalog(): Promise<Catalog> {
  const db = getFirebaseDb();
  const snapshot = await execute(db.pipeline().collection("rooms").sort(field("order").ascending()));
  const rooms = snapshot.results
    .map((result) => result.data())
    .filter((room) => room != null);
  const parsed = parseCatalog({ rooms });
  if (parsed) return parsed;
  return { rooms: renumber(defaultRooms) };
}

export async function writeFirestoreCatalog(catalog: Catalog) {
  const db = getFirebaseDb();
  const current = await execute(db.pipeline().collection("rooms"));
  const nextIds = new Set(catalog.rooms.map((room) => room.id));
  const batch = writeBatch(db);

  catalog.rooms.forEach((room, order) => {
    batch.set(doc(db, "rooms", room.id), roomDocument(room, order));
  });

  for (const result of current.results) {
    const id = result.id;
    if (id && !nextIds.has(id)) batch.delete(doc(db, "rooms", id));
  }

  await batch.commit();
}
