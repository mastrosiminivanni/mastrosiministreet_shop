import { AnnuncioTappa } from "@/components/sections/AnnuncioTappa";
import { ComeSiCompra } from "@/components/sections/ComeSiCompra";
import { Famiglia } from "@/components/sections/Famiglia";
import { Hero } from "@/components/sections/Hero";
import { MarketRoute } from "@/components/sections/MarketRoute";
import { NuoviArrivi } from "@/components/sections/NuoviArrivi";
import { Reparti } from "@/components/sections/Reparti";
import { TodayBanner } from "@/components/sections/TodayBanner";
import { RoadDivider } from "@/components/ui/RoadDivider";
import { isSoldOut } from "@/data/products";
import { getProducts } from "@/lib/catalog";
import { capiInScena } from "@/lib/vetrina";

export default async function Home() {
  const products = await getProducts();
  // Capi veri e disponibili, dal più recente: la home ne mostra 8, gli altri servono se qualcuno risulta venduto.
  const ultimi = products
    .filter((p) => !p.isExample && !isSoldOut(p))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);
  return (
    <main>
      <Hero capi={capiInScena(products, 6)} />
      <AnnuncioTappa />
      <NuoviArrivi products={ultimi} />
      <Reparti products={products} />
      <TodayBanner />
      <ComeSiCompra />
      <RoadDivider />
      <MarketRoute />
      <RoadDivider />
      <Famiglia />
    </main>
  );
}
