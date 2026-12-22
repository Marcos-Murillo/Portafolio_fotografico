import catalog from "@/data/works.json";

export const HERO =
  "https://cdn.myportfolio.com/4168e4b0-97d9-44a1-8fa7-48a8dd44b14e/76f1c216-9c73-49ac-9bed-22dd9d76bae6_carw_4x3x1920.jpg?h=4ed6fafe141bf2713a06ed52cf79cb0c";

export const INSTAGRAM = "https://www.instagram.com/chorrodehistorias/";
export const EMAIL = "juanjose110304@gmail.com";

export type Work = {
  id: string;
  src: string;
  full: string;
};

export type Motion = "lateral" | "dolly" | "slide" | "focus" | "rush" | "stack";

export type Room = {
  id: string;
  index: string;
  title: string;
  year: string;
  line: string;
  hint: string;
  motion: Motion;
  works: Work[];
  video?: string;
};

type Bucket = { works: Work[]; videos: string[] };

const source = catalog as {
  eventos: Bucket;
  videos: Bucket;
  concert: Bucket;
  studio: Bucket;
  deportes: Bucket;
  portraits: Bucket;
};

export const motions: Motion[] = ["lateral", "dolly", "slide", "focus", "rush", "stack"];

export const defaultRooms: Room[] = [
  {
    id: "eventos",
    index: "01",
    title: "Eventos",
    year: "2026",
    line: "Nights, gatherings, and the people who fill a room.",
    hint: "Scroll to walk along the wall",
    motion: "lateral",
    works: source.eventos.works,
  },
  {
    id: "videos",
    index: "02",
    title: "Videos",
    year: "2026",
    line: "Screening room. The lights go down.",
    hint: "Scroll to step closer to the screen",
    motion: "dolly",
    works: [],
    video: source.videos.videos[0],
  },
  {
    id: "concert",
    index: "03",
    title: "Concert",
    year: "2025",
    line: "Sound, sweat, and the second the room lifts.",
    hint: "Scroll — frames arrive from both sides",
    motion: "slide",
    works: source.concert.works,
  },
  {
    id: "studio",
    index: "04",
    title: "Studio",
    year: "2025",
    line: "Directed light. A person, held still.",
    hint: "Scroll — the center of the room comes into focus",
    motion: "focus",
    works: source.studio.works,
  },
  {
    id: "sport",
    index: "05",
    title: "Sport",
    year: "2025",
    line: "Bodies in motion, caught before they land.",
    hint: "Scroll — this room moves faster",
    motion: "rush",
    works: source.deportes.works,
  },
  {
    id: "portraits",
    index: "06",
    title: "Portraits",
    year: "2025",
    line: "What lives under the surface, brought forward.",
    hint: "Scroll to lift each print",
    motion: "stack",
    works: source.portraits.works,
  },
];

export function buildGuide(rooms: Room[]) {
  return [
    { id: "vestibulo", label: "Vestibule" },
    ...rooms.map((room) => ({ id: room.id, label: room.title })),
    { id: "nota", label: "Note" },
    { id: "salida", label: "Exit" },
  ];
}

export function renumber(rooms: Room[]): Room[] {
  return rooms.map((room, index) => ({
    ...room,
    index: String(index + 1).padStart(2, "0"),
  }));
}

export const about = [
  "My name is Juan Quintero, and I am a photographer drawn to intimacy, poetry, and kindness as visual languages. Through portraiture, sport, and documentary-inspired imagery, I explore identity, emotion, and memory, focusing on the subtle elements that define people beyond what is immediately visible.",
  "I am interested in seeing through the sight of something special — in revealing what often goes unnoticed. Many aspects of an individual remain unseen until the moment they are photographed. My work brings forward what lives beneath the surface, highlighting sensitivity, presence, confidence, and truth.",
  "My approach is primarily documentary, allowing moments to unfold naturally, while at times staging scenes or gently directing my subjects. Regardless of the method, authenticity remains central. I aim to create images that feel organic, comfortable, and emotionally honest.",
  "I work digitally with a strong appreciation for printing and refined color grading. Close-ups, detail-driven compositions, and film-like contrast shape a tactile and organic visual language centered on people, their faces, and lifestyle moments.",
  "Influenced by the work of Josselin and Antoine Trachea, and by the cinematic worlds of Wes Anderson and Jordan Peele, my photography balances intention with emotion.",
  "I communicate professionally in English and collaborate across commercial, editorial, and digital spaces. My practice is rooted in listening, understanding, and translating intentions into images — creating visual solutions that feel personal, purposeful, and true.",
];

export const quote = "Let’s see the world through my sight and your feelings together.";
