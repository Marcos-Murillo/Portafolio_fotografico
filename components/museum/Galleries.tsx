import BlurText from "@/components/react-bits/BlurText";
import type { Room, Work } from "@/lib/exhibition";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function Intro({
  room,
  total,
  className = "",
}: {
  room: Room;
  total?: number;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[11px] tracking-[0.38em] text-[#cfc6bc] uppercase">Sala {room.index}</p>
      <BlurText
        text={room.title}
        className="mt-3 justify-start text-[clamp(3rem,8vw,6.4rem)] leading-[0.9] font-bold tracking-tight text-white"
        animateBy="letters"
        effect="focus"
        delay={26}
        blur={12}
      />
      <p className="mt-4 text-[12px] tracking-[0.32em] text-[#a9a9a9] uppercase">{room.year}</p>
      <p className="mt-6 max-w-sm text-base leading-7 text-white/80 md:text-lg">{room.line}</p>
      <p className="mt-6 text-[11px] tracking-[0.22em] text-white/55 uppercase">
        {total ? (
          <>
            <span data-count>01</span>
            <span className="px-2 text-white/30">/</span>
            <span>{pad(total)}</span>
            <span className="px-2 text-white/30">·</span>
          </>
        ) : null}
        {room.hint}
      </p>
    </div>
  );
}

function Photo({
  work,
  room,
  index,
  onOpen,
  onMeasured,
  className,
  wide = true,
}: {
  work: Work;
  room: Room;
  index: number;
  onOpen: () => void;
  onMeasured: () => void;
  className: string;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`block bg-[#1a0909] p-1.5 text-left shadow-[0_24px_40px_-24px_rgba(0,0,0,0.85)] md:p-2 ${wide === false ? "w-max" : "w-full"}`}
      aria-label={`View ${room.title} photograph ${index + 1}`}
    >
      <span className="block bg-[#f3efe6] p-1.5 md:p-2.5">
        <img
          src={work.src}
          alt={`${room.title} ${room.year}, photograph ${pad(index + 1)}`}
          className={className}
          loading={index < 2 ? "eager" : "lazy"}
          decoding="async"
          onLoad={onMeasured}
        />
      </span>
    </button>
  );
}

function Caption({ room, index }: { room: Room; index: number }) {
  return (
    <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-[11px] tracking-[0.22em] text-[#cfc6bc] uppercase">
      <span>{pad(index + 1)}</span>
      <span>
        {room.title} · {room.year}
      </span>
    </figcaption>
  );
}

const shell = "relative md:pl-32";
const stage = "z-20 h-[calc(100svh-6.75rem)] overflow-hidden md:h-[calc(100svh-3.5rem)]";

export function Gallery({
  room,
  onOpen,
  onMeasured,
}: {
  room: Room;
  onOpen: (index: number) => void;
  onMeasured: () => void;
}) {
  if (room.motion === "dolly") {
    return (
      <div data-stick>
      <section id={room.id} data-room={room.id} data-motion="dolly" className={`${shell} ${stage} sticky top-14`}>
        <div className="flex h-full flex-col justify-center px-5 md:px-10">
          <Intro room={room} />
          <div data-dolly className="mt-8 origin-center">
            <div className="aspect-video w-full max-w-5xl bg-black p-1.5 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.9)] md:p-2">
              {room.video ? (
                <iframe
                  src={room.video}
                  title="Videos 2026"
                  className="h-full w-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>
      </div>
    );
  }

  if (room.motion === "slide") {
    return (
      <section id={room.id} data-room={room.id} data-motion="slide" className={`${shell} overflow-x-clip px-5 py-20 md:px-10 md:py-28`}>
        <Intro room={room} />
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-14 md:gap-y-16">
          {room.works.map((work, index) => (
            <figure key={work.id} data-frame className="min-w-0">
              <Photo
                work={work}
                room={room}
                index={index}
                onOpen={() => onOpen(index)}
                onMeasured={onMeasured}
                className="block h-auto w-full"
              />
              <Caption room={room} index={index} />
            </figure>
          ))}
        </div>
      </section>
    );
  }

  if (room.motion === "focus") {
    return (
      <section id={room.id} data-room={room.id} data-motion="focus" className={`${shell} px-5 py-20 md:px-10 md:py-28`}>
        <Intro room={room} />
        <div className="mx-auto mt-14 flex max-w-3xl flex-col gap-14 md:gap-24">
          {room.works.map((work, index) => (
            <figure key={work.id} data-frame className="origin-center">
              <Photo
                work={work}
                room={room}
                index={index}
                onOpen={() => onOpen(index)}
                onMeasured={onMeasured}
                className="block h-auto w-full"
              />
              <Caption room={room} index={index} />
            </figure>
          ))}
        </div>
      </section>
    );
  }

  if (room.motion === "stack") {
    return (
      <div data-stick>
      <section id={room.id} data-room={room.id} data-motion="stack" className={`${shell} ${stage} sticky top-14`}>
        <div className="pointer-events-none absolute top-3 right-4 left-4 z-30 md:left-36 md:right-6 lg:top-1/2 lg:right-auto lg:max-w-[17rem] lg:-translate-y-1/2">
          <Intro room={room} total={room.works.length} />
        </div>
        <div data-stack-stage className="absolute inset-x-4 top-64 bottom-14 overflow-hidden md:left-36 md:right-6 lg:top-8 lg:bottom-8 lg:left-[42%]">
          {room.works.map((work, index) => (
            <article
              key={work.id}
              data-card
              className="absolute inset-0 bg-[#350707]"
              style={{ zIndex: room.works.length - index }}
            >
              <div className="flex h-full flex-col items-center justify-center">
                <Photo
                  work={work}
                  room={room}
                  index={index}
                  onOpen={() => onOpen(index)}
                  onMeasured={onMeasured}
                  wide={false}
                  className="h-[min(42vh,480px)] w-auto max-w-full object-contain md:h-[min(68vh,720px)]"
                />
                <div className="w-full max-w-xl">
                  <Caption room={room} index={index} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      </div>
    );
  }

  const rush = room.motion === "rush";

  return (
    <div data-stick>
    <section
      id={room.id}
      data-room={room.id}
      data-motion={room.motion}
      className={`${shell} ${stage} sticky top-14`}
    >
      <div
        data-plaque
        className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-[#350707] via-[#350707] to-transparent px-5 pt-4 pb-10 md:inset-y-0 md:right-auto md:flex md:w-[32vw] md:items-center md:bg-gradient-to-r md:from-[#350707] md:via-[#350707] md:to-transparent md:pt-0 md:pr-8 md:pb-0 md:pl-36"
      >
        <Intro room={room} total={room.works.length} />
      </div>
      <div data-track className="flex h-full w-max items-end pb-6 md:items-center md:pb-0">
        <div data-lead className="h-full w-[8vw] shrink-0 md:w-[32vw]" aria-hidden="true" />
        {room.works.map((work, index) => (
            <figure
            key={work.id}
            data-frame
            className={`w-max shrink-0 ${rush && index > 0 ? "-ml-10 md:-ml-20" : "ml-3 md:ml-8"}`}
          >
            <Photo
              work={work}
              room={room}
              index={index}
              onOpen={() => onOpen(index)}
              onMeasured={onMeasured}
              wide={false}
              className={
                rush
                  ? "h-[32vh] w-auto max-w-[70vw] md:h-[min(54vh,580px)] md:max-w-none"
                  : "h-[34vh] w-auto max-w-[78vw] md:h-[min(62vh,640px)] md:max-w-none"
              }
            />
            <Caption room={room} index={index} />
          </figure>
        ))}
        <div className="w-[12vw] shrink-0" aria-hidden="true" />
      </div>
    </section>
    </div>
  );
}
