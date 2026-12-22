import { Suspense } from "react";
import type { Metadata } from "next";
import JjAdmin from "@/components/jj-admin/JjAdmin";

export const metadata: Metadata = {
  title: "JJ Admin",
  description: "Desk for the Juan Jose Quintero exhibition.",
};

export default function JjAdminPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-svh items-center justify-center bg-[#350707] text-[11px] tracking-[0.32em] text-white/70 uppercase">
          Opening JJ Admin
        </main>
      }
    >
      <JjAdmin />
    </Suspense>
  );
}
