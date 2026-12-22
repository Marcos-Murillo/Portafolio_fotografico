import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const PIN = "top 56px";

function sections(name: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-motion="${name}"]`));
}

function horizontal(name: string, scrub: number, tilt: boolean) {
  sections(name).forEach((section) => {
    const track = section.querySelector<HTMLElement>("[data-track]");
    const counter = section.querySelector<HTMLElement>("[data-count]");
    const frames = Array.from(section.querySelectorAll<HTMLElement>("[data-frame]"));
    if (!track) return;
    const distance = () => {
      const styles = getComputedStyle(section);
      const pad = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
      return Math.max(0, track.scrollWidth - (section.clientWidth - pad));
    };
    const hold = () => {
      const wrap = section.parentElement;
      if (wrap) wrap.style.height = `${section.offsetHeight + distance()}px`;
    };
    hold();
    const tiltFrames = () => {
      if (!tilt) return;
      const bounds = section.getBoundingClientRect();
      const mid = bounds.left + bounds.width / 2;
      const max = window.innerWidth < 768 ? 7 : 9;
      frames.forEach((frame) => {
        const rect = frame.getBoundingClientRect();
        const delta = (rect.left + rect.width / 2 - mid) / Math.max(bounds.width, 1);
        gsap.set(frame, { rotate: gsap.utils.clamp(-max, max, delta * max * 1.6) });
      });
    };

    gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: section.parentElement ?? section,
        start: PIN,
        scrub,
        invalidateOnRefresh: true,
        end: () => `+=${distance()}`,
        onUpdate: (self) => {
          tiltFrames();
          if (!counter || frames.length < 1) return;
          const current = Math.min(frames.length, Math.max(1, Math.ceil(self.progress * frames.length)));
          counter.textContent = String(current).padStart(2, "0");
        },
        onRefresh: (self) => {
          hold();
          tiltFrames();
          if (!counter || frames.length < 1) return;
          const current = Math.min(frames.length, Math.max(1, Math.ceil(self.progress * frames.length)));
          counter.textContent = String(current).padStart(2, "0");
        },
      },
    });
  });
}

function dolly(mobile: boolean) {
  sections("dolly").forEach((section) => {
    const screen = section.querySelector<HTMLElement>("[data-dolly]");
    if (!screen) return;
    const extra = () => window.innerHeight * (mobile ? 0.7 : 1);
    const hold = () => {
      const wrap = section.parentElement;
      if (wrap) wrap.style.height = `${section.offsetHeight + extra()}px`;
    };
    hold();
    gsap.fromTo(
      screen,
      { scale: mobile ? 0.78 : 0.74, y: mobile ? 18 : 36 },
      {
        scale: 1,
        y: 0,
        ease: "none",
        scrollTrigger: {
          trigger: section.parentElement ?? section,
          start: PIN,
          end: () => `+=${extra()}`,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onRefresh: hold,
        },
      },
    );
  });
}

function slides(mobile: boolean) {
  sections("slide").forEach((section) => {
    section.querySelectorAll<HTMLElement>("[data-frame]").forEach((frame, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      gsap.fromTo(
        frame,
        { x: side * (mobile ? 56 : 90), y: mobile ? 18 : 0, rotate: mobile ? 0 : side * -2.5 },
        {
          x: 0,
          y: 0,
          rotate: 0,
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            start: "top 92%",
            end: "top 42%",
            scrub: true,
          },
        },
      );
    });
  });
}

function focus(mobile: boolean) {
  sections("focus").forEach((section) => {
    const frames = Array.from(section.querySelectorAll<HTMLElement>("[data-frame]"));
    const last = new Map<HTMLElement, number>();
    const apply = () => {
      const mid = window.innerHeight * 0.46;
      frames.forEach((frame) => {
        const rect = frame.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - mid) / (window.innerHeight * 0.75);
        const amount = gsap.utils.clamp(0, 1, distance);
        const step = Math.round(amount * 16);
        if (last.get(frame) === step) return;
        last.set(frame, step);
        gsap.set(frame, {
          scale: 1 - amount * (mobile ? 0.08 : 0.1),
          opacity: 1 - amount * (mobile ? 0.42 : 0.4),
          filter: mobile ? "none" : `blur(${(amount * 4).toFixed(2)}px)`,
        });
      });
    };

    ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onUpdate: apply,
      onRefresh: apply,
    });
    apply();
  });
}

function stack(mobile: boolean) {
  sections("stack").forEach((section) => {
    const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-card]"));
    const counter = section.querySelector<HTMLElement>("[data-count]");
    if (cards.length < 2) return;
    cards.forEach((card, index) => {
      card.style.zIndex = String(cards.length - index);
    });

    const extra = () => (cards.length - 1) * window.innerHeight * (mobile ? 0.58 : 0.75);
    const hold = () => {
      const wrap = section.parentElement;
      if (wrap) wrap.style.height = `${section.offsetHeight + extra()}px`;
    };
    hold();

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section.parentElement ?? section,
        start: PIN,
        end: () => `+=${extra()}`,
        scrub: 0.55,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (!counter) return;
          const index = Math.min(
            cards.length - 1,
            Math.round(self.progress * (cards.length - 1)),
          );
          counter.textContent = String(index + 1).padStart(2, "0");
        },
        onRefresh: (self) => {
          hold();
          if (!counter) return;
          const index = Math.min(
            cards.length - 1,
            Math.round(self.progress * (cards.length - 1)),
          );
          counter.textContent = String(index + 1).padStart(2, "0");
        },
      },
    });

    cards.forEach((card, index) => {
      if (index === cards.length - 1) return;
      timeline.to(card, { yPercent: -120, ease: "power1.in", duration: 1 }, index);
    });
  });
}

function releaseHolds() {
  document.querySelectorAll<HTMLElement>("[data-stick]").forEach((wrap) => {
    wrap.style.height = "";
  });
}

export function registerMotions(matchMedia: gsap.MatchMedia, reduce: boolean) {
  if (reduce) return;

  matchMedia.add("(min-width: 768px)", () => {
    horizontal("lateral", 0.85, false);
    horizontal("rush", 0.28, true);
    dolly(false);
    slides(false);
    focus(false);
    stack(false);
    return releaseHolds;
  });

  matchMedia.add("(max-width: 767px)", () => {
    horizontal("lateral", 0.6, false);
    horizontal("rush", 0.22, true);
    dolly(true);
    slides(true);
    focus(true);
    stack(true);
    return releaseHolds;
  });
}
