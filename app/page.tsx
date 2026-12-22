import { Suspense } from "react";
import { connection } from "next/server";
import Exhibition from "@/components/museum/Exhibition";
import { readCatalog } from "@/lib/catalog-store";

async function ExhibitionPage() {
  await connection();
  const catalog = await readCatalog();
  return <Exhibition rooms={catalog.rooms} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-svh items-center justify-center bg-[#350707] text-[11px] tracking-[0.32em] text-white/70 uppercase">
          Opening the exhibition
        </main>
      }
    >
      <ExhibitionPage />
    </Suspense>
  );
}
