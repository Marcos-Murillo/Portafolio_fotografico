"use client";

import { memo, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import BlurText from "@/components/react-bits/BlurText";
import Magnet from "@/components/react-bits/Magnet";
import ScrollReveal from "@/components/react-bits/ScrollReveal";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { Gallery } from "@/components/museum/Galleries";
import { registerMotions } from "@/components/museum/motions";
import {
  EMAIL,
  HERO,
  INSTAGRAM,
  about,
  buildGuide,
  quote,
  type Room,
} from "@/lib/exhibition";

gsap.registerPlugin(ScrollTrigger);

type Selection = { roomId: string; index: number };

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function Exhibition({ rooms }: { rooms: Room[] }) {
  const progressRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const refreshRef = useRef<() => void>(() => {});
  const [active, setActive] = useState("vestibulo");
  const [selection, setSelection] = useState<Selection | null>(null);
  const guide = buildGuide(rooms);

  const selectedRoom = rooms.find((room) => room.id === selection?.roomId);
  const selectedWork =
    selection && selectedRoom ? selectedRoom.works[selection.index] : undefined;

  const openPhoto = useCallback((roomId: string, index: number) => {
    setSelection({ roomId, index });
  }, []);

  const measure = useCallback(() => {
    refreshRef.current();
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progress = progressRef.current;
    let lenis: Lenis | null = null;
    let ticker: ((time: number) => void) | null = null;
    let refreshTimer = 0;

    const paintProgress = (value: number) => {
      if (progress) progress.style.transform = `scaleX(${Math.min(1, Math.max(0, value))})`;
    };

    const roomTop = (id: string) => {
      const target = document.getElementById(id);
      if (!target) return null;
      const box = target.closest("[data-stick]") ?? target;
      return box.getBoundingClientRect().top + window.scrollY - 56;
    };

    let refresh = () => {
      ScrollTrigger.refresh();
    };

    const goTo = (id: string, immediate: boolean) => {
      refresh();
      const top = roomTop(id);
      if (top == null) return;
      const settleTarget = (attempt = 0) => {
        refresh();
        const next = roomTop(id);
        if (next != null && Math.abs(next - window.scrollY) >= 8) {
          if (lenis) lenis.scrollTo(next, { immediate: true });
          else window.scrollTo(0, next);
        }
        markRoom();
        if (attempt < 5) window.setTimeout(() => settleTarget(attempt + 1), 160);
      };
      if (lenis) {
        lenis.scrollTo(top, {
          immediate,
          duration: immediate ? 0 : 1.35,
          onComplete: () => settleTarget(),
        });
      } else {
        window.scrollTo({ top, behavior: immediate ? "auto" : "smooth" });
        window.setTimeout(() => settleTarget(), immediate ? 40 : 1400);
      }
    };

    const markRoom = () => {
      const mid = window.innerHeight * 0.42;
      let best = "";
      let bestArea = 0;
      document.querySelectorAll<HTMLElement>("[data-room]").forEach((section) => {
        const rect = section.getBoundingClientRect();
        const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 56);
        if (visible <= bestArea) return;
        if (rect.top > mid && rect.top > 56) return;
        bestArea = visible;
        best = section.dataset.room || best;
      });
      if (best) setActive(best);
    };

    const onNativeScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      paintProgress(max > 0 ? window.scrollY / max : 0);
      markRoom();
    };

    const onAnchorClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest("a[href^='#']");
      const href = link?.getAttribute("href");
      if (!href || href.length < 2) return;
      const id = href.slice(1);
      if (!document.getElementById(id)) return;
      event.preventDefault();
      history.pushState(null, "", href);
      goTo(id, false);
    };

    if (!reduce) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        autoRaf: false,
        anchors: false,
      });
      lenis.on("scroll", (instance) => {
        ScrollTrigger.update();
        paintProgress(instance.progress);
        markRoom();
      });
      const tick = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      lenisRef.current = lenis;
      ticker = tick;
    } else {
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      onNativeScroll();
    }

    const mm = gsap.matchMedia();
    refresh = () => {
      try {
        ScrollTrigger.refresh();
      } catch {
        mm.revert();
        registerMotions(mm, reduce);
        try {
          ScrollTrigger.refresh();
        } catch {
          mm.revert();
          registerMotions(mm, reduce);
        }
      }
    };

    refreshRef.current = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(refresh, 140);
    };

    registerMotions(mm, reduce);

    document.addEventListener("click", onAnchorClick);
    markRoom();

    const settle = () => {
      refresh();
      const id = location.hash.slice(1);
      if (id) goTo(id, true);
      markRoom();
    };
    window.addEventListener("load", settle);
    const firstRefresh = window.setTimeout(settle, 500);
    const lateSettle = window.setTimeout(settle, 1600);

    return () => {
      window.clearTimeout(refreshTimer);
      window.clearTimeout(firstRefresh);
      window.clearTimeout(lateSettle);
      window.removeEventListener("load", settle);
      window.removeEventListener("scroll", onNativeScroll);
      document.removeEventListener("click", onAnchorClick);
      mm.revert();
      if (ticker) gsap.ticker.remove(ticker);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!selection) {
      lenisRef.current?.start();
      return;
    }
    lenisRef.current?.stop();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelection(null);
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection]);

  function step(direction: number) {
    setSelection((current) => {
      if (!current) return current;
      const room = rooms.find((item) => item.id === current.roomId);
      if (!room || room.works.length === 0) return current;
      const next = (current.index + direction + room.works.length) % room.works.length;
      return { roomId: current.roomId, index: next };
    });
  }

  return (
    <div className="relative z-[1]">
      <div
        ref={progressRef}
        className="fixed top-0 left-0 z-[60] h-[2px] w-full origin-left scale-x-0 bg-white"
        aria-hidden="true"
      />

      <header className="fixed top-0 right-0 left-0 z-50 flex h-14 items-center bg-[#191919] px-4 text-sm text-white md:px-6">
        <nav className="flex flex-1 items-center gap-4 md:gap-6" aria-label="Primary">
          <a href="#nota" className="hover:text-white/70">
            About me
          </a>
          <a href="#eventos" className="hover:text-white/70">
            Work
          </a>
          <a href="#salida" className="hidden hover:text-white/70 sm:inline">
            Contact
          </a>
        </nav>
        <a href="#vestibulo" className="font-semibold tracking-tight">
          Juan Jose Quintero
        </a>
        <div className="flex flex-1 items-center justify-end gap-4">
          <a
            href={INSTAGRAM}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="hover:text-white/70"
          >
            <InstagramIcon />
          </a>
          <a href={`mailto:${EMAIL}`} aria-label="Email" className="hover:text-white/70">
            <MailIcon />
          </a>
        </div>
      </header>

      <nav
        aria-label="Exhibition map"
        className="fixed top-1/2 left-4 z-40 hidden w-24 -translate-y-1/2 flex-col gap-2.5 rounded-2xl bg-[#191919]/90 px-3 py-4 backdrop-blur md:flex"
      >
        {guide.map((item) => {
          const current = active === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={current ? "true" : undefined}
              className={`text-[10px] tracking-[0.24em] uppercase transition-colors ${
                current ? "text-white" : "text-[#a9a9a9] hover:text-white"
              }`}
            >
              {current ? "— " : ""}
              {item.label}
            </a>
          );
        })}
      </nav>

      <Hall rooms={rooms} onOpen={openPhoto} onMeasured={measure} />

      <nav
        aria-label="Rooms"
        className="fixed right-0 bottom-0 left-0 z-40 flex gap-4 overflow-x-auto bg-[#191919]/95 px-4 py-3 md:hidden"
      >
        {guide.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`shrink-0 text-[10px] tracking-[0.2em] uppercase ${
              active === item.id ? "text-white" : "text-[#a9a9a9]"
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="fixed right-4 bottom-6 z-40 hidden md:block">
        <Magnet magnetStrength={5} padding={30}>
          <a
            href="#vestibulo"
            aria-label="Back to top"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-lg text-white backdrop-blur"
          >
            ↑
          </a>
        </Magnet>
      </div>

      {selectedWork && selectedRoom && selection ? (
        <div
          className="plaque-in fixed inset-0 z-[80] flex items-center justify-center bg-[#140303]/94 p-4 md:p-12"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedRoom.title} photograph ${pad(selection.index + 1)}`}
          onClick={() => setSelection(null)}
        >
          <button
            type="button"
            className="absolute top-5 right-5 text-[11px] tracking-[0.24em] text-white uppercase"
            onClick={() => setSelection(null)}
          >
            Close
          </button>
          <button
            type="button"
            aria-label="Previous photograph"
            className="absolute top-1/2 left-2 hidden -translate-y-1/2 px-2 text-3xl text-white md:block"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
          >
            ‹
          </button>
          <figure
            className="flex max-h-full max-w-6xl flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={selectedWork.full}
              alt={`${selectedRoom.title} ${selectedRoom.year}, photograph ${pad(selection.index + 1)}`}
              className="max-h-[74vh] w-auto max-w-full bg-[#f3efe6] object-contain p-2 md:p-3"
            />
            <figcaption className="mt-4 flex items-center justify-center gap-6 text-[11px] tracking-[0.24em] text-[#cfc6bc] uppercase">
              <button
                type="button"
                aria-label="Previous photograph"
                className="px-3 py-2 text-2xl text-white md:hidden"
                onClick={() => step(-1)}
              >
                ‹
              </button>
              <span>
                {pad(selection.index + 1)} / {pad(selectedRoom.works.length)} · {selectedRoom.title} ·{" "}
                {selectedRoom.year}
              </span>
              <button
                type="button"
                aria-label="Next photograph"
                className="px-3 py-2 text-2xl text-white md:hidden"
                onClick={() => step(1)}
              >
                ›
              </button>
            </figcaption>
          </figure>
          <button
            type="button"
            aria-label="Next photograph"
            className="absolute top-1/2 right-2 hidden -translate-y-1/2 px-2 text-3xl text-white md:block"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
          >
            ›
          </button>
        </div>
      ) : null}
    </div>
  );
}

const Hall = memo(function Hall({
  rooms,
  onOpen,
  onMeasured,
}: {
  rooms: Room[];
  onOpen: (roomId: string, index: number) => void;
  onMeasured: () => void;
}) {
  return (
    <main className="pt-14">
      <section
        id="vestibulo"
        data-room="vestibulo"
        className="relative h-[calc(100svh-3.5rem)] min-h-[560px]"
      >
        <img
          src={HERO}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          <p className="mb-6 text-[11px] tracking-[0.38em] text-white/80 uppercase">
            Vestibule · permanent exhibition
          </p>
          <BlurText
            text="Hi, I'm Juan Jose Quintero!"
            className="max-w-4xl justify-center text-[clamp(2.5rem,6.4vw,4.6rem)] leading-[1.02] font-bold tracking-tight text-white"
            animateBy="words"
            effect="blur"
            direction="top"
            delay={90}
            trigger="load"
          />
          <Magnet magnetStrength={5} padding={48} wrapperClassName="mt-8">
            <a
              href="#nota"
              className="inline-flex rounded-full border border-white px-6 py-2.5 text-[11px] tracking-[0.24em] text-white uppercase"
            >
              About me
            </a>
          </Magnet>
          <div className="mt-6 flex items-center gap-4 text-white">
            <a href={INSTAGRAM} target="_blank" rel="noreferrer" aria-label="Instagram">
              <InstagramIcon />
            </a>
            <a href={`mailto:${EMAIL}`} aria-label="Email">
              <MailIcon />
            </a>
          </div>
        </div>
        <a
          href={`#${rooms[0]?.id ?? "nota"}`}
          className="absolute bottom-16 left-1/2 z-10 -translate-x-1/2 text-white md:bottom-6"
          aria-label="Enter the exhibition"
        >
          <span className="block text-[11px] tracking-[0.28em] uppercase">Enter</span>
          <span className="mt-2 block text-center text-xl" aria-hidden="true">
            ⌄
          </span>
        </a>
      </section>

      {rooms.map((room) => (
        <Gallery
          key={room.id}
          room={room}
          onOpen={(index) => onOpen(room.id, index)}
          onMeasured={onMeasured}
        />
      ))}

      <section id="nota" data-room="nota" className="px-5 py-28 md:py-36 md:pr-[10vw] md:pl-36">
        <p className="text-[11px] tracking-[0.38em] text-[#cfc6bc] uppercase">Artist note</p>
        <h2 className="mt-4 max-w-xl text-4xl leading-tight font-semibold tracking-tight md:text-6xl">
          Juan Quintero
        </h2>
        <SpotlightCard
          className="mt-10 max-w-4xl !rounded-sm"
          spotlightColor="#f4efe6"
          intensity={0.28}
          spotlightSize={360}
          grain={0.2}
        >
          <ScrollReveal
            mode="enter"
            effect="rise"
            baseRotation={0}
            baseOpacity={0.15}
            enableBlur
            containerClassName="!my-0"
            textClassName="!text-[clamp(1.7rem,3.4vw,2.8rem)] !leading-[1.25] !font-medium text-white"
          >
            {`“${quote}”`}
          </ScrollReveal>
        </SpotlightCard>
        <div className="mt-12 max-w-2xl space-y-6 text-[17px] leading-8 text-white/82">
          {about.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>
      </section>

      <ContactDesk />
    </main>
  );
});

function ContactDesk() {
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "");
    const email = String(data.get("email") || "");
    const message = String(data.get("message") || "");
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Portfolio — ${name}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <section id="salida" data-room="salida" className="px-5 pt-10 pb-36 md:pr-[10vw] md:pl-36">
      <p className="text-[11px] tracking-[0.38em] text-[#cfc6bc] uppercase">The exit</p>
      <h2 className="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">Contact</h2>
      <p className="mt-4 max-w-md text-lg text-white/75">
        Leave a note on the way out. The desk writes back.
      </p>
      <SpotlightCard
        className="mt-10 max-w-xl !rounded-sm"
        spotlightColor="#f4efe6"
        intensity={0.22}
        grain={0.18}
      >
        {sent ? (
          <p className="text-2xl font-medium">Thank you!</p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-6">
            <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Name
              <input
                required
                name="name"
                className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
              />
            </label>
            <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Email Address
              <input
                required
                type="email"
                name="email"
                className="border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
              />
            </label>
            <label className="flex flex-col gap-2 text-[11px] tracking-[0.22em] uppercase">
              Message
              <textarea
                required
                name="message"
                rows={4}
                className="resize-none border-b border-white/25 bg-transparent py-2 text-base tracking-normal text-white normal-case outline-none"
              />
            </label>
            <Magnet magnetStrength={5} padding={40}>
              <button
                type="submit"
                className="rounded-full border border-white px-6 py-2.5 text-[11px] tracking-[0.24em] uppercase"
              >
                Submit
              </button>
            </Magnet>
          </form>
        )}
      </SpotlightCard>
      <p className="mt-8 text-sm text-[#cfc6bc]">
        <a className="underline-offset-4 hover:underline" href={`mailto:${EMAIL}`}>
          {EMAIL}
        </a>
      </p>
      <p className="mt-4 text-[11px] tracking-[0.22em] text-white/45 uppercase">
        <a className="hover:text-white" href="/jj-admin">
          JJ Admin
        </a>
      </p>
    </section>
  );
}
