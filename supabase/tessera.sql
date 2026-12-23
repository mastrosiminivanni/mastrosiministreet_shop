-- TESSERA DELLE TOPPE: un acquisto = una toppa, alla fine un omaggio.
-- Si incolla in Supabase: SQL Editor -> New query -> incolla tutto -> Run. Si può rilanciare senza perdere nulla.
-- Serve lo schema di supabase/schema.sql (tabelle admins e settings, funzione is_admin).
--
-- Regole che valgono qui e non nel telefono di chi compra, quindi non si aggirano dal browser:
--   * una toppa nasce solo da un QR creato dal banco, che vale una volta sola e per 2 minuti;
--   * una tessera prende al massimo una toppa al giorno (giorno italiano);
--   * l'omaggio si consegna solo dal banco e solo a tessera piena; poi la tessera riparte da zero;
--   * il pubblico non legge le tabelle: vede solo la tessera di cui conosce il codice.

create table if not exists public.tessere (
  id uuid primary key default gen_random_uuid(),
  codice text unique not null,
  creata timestamptz not null default now()
);

create table if not exists public.omaggi (
  id uuid primary key default gen_random_uuid(),
  tessera_id uuid not null references public.tessere(id) on delete cascade,
  paese text,
  consegnato timestamptz not null default now()
);

create table if not exists public.toppe (
  id uuid primary key default gen_random_uuid(),
  tessera_id uuid not null references public.tessere(id) on delete cascade,
  paese text not null,
  giorno date not null,
  creata timestamptz not null default now(),
  annullata timestamptz,                                    -- tolta dal pannello
  omaggio_id uuid references public.omaggi(id) on delete set null  -- già usata per un omaggio
);
create unique index if not exists toppe_una_al_giorno on public.toppe (tessera_id, giorno) where annullata is null;

create table if not exists public.toppe_qr (
  qr text primary key,
  paese text not null,
  creato timestamptz not null default now(),
  scade timestamptz not null,
  creato_da uuid,
  usato timestamptz,
  ricevuta uuid,                                            -- il telefono che l'ha usato: se cade la rete può richiedere la risposta
  esito text,
  tessera_id uuid references public.tessere(id) on delete cascade
);

alter table public.tessere enable row level security;
alter table public.toppe enable row level security;
alter table public.omaggi enable row level security;
alter table public.toppe_qr enable row level security;

drop policy if exists "le admin vedono le tessere" on public.tessere;
create policy "le admin vedono le tessere" on public.tessere for select to authenticated using (public.is_admin());
drop policy if exists "le admin vedono le toppe" on public.toppe;
create policy "le admin vedono le toppe" on public.toppe for select to authenticated using (public.is_admin());
drop policy if exists "le admin vedono gli omaggi" on public.omaggi;
create policy "le admin vedono gli omaggi" on public.omaggi for select to authenticated using (public.is_admin());
-- toppe_qr: nessuna regola, la usano solo le funzioni qui sotto

-- Quante toppe servono e che omaggio c'è: si cambiano dal pannello
insert into public.settings (key, value) values ('tessera_toppe', '6'), ('tessera_omaggio', 'un omaggio')
  on conflict (key) do nothing;

-- ---------- funzioni interne ----------

-- Codice a caso senza vocali né caratteri che si confondono (0/O, 1/I, 5/S, 8/B, 2/Z)
create or replace function public.tessera_a_caso(p_lunghezza int) returns text
language plpgsql volatile set search_path = public as $$
declare
  lettere constant text := 'CDFHJKMNPQRTVWXY34679';
  b bytea;
  n int;
  fuori text := '';
begin
  while length(fuori) < p_lunghezza loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    n := get_byte(b, 0);
    if n < 252 then  -- 252 = 21 * 12: così ogni lettera ha la stessa probabilità
      fuori := fuori || substr(lettere, 1 + n % 21, 1);
    end if;
  end loop;
  return fuori;
end $$;

create or replace function public.tessera_servono() returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select value::int from settings where key = 'tessera_toppe' and value ~ '^[1-9][0-9]?$'), 6);
$$;

create or replace function public.tessera_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'codice', t.codice,
    'servono', tessera_servono(),
    'omaggio', coalesce((select value from settings where key = 'tessera_omaggio'), 'un omaggio'),
    'ritirati', (select count(*) from omaggi o where o.tessera_id = t.id),
    'toppe', coalesce((
      select jsonb_agg(jsonb_build_object('paese', p.paese, 'giorno', p.giorno) order by p.creata)
      from toppe p where p.tessera_id = t.id and p.annullata is null and p.omaggio_id is null), '[]'::jsonb)
  )
  from tessere t where t.id = p_id;
$$;

-- ---------- per chi compra ----------

create or replace function public.tessera_leggi(p_codice text) returns jsonb
language sql stable security definer set search_path = public as $$
  select tessera_json(t.id) from tessere t where t.codice = upper(p_codice);
$$;

-- Usa un QR del banco. Senza codice nasce una tessera nuova.
create or replace function public.tessera_timbra(p_qr text, p_ricevuta uuid, p_codice text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  q toppe_qr;
  t uuid;
  oggi date := (now() at time zone 'Europe/Rome')::date;
  attive int;
  e text;
begin
  select * into q from toppe_qr where qr = upper(p_qr) for update;
  if not found then return jsonb_build_object('esito', 'non-valido'); end if;
  if q.usato is not null then
    if q.ricevuta = p_ricevuta then
      return jsonb_build_object('esito', q.esito, 'tessera', tessera_json(q.tessera_id));
    end if;
    return jsonb_build_object('esito', 'usato');
  end if;
  if q.scade < now() then return jsonb_build_object('esito', 'scaduto'); end if;

  if p_codice is null then
    loop
      insert into tessere (codice) values (tessera_a_caso(6)) on conflict (codice) do nothing returning id into t;
      exit when t is not null;
    end loop;
  else
    select id into t from tessere where codice = upper(p_codice) for update;
    if t is null then return jsonb_build_object('esito', 'sconosciuta'); end if;  -- il QR resta buono
  end if;

  select count(*) into attive from toppe where tessera_id = t and annullata is null and omaggio_id is null;
  if attive >= tessera_servono() then
    e := 'piena';
  elsif exists (select 1 from toppe where tessera_id = t and giorno = oggi and annullata is null) then
    e := 'gia-oggi';
  else
    insert into toppe (tessera_id, paese, giorno) values (t, q.paese, oggi);
    e := 'ok';
  end if;

  update toppe_qr set usato = now(), ricevuta = p_ricevuta, esito = e, tessera_id = t where qr = q.qr;
  return jsonb_build_object('esito', e, 'tessera', tessera_json(t));
end $$;

-- ---------- per il banco (solo chi è in admins) ----------

create or replace function public.banco_controlla() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'non abilitato' using errcode = '42501'; end if;
end $$;

create or replace function public.banco_nuovo_qr(p_paese text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  nuovo text := tessera_a_caso(10);
begin
  perform banco_controlla();
  if length(trim(coalesce(p_paese, ''))) not between 1 and 40 then raise exception 'manca il paese'; end if;
  -- il QR di prima, se nessuno l'ha usato, non vale più
  update toppe_qr set scade = now() - interval '1 second'
    where creato_da = auth.uid() and usato is null and scade > now();
  delete from toppe_qr where creato < now() - interval '30 days';
  insert into toppe_qr (qr, paese, scade, creato_da) values (nuovo, trim(p_paese), now() + interval '2 minutes', auth.uid());
  return jsonb_build_object('qr', nuovo, 'secondi', 120);
end $$;

create or replace function public.banco_stato(p_qr text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q toppe_qr;
begin
  perform banco_controlla();
  select * into q from toppe_qr where qr = p_qr;
  if q.usato is not null then
    return jsonb_build_object('stato', 'usato', 'esito', q.esito, 'tessera', tessera_json(q.tessera_id));
  end if;
  return jsonb_build_object('stato', case when q.scade > now() then 'attesa' else 'scaduto' end);
end $$;

create or replace function public.banco_consegna(p_codice text, p_paese text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t uuid;
  o uuid;
begin
  perform banco_controlla();
  select id into t from tessere where codice = upper(p_codice) for update;
  if t is null then raise exception 'tessera sconosciuta'; end if;
  if (select count(*) from toppe where tessera_id = t and annullata is null and omaggio_id is null) < tessera_servono() then
    raise exception 'la tessera non è piena';
  end if;
  insert into omaggi (tessera_id, paese) values (t, p_paese) returning id into o;
  update toppe set omaggio_id = o where tessera_id = t and annullata is null and omaggio_id is null;
  return tessera_json(t);
end $$;

-- Dal pannello: toglie una toppa sospetta (non una già usata per un omaggio)
create or replace function public.banco_annulla(p_toppa uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform banco_controlla();
  update toppe set annullata = now() where id = p_toppa and omaggio_id is null and annullata is null;
end $$;

-- ---------- chi può chiamare cosa ----------
revoke all on function public.tessera_a_caso(int), public.tessera_servono(), public.tessera_json(uuid), public.banco_controlla()
  from public, anon, authenticated;
revoke all on function public.banco_nuovo_qr(text), public.banco_stato(text), public.banco_consegna(text, text), public.banco_annulla(uuid)
  from public, anon;
revoke all on function public.tessera_leggi(text), public.tessera_timbra(text, uuid, text) from public;
grant execute on function public.tessera_leggi(text), public.tessera_timbra(text, uuid, text) to anon, authenticated;
grant execute on function public.banco_nuovo_qr(text), public.banco_stato(text), public.banco_consegna(text, text), public.banco_annulla(uuid)
  to authenticated;
