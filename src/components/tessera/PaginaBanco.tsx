"use client";

import { useMemo } from "react";
import { FormAccesso, useAccesso } from "@/components/admin/Accesso";
import { SITE_URL } from "@/data/site";
import { asset } from "@/lib/asset";
import { getSupabase } from "@/lib/supabase-client";
import { storeBanco } from "@/lib/tessera/banco";
import { storeProva } from "@/lib/tessera/prova";
import { useModoProva } from "@/lib/useModoProva";
import { useTodayStop } from "@/lib/useTodayStop";
import { Banco } from "./Banco";

/** Pagina riservata del banco: si entra una volta con email e password, poi il telefono resta collegato. */
export function PaginaBanco() {
  const prova = useModoProva();
  const sb = getSupabase();
  const accesso = useAccesso(prova);
  const oggi = useTodayStop();
  const inProva = prova || !sb;
  const store = useMemo(() => (inProva ? storeProva : storeBanco(sb)), [inProva, sb]);

  if (accesso.stato !== "dentro")
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        <h1 className="titolo text-4xl">Banco</h1>
        <FormAccesso accesso={accesso} ritorno="/banco/" />
      </main>
    );
  if (!oggi) return null;
  return (
    <Banco
      store={store}
      paeseOggi={oggi.town}
      indirizzo={(qr) =>
        inProva
          ? `${window.location.origin}${asset("/tessera/")}?prova#q=${qr}`
          : `${SITE_URL}/tessera/#q=${qr}`
      }
    />
  );
}
