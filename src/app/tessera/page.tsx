import type { Metadata } from "next";
import { PaginaTessera } from "@/components/tessera/PaginaTessera";

// Per ora si apre solo dal QR del banco: quando la tessera parte davvero si può togliere "noindex" e metterla nel menu.
export const metadata: Metadata = {
  title: "La tua tessera",
  description: "Un acquisto, una toppa: la tessera di Mastrosimini Street Shop.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PaginaTessera />;
}
