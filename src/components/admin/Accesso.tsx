"use client";

import { useEffect, useState } from "react";
import { asset } from "@/lib/asset";
import { supabaseConfigurato } from "@/lib/supabase";
import { getSupabase } from "@/lib/supabase-client";

type Stato = "carico" | "fuori" | "non-abilitato" | "dentro";
export type Accesso = { stato: Stato; mail: string; esci: () => void };

const btn = "min-h-12 rounded-tag px-5 text-sm font-extrabold uppercase tracking-wide";

/** Chi è collegato, e se è nell'elenco di chi può entrare. In modalità prova si è sempre dentro. */
export function useAccesso(modoProva: boolean): Accesso {
  const sb = getSupabase();
  const [stato, setStato] = useState<Stato>(supabaseConfigurato ? "carico" : "dentro");
  const [mail, setMail] = useState("");

  useEffect(() => {
    if (!sb) return;
    let vivo = true;
    async function verifica(sessioneEmail: string | undefined) {
      if (!vivo) return;
      if (!sessioneEmail) return setStato("fuori");
      setMail(sessioneEmail);
      const { data } = await sb!.from("admins").select("email").limit(1);
      if (vivo) setStato(data && data.length > 0 ? "dentro" : "non-abilitato");
    }
    sb.auth.getSession().then(({ data }) => verifica(data.session?.user.email));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => void verifica(s?.user.email));
    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, [sb]);

  return { stato: modoProva ? "dentro" : stato, mail, esci: () => void sb?.auth.signOut() };
}

/** Quello che si vede finché non si è dentro. `ritorno` è la pagina a cui porta il link via email. */
export function FormAccesso({ accesso, ritorno }: { accesso: Accesso; ritorno: string }) {
  const sb = getSupabase();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function entra(e: React.FormEvent) {
    e.preventDefault();
    if (!sb || !email.trim() || !password) return;
    setMsg("Controllo…");
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setMsg(error ? "Email o password non corrette." : "");
  }

  async function inviaLink() {
    if (!sb || !email.trim()) return setMsg("Scrivi prima la tua email.");
    setMsg("Invio il link…");
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}${asset(ritorno)}`,
        shouldCreateUser: false,
      },
    });
    setMsg(
      error
        ? `Non riesco a inviare il link: ${error.message}`
        : "Ti ho mandato un link per email: aprilo da questo telefono.",
    );
  }

  if (accesso.stato === "carico") return <p className="mt-8">Controllo l&apos;accesso…</p>;

  if (accesso.stato === "fuori")
    return (
      <form onSubmit={entra} className="mt-8 max-w-md space-y-4">
        <p className="text-bianco/80">Entra con la tua email e la tua password.</p>
        <label htmlFor="email" className="sr-only">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="la-tua-email@esempio.it"
          className="min-h-12 w-full rounded-tag border border-white/25 bg-nero px-3 text-base"
        />
        <label htmlFor="password" className="sr-only">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="min-h-12 w-full rounded-tag border border-white/25 bg-nero px-3 text-base"
        />
        <button type="submit" className={`${btn} w-full bg-oro text-tinta`}>
          Entra
        </button>
        <button
          type="button"
          onClick={inviaLink}
          className="w-full text-sm text-bianco/70 underline"
        >
          Preferisco un link via email
        </button>
        <p role="status" aria-live="polite" className="text-sm text-bianco/80">
          {msg}
        </p>
      </form>
    );

  if (accesso.stato === "non-abilitato")
    return (
      <div className="mt-8 max-w-md space-y-4">
        <p className="rounded-tag border border-red-400/60 p-4">
          L&apos;account <strong>{accesso.mail}</strong> non è abilitato a entrare. Chiedi di
          aggiungerlo all&apos;elenco.
        </p>
        <button
          type="button"
          className={`${btn} border-2 border-oro text-oro`}
          onClick={accesso.esci}
        >
          Esci
        </button>
      </div>
    );

  return null;
}
