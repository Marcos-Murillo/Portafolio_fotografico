"use client";

import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import BlurText from "@/components/react-bits/BlurText";
import Magnet from "@/components/react-bits/Magnet";
import ScrollReveal from "@/components/react-bits/ScrollReveal";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { motions, renumber, type Motion, type Room, type Work } from "@/lib/exhibition";
import { getFirebaseAuth } from "@/lib/firebase";
import { readFirestoreCatalog, writeFirestoreCatalog } from "@/lib/firestore-catalog";

const motionLabel: Record<Motion, string> = {
  lateral: "Walk the wall",
  dolly: "Step closer",
  slide: "Frames arrive",
  focus: "Come into focus",
  rush: "Faster wall",
  stack: "Lift each print",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function emptyRoom(title: string, existing: Room[]): Room {
  const base = slugify(title) || "sala";
  let id = base;
  let n = 2;
  while (existing.some((room) => room.id === id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return {
    id,
    index: String(existing.length + 1).padStart(2, "0"),
    title: title.trim(),
    year: String(new Date().getFullYear()),
    line: "",
    hint: "Scroll through the room",
    motion: "slide",
    works: [],
  };
}

export default function JjAdmin() {
  const [authed, setAuthed] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeId, setActiveId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [dragging, setDragging] = useState(false);

  const active = rooms.find((room) => room.id === activeId) ?? rooms[0];
  const photoCount = useMemo(
    () => rooms.reduce((sum, room) => sum + room.works.length, 0),
    [rooms],
  );

  function updateRoom(patch: Partial<Room>) {
    if (!active) return;
    setRooms((current) =>
      current.map((room) => (room.id === active.id ? { ...room, ...patch } : room)),
    );
    setDirty(true);
  }

  async function openDesk() {
    const catalog = await readFirestoreCatalog();
    setRooms(catalog.rooms);
    setActiveId(catalog.rooms[0]?.id ?? "");
    setAuthed(true);
  }

  useEffect(() => {
    const auth = getFirebaseAuth();
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        setAuthed(false);
        setRooms([]);
        return;
      }
      void openDesk().catch(() => {
        setStatus("The catalog could not be opened.");
      });
    });
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
      await openDesk();
      setPassword("");
    } catch {
      setStatus("That email or password does not open the desk.");
    }
    setBusy(false);
  }

  async function logout() {
    await signOut(getFirebaseAuth());
    setAuthed(false);
    setRooms([]);
    setDirty(false);
  }

  async function authHeader() {
    const user = getFirebaseAuth().currentUser;
    if (!user) throw new Error("The desk is locked.");
    return { Authorization: `Bearer ${await user.getIdToken()}` };
  }

  async function save() {
    setBusy(true);
    setStatus("");
    try {
      const next = renumber(rooms);
      await writeFirestoreCatalog({ rooms: next });
      const response = await fetch("/api/jj-admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await authHeader()) },
        body: JSON.stringify({ rooms: next }),
      });
      const data = (await response.json()) as { rooms?: Room[]; error?: string };
      if (!response.ok || !data.rooms) {
        setStatus(data.error || "The rooms were saved, but the exhibition did not refresh.");
        setBusy(false);
        return;
      }
      setRooms(data.rooms);
      setDirty(false);
      setStatus("Saved. The exhibition now shows these rooms.");
    } catch {
      setStatus("The rooms were not saved.");
    }
    setBusy(false);
  }

  function createRoom(event: FormEvent) {
    event.preventDefault();
    if (!newTitle.trim()) return;
    const room = emptyRoom(newTitle, rooms);
    setRooms((current) => renumber([...current, room]));
    setActiveId(room.id);
    setNewTitle("");
    setDirty(true);
    setStatus("New room added. Save to hang it in the exhibition.");
  }

  function removeRoom() {
    if (!active || rooms.length < 2) return;
    const next = renumber(rooms.filter((room) => room.id !== active.id));
    setRooms(next);
    setActiveId(next[0]?.id ?? "");
    setDirty(true);
  }

  async function hangFiles(files: FileList | File[]) {
    if (!active) return;
    const roomId = active.id;
    const list = Array.from(files);
    if (list.length === 0) return;
    setBusy(true);
    setStatus("");
    const hung: Work[] = [];
    try {
    for (const file of list) {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/jj-admin/upload", {
        method: "POST",
        headers: await authHeader(),
        body,
      });
      const data = (await response.json()) as Work & { error?: string };
      if (!response.ok) {
        setBusy(false);
        setStatus(data.error || "A photograph could not be hung.");
        return;
      }
      hung.push({ id: data.id, src: data.src, full: data.full });
    }
    setRooms((current) =>
      current.map((room) => (room.id === roomId ? { ...room, works: [...room.works, ...hung] } : room)),
    );
    setDirty(true);
    setBusy(false);
    setStatus(`${hung.length} photograph${hung.length === 1 ? "" : "s"} ready. Save to publish.`);
    } catch {
      setBusy(false);
      setStatus("A photograph could not be hung.");
    }
  }

  function addUrl(event: FormEvent) {
    event.preventDefault();
    if (!active || !photoUrl.trim()) return;
    const src = photoUrl.trim();
    updateRoom({
      works: [...active.works, { id: crypto.randomUUID(), src, full: src }],
    });
    setPhotoUrl("");
  }

  function moveWork(index: number, direction: number) {
    if (!active) return;
    const next = index + direction;
    if (next < 0 || next >= active.works.length) return;
    const works = [...active.works];
    const [item] = works.splice(index, 1);
    works.splice(next, 0, item);
    updateRoom({ works });
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) void hangFiles(event.dataTransfer.files);
  }

  if (!authed) {
    return (
      <main className="relative z-[1] flex min-h-svh items-center justify-center px-5 py-16">
        <SpotlightCard
          className="w-full max-w-md !rounded-sm"
          spotlightColor="#f4efe6"
          intensity={0.28}
          grain={0.2}
        >
          <p className="text-[11px] tracking-[0.38em] text-[#cfc6bc] uppercase">Private desk</p>
          <BlurText
            text="JJ Admin"
            className="mt-4 justify-start text-5xl leading-none font-bold tracking-tight text-white"
            animateBy="letters"
            effect="focus"
            delay={28}
            trigger="load"
          />
          <p className="mt-4 text-white/75">The exhibition rooms are edited from this desk.</p>
          <form onSubmit={login} className="mt-8 flex flex-col gap-5">
            <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                autoComplete="username"
                required
              />
            </label>
            <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                autoComplete="current-password"
                required
              />
            </label>
            <Magnet magnetStrength={5} padding={36}>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full border border-white px-6 py-2.5 text-[11px] tracking-[0.24em] uppercase"
              >
                {busy ? "Opening" : "Enter"}
              </button>
            </Magnet>
          </form>
          {status ? <p className="mt-4 text-sm text-white">{status}</p> : null}
        </SpotlightCard>
      </main>
    );
  }

  return (
    <div className="relative z-[1] min-h-svh">
      <header className="fixed top-0 right-0 left-0 z-50 flex h-14 items-center bg-[#191919] px-4 text-sm text-white md:px-6">
        <a href="/" className="hover:text-white/70">
          Exhibition
        </a>
        <p className="flex-1 text-center font-semibold tracking-tight">JJ Admin</p>
        <button type="button" onClick={() => void logout()} className="hover:text-white/70">
          Leave
        </button>
      </header>

      <main className="px-5 pt-24 pb-28 md:px-10 md:pl-36">
        <p className="text-[11px] tracking-[0.38em] text-[#cfc6bc] uppercase">Curator desk</p>
        <BlurText
          text="JJ Admin"
          className="mt-3 justify-start text-[clamp(3rem,8vw,5.5rem)] leading-[0.9] font-bold tracking-tight text-white"
          animateBy="letters"
          effect="focus"
          delay={24}
          trigger="load"
        />
        <div className="mt-6 max-w-2xl">
          <ScrollReveal
            mode="enter"
            effect="rise"
            baseRotation={0}
            baseOpacity={0.2}
            enableBlur
            containerClassName="!my-0"
            textClassName="!text-lg !leading-8 !font-normal text-white/80"
          >
            Edit a room, hang new photographs, or open another sala in the exhibition.
          </ScrollReveal>
        </div>
        <p className="mt-4 text-[11px] tracking-[0.22em] text-white/55 uppercase">
          {rooms.length} rooms · {photoCount} photographs
          {dirty ? " · unsaved changes" : ""}
        </p>

        <nav aria-label="Rooms" className="mt-8 flex gap-3 overflow-x-auto pb-2 md:fixed md:top-1/2 md:left-4 md:mt-0 md:w-28 md:-translate-y-1/2 md:flex-col md:overflow-visible md:rounded-2xl md:bg-[#191919]/90 md:px-3 md:py-4">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setActiveId(room.id)}
              className={`shrink-0 text-left text-[10px] tracking-[0.2em] uppercase ${
                active?.id === room.id ? "text-white" : "text-[#a9a9a9] hover:text-white"
              }`}
            >
              {active?.id === room.id ? "— " : ""}
              {room.title}
            </button>
          ))}
        </nav>

        {active ? (
          <SpotlightCard
            className="mt-8 !rounded-sm"
            spotlightColor="#f4efe6"
            intensity={0.22}
            grain={0.16}
          >
            <p className="text-[11px] tracking-[0.32em] text-[#cfc6bc] uppercase">
              Sala {active.index}
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
                Title
                <input
                  value={active.title}
                  onChange={(event) => updateRoom({ title: event.target.value })}
                  className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                />
              </label>
              <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
                Year
                <input
                  value={active.year}
                  onChange={(event) => updateRoom({ year: event.target.value })}
                  className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                />
              </label>
              <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase md:col-span-2">
                Wall text
                <input
                  value={active.line}
                  onChange={(event) => updateRoom({ line: event.target.value })}
                  className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                />
              </label>
              <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase md:col-span-2">
                Scroll hint
                <input
                  value={active.hint}
                  onChange={(event) => updateRoom({ hint: event.target.value })}
                  className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                />
              </label>
              <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
                How the room moves
                <select
                  value={active.motion}
                  onChange={(event) => updateRoom({ motion: event.target.value as Motion })}
                  className="border-b border-white/25 bg-[#350707] py-2 text-base tracking-normal text-white normal-case outline-none"
                >
                  {motions.map((motion) => (
                    <option key={motion} value={motion}>
                      {motionLabel[motion]}
                    </option>
                  ))}
                </select>
              </label>
              {active.motion === "dolly" ? (
                <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
                  Video embed
                  <input
                    value={active.video ?? ""}
                    onChange={(event) => updateRoom({ video: event.target.value })}
                    className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                  />
                </label>
              ) : null}
            </div>

            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`mt-8 flex cursor-pointer flex-col items-center justify-center border border-dashed px-4 py-10 text-center ${
                dragging ? "border-white bg-white/10" : "border-white/30"
              }`}
            >
              <span className="text-[11px] tracking-[0.24em] uppercase">Hang photographs</span>
              <span className="mt-2 text-sm text-white/70">Drop JPG, PNG, or WebP files here, or choose them.</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => {
                  if (event.target.files) void hangFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>

            <form onSubmit={addUrl} className="mt-5 flex flex-col gap-3 md:flex-row md:items-end">
              <label className="flex flex-1 flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
                Or paste a photograph URL
                <input
                  value={photoUrl}
                  onChange={(event) => setPhotoUrl(event.target.value)}
                  className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
                />
              </label>
              <Magnet magnetStrength={4} padding={24}>
                <button
                  type="submit"
                  className="rounded-full border border-white px-5 py-2 text-[11px] tracking-[0.22em] uppercase"
                >
                  Add URL
                </button>
              </Magnet>
            </form>

            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {active.works.map((work, index) => (
                <figure key={work.id} className="bg-[#1a0909] p-1.5">
                  <div className="bg-[#f3efe6] p-1.5">
                    <img src={work.src} alt="" className="aspect-[4/5] w-full object-cover" />
                  </div>
                  <figcaption className="mt-2 flex items-center justify-between gap-2 text-[10px] tracking-[0.18em] text-[#cfc6bc] uppercase">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => moveWork(index, -1)} aria-label="Move photograph earlier">
                        ←
                      </button>
                      <button type="button" onClick={() => moveWork(index, 1)} aria-label="Move photograph later">
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRoom({ works: active.works.filter((item) => item.id !== work.id) })
                        }
                      >
                        Remove
                      </button>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Magnet magnetStrength={5} padding={32}>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={busy}
                  className="rounded-full border border-white px-6 py-2.5 text-[11px] tracking-[0.24em] uppercase"
                >
                  {busy ? "Working" : "Save rooms"}
                </button>
              </Magnet>
              <button
                type="button"
                onClick={removeRoom}
                className="text-[11px] tracking-[0.22em] text-white/60 uppercase hover:text-white"
              >
                Remove this room
              </button>
            </div>
          </SpotlightCard>
        ) : null}

        <SpotlightCard
          className="mt-8 max-w-xl !rounded-sm"
          spotlightColor="#f4efe6"
          intensity={0.2}
          grain={0.14}
        >
          <p className="text-[11px] tracking-[0.32em] text-[#cfc6bc] uppercase">New sala</p>
          <form onSubmit={createRoom} className="mt-5 flex flex-col gap-4 md:flex-row md:items-end">
            <label className="flex flex-1 flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Room title
              <input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
              />
            </label>
            <Magnet magnetStrength={5} padding={28}>
              <button
                type="submit"
                className="rounded-full border border-white px-5 py-2 text-[11px] tracking-[0.22em] uppercase"
              >
                Create room
              </button>
            </Magnet>
          </form>
        </SpotlightCard>

        {status ? <p className="mt-6 text-sm text-white">{status}</p> : null}
      </main>
    </div>
  );
}
