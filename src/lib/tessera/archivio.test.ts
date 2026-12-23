import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import {
  alUltimoAcquisto,
  leggiCodice,
  leggiIndirizzo,
  type Risposta,
  type StatoQr,
  type Tessera,
} from "./regole";

// Lo script che va su Supabase, eseguito davvero su un Postgres locale con gli stessi ruoli.
let db: PGlite;
const sql = (f: string) => readFileSync(new URL(`../../../supabase/${f}`, import.meta.url), "utf8");
const UNO = "00000000-0000-4000-8000-000000000001";
const DUE = "00000000-0000-4000-8000-000000000002";

async function come<T>(
  ruolo: "anon" | "admin" | "altro",
  query: string,
  valori: unknown[] = [],
): Promise<T> {
  await db.exec(`reset role; set request.email = '${ruolo === "admin" ? "banco@esempio.it" : "x@esempio.it"}';
    set role ${ruolo === "anon" ? "anon" : "authenticated"};`);
  try {
    const r = await db.query<{ v: T }>(query, valori);
    return r.rows[0]?.v;
  } finally {
    await db.exec("reset role");
  }
}
const nuovoQr = async (paese = "Noci") =>
  (await come<{ qr: string }>("admin", "select banco_nuovo_qr($1) v", [paese])).qr;
const timbra = (qr: string, codice: string | null = null, ricevuta = UNO) =>
  come<Risposta>("anon", "select tessera_timbra($1, $2, $3) v", [qr, ricevuta, codice]);
const stato = (qr: string) => come<StatoQr>("admin", "select banco_stato($1) v", [qr]);
/** Sposta indietro le toppe, come se fossero passati dei giorni. */
const ieri = () => db.exec("update toppe set giorno = giorno - 1");

async function tesseraPiena() {
  let codice: string | null = null;
  for (let i = 0; i < 6; i++) {
    const r: Risposta = await timbra(await nuovoQr(), codice);
    expect(r.esito).toBe("ok");
    codice = r.tessera!.codice;
    await ieri();
  }
  return codice!;
}

beforeAll(async () => {
  db = new PGlite();
  // le parti di Supabase che lo script dà per presenti, permessi predefiniti compresi
  await db.exec(`
    create role anon; create role authenticated;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select '${DUE}'::uuid $$;
    create table public.admins (email text primary key);
    insert into public.admins values ('banco@esempio.it');
    alter table public.admins enable row level security;
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
      $$ select exists (select 1 from admins where email = current_setting('request.email', true)) $$;
    create table public.settings (key text primary key, value text not null);
  `);
  await db.exec(sql("tessera.sql"));
  await db.exec(sql("tessera.sql")); // rilanciarlo non deve rompere nulla
}, 60_000);

beforeEach(() => db.exec("reset role; truncate tessere, toppe, omaggi, toppe_qr cascade"));

describe("tessera: le regole nell'archivio", () => {
  test("il primo QR crea la tessera con una toppa, e il banco lo vede", async () => {
    const qr = await nuovoQr("Putignano");
    expect((await stato(qr)).stato).toBe("attesa");
    const r = await timbra(qr);
    expect(r.esito).toBe("ok");
    expect(r.tessera).toMatchObject({ servono: 6, ritirati: 0, toppe: [{ paese: "Putignano" }] });
    expect(leggiCodice(r.tessera!.codice)).toBe(r.tessera!.codice);
    expect(await stato(qr)).toMatchObject({
      stato: "usato",
      esito: "ok",
      tessera: { codice: r.tessera!.codice },
    });
    expect(await come<Tessera>("anon", "select tessera_leggi($1) v", [r.tessera!.codice])).toEqual(
      r.tessera,
    );
  });

  test("un QR vale una volta sola, ma chi l'ha usato può richiedere la risposta", async () => {
    const qr = await nuovoQr();
    const prima = await timbra(qr);
    expect(await timbra(qr, null, DUE)).toEqual({ esito: "usato" });
    expect(await timbra(qr)).toEqual(prima);
    expect((await db.query("select * from toppe")).rows).toHaveLength(1);
  });

  test("scade dopo 2 minuti, e un QR nuovo annulla quello di prima", async () => {
    const vecchio = await nuovoQr();
    const nuovo = await nuovoQr();
    expect((await timbra(vecchio)).esito).toBe("scaduto");
    await db.exec("update toppe_qr set scade = now() - interval '1 second'");
    expect((await timbra(nuovo)).esito).toBe("scaduto");
    expect((await stato(nuovo)).stato).toBe("scaduto");
    expect((await timbra("INVENTATO")).esito).toBe("non-valido");
  });

  test("una toppa al giorno per tessera", async () => {
    const { codice } = (await timbra(await nuovoQr())).tessera!;
    const r = await timbra(await nuovoQr(), codice);
    expect(r.esito).toBe("gia-oggi");
    expect(r.tessera!.toppe).toHaveLength(1);
  });

  test("un codice sbagliato non brucia il QR", async () => {
    const qr = await nuovoQr();
    expect((await timbra(qr, "CCCCCC")).esito).toBe("sconosciuta");
    expect((await timbra(qr)).esito).toBe("ok");
  });

  test("tessera piena: niente settima toppa, un solo omaggio, poi riparte da zero", async () => {
    const codice = await tesseraPiena();
    expect((await timbra(await nuovoQr(), codice)).esito).toBe("piena");
    const dopo = await come<Tessera>("admin", "select banco_consegna($1, 'Noci') v", [codice]);
    expect(dopo).toMatchObject({ toppe: [], ritirati: 1 });
    await expect(come("admin", "select banco_consegna($1, 'Noci') v", [codice])).rejects.toThrow(
      "non è piena",
    );
    expect((await timbra(await nuovoQr(), codice)).esito).toBe("ok");
  });

  test("una toppa annullata dal pannello non conta più", async () => {
    const codice = await tesseraPiena();
    const { rows } = await db.query<{ id: string }>("select id from toppe limit 1");
    await come("admin", "select banco_annulla($1) v", [rows[0].id]);
    await expect(come("admin", "select banco_consegna($1) v", [codice])).rejects.toThrow(
      "non è piena",
    );
  });

  test("chi non è abilitato non crea QR, non consegna, non annulla e non legge le tabelle", async () => {
    const codice = await tesseraPiena();
    for (const chi of ["anon", "altro"] as const) {
      await expect(come(chi, "select banco_nuovo_qr('Noci') v")).rejects.toThrow(
        /permission denied|non abilitato/,
      );
      await expect(come(chi, "select banco_stato('X') v")).rejects.toThrow(
        /permission denied|non abilitato/,
      );
      await expect(come(chi, "select banco_consegna($1) v", [codice])).rejects.toThrow(
        /permission denied|non abilitato/,
      );
      await expect(come(chi, "select banco_annulla($1) v", [UNO])).rejects.toThrow(
        /permission denied|non abilitato/,
      );
      await expect(come(chi, "select tessera_json($1) v", [UNO])).rejects.toThrow(
        /permission denied/,
      );
      for (const tabella of ["tessere", "toppe", "omaggi", "toppe_qr"])
        expect(await come(chi, `select count(*)::int v from ${tabella}`)).toBe(0);
      await expect(
        come(
          chi,
          "insert into toppe (tessera_id, paese, giorno) select gen_random_uuid(), 'Noci', now()::date",
        ),
      ).rejects.toThrow(/row-level security/);
    }
    expect(await come("admin", "select count(*)::int v from toppe")).toBe(6);
  });
});

test("codici e indirizzi scritti in modi diversi", () => {
  expect(leggiCodice(" mss-k7p 4qx ")).toBe("K7P4QX");
  expect(leggiCodice("K7P4QX")).toBe("K7P4QX");
  expect(leggiCodice("K7P4Q")).toBeNull();
  expect(leggiIndirizzo("#q=abc")).toEqual({ qr: "ABC" });
  expect(leggiIndirizzo("#t=MSS-K7P4QX")).toEqual({ codice: "K7P4QX" });
  expect(leggiIndirizzo("")).toEqual({});
  expect([4, 6, 8].map(alUltimoAcquisto)).toEqual([
    "Al quarto acquisto",
    "Al sesto acquisto",
    "All'ottavo acquisto",
  ]);
});
