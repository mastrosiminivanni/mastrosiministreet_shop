import { AnnuncioTappa } from "@/components/sections/AnnuncioTappa";
import { Hero } from "@/components/sections/Hero";
import { MarketRoute } from "@/components/sections/MarketRoute";
import { NuoviArrivi } from "@/components/sections/NuoviArrivi";
import { TodayBanner } from "@/components/sections/TodayBanner";
import { RoadDivider } from "@/components/ui/RoadDivider";
import { isSoldOut } from "@/data/products";
import { getProducts } from "@/lib/catalog";

export default async function Home() {
  // Capi veri e disponibili, dal più recente: la home ne mostra 4, gli altri servono se qualcuno risulta venduto.
  const ultimi = (await getProducts())
    .filter((p) => !p.isExample && !isSoldOut(p))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);
  return (
    <main>
      <Hero />
      <AnnuncioTappa />
      <TodayBanner />
      <NuoviArrivi products={ultimi} />
      <RoadDivider />
      <MarketRoute />
      <RoadDivider />
    </main>
  );
}
