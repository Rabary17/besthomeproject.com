// 404 globale (Next.js 15.4+, experimental.globalNotFound) : le site a
// plusieurs mises en page racines (français + versions étrangères, voir
// lib/i18n.ts), la page 404 réutilise donc explicitement celle du français.
import type { Metadata } from "next";
import FrLayout from "./(fr)/layout";
import NotFound from "./(fr)/not-found";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <FrLayout>
      <NotFound />
    </FrLayout>
  );
}
