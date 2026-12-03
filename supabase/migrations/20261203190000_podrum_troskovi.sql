-- Troškovi proizvodnje: osnova za trošak po litri i po boci.
-- Redak se odnosi na jedno vino (vino_id) ili na cijelo godište (vino_id null), tada se dijeli po litrama na vina tog godišta.
-- Iznos je u valuti vinarije; ništa se ne preračunava. Brisanje je meko (obrisano), kao kod isplata.
create table if not exists podrum_troskovi (
  id uuid primary key default gen_random_uuid(),
  vinarija_id uuid not null references podrum_vinarije(id) on delete cascade,
  vino_id uuid references podrum_vina(id) on delete set null,
  godiste int,
  vrsta text not null check (vrsta in ('grozdje','rad','sredstva','rezije','oprema','ostalo')),
  opis text,
  kolicina numeric,
  jedinica text,
  cijena numeric,
  iznos numeric not null check (iznos >= 0),
  datum date not null default current_date,
  user_id uuid default auth.uid(),
  ime text,
  obrisano boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists podrum_troskovi_vinarija on podrum_troskovi(vinarija_id);
alter table podrum_troskovi enable row level security;
drop policy if exists s on podrum_troskovi; drop policy if exists i on podrum_troskovi; drop policy if exists u on podrum_troskovi;
create policy s on podrum_troskovi for select to authenticated using (podrum_je_clan(vinarija_id));
create policy i on podrum_troskovi for insert to authenticated with check (podrum_je_clan(vinarija_id));
create policy u on podrum_troskovi for update to authenticated using (podrum_je_clan(vinarija_id)) with check (podrum_je_clan(vinarija_id));
revoke all on podrum_troskovi from anon, authenticated;
grant select, insert, update on podrum_troskovi to authenticated;
drop trigger if exists a on podrum_troskovi;
create trigger a after insert or update on podrum_troskovi for each row execute function podrum_audit();

-- Demo kopija sada nosi i troškove te nabave ambalaže s cijenama (bez toga demo ne može pokazati trošak po boci).
create or replace function public.podrum__kopiraj(p_t uuid, p_user uuid, p_ime text)
 returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare nv uuid; op uuid; t podrum_vinarije;
begin
  select * into t from podrum_vinarije where id = p_t;
  perform set_config('podrum.rpc', '1', true);
  insert into podrum_vinarije(naziv, je_demo, kopija_od, created_by) values (t.naziv || ' (demo)', true, t.id, p_user) returning id into nv;
  if p_user is not null then
    insert into podrum_clanovi(vinarija_id, user_id, ime, uloga) values (nv, p_user, p_ime, 'vlasnik');
  end if;

  create temp table _mp on commit drop as select id as old, gen_random_uuid() as new from podrum_prostorije where vinarija_id = t.id;
  insert into podrum_prostorije(id, vinarija_id, naziv, redoslijed, aktivna)
  select m.new, nv, p.naziv, p.redoslijed, p.aktivna from podrum_prostorije p join _mp m on m.old = p.id;

  create temp table _mv on commit drop as select id as old, gen_random_uuid() as new from podrum_vina where vinarija_id = t.id;
  insert into podrum_vina(id, vinarija_id, naziv, godiste, vrsta, boja, napomena, aktivno, tip)
  select m.new, nv, v.naziv, v.godiste, v.vrsta, v.boja, v.napomena, v.aktivno, v.tip from podrum_vina v join _mv m on m.old = v.id;

  create temp table _mo on commit drop as select id as old, gen_random_uuid() as new from podrum_posude where vinarija_id = t.id;
  insert into podrum_posude(id, vinarija_id, prostorija_id, oznaka, vrsta, materijal, litraza, vino_id, litara, status, proizvodjac, model, paljenje, hrast, godina, napomena, aktivna, redoslijed, temp_min, temp_max)
  select m.new, nv, mp.new, p.oznaka, p.vrsta, p.materijal, p.litraza, mv.new, p.litara, p.status, p.proizvodjac, p.model, p.paljenje, p.hrast, p.godina, p.napomena, p.aktivna, p.redoslijed, p.temp_min, p.temp_max
  from podrum_posude p join _mo m on m.old = p.id left join _mp mp on mp.old = p.prostorija_id left join _mv mv on mv.old = p.vino_id;

  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, ime)
  values (nv, current_date, 'uvoz', 'Početno stanje demo podruma', 'Demo') returning id into op;
  insert into podrum_stavke(vinarija_id, operacija_id, posuda_id, vino_prije, litara_prije, vino_poslije, litara_poslije)
  select nv, op, p.id, null, 0, p.vino_id, p.litara from podrum_posude p where p.vinarija_id = nv and (p.vino_id is not null or coalesce(p.litara,0) <> 0);

  create temp table _mop on commit drop as select id as old, gen_random_uuid() as new from podrum_operacije
    where vinarija_id = t.id and vrsta in ('biljeska','analiza') and ponistena_s is null and user_id is null;
  insert into podrum_operacije(id, vinarija_id, datum, kada, vrsta, opis, vino_id, ime)
  select m.new, nv, o.datum, o.kada, o.vrsta, o.opis, mv.new, o.ime from podrum_operacije o join _mop m on m.old = o.id left join _mv mv on mv.old = o.vino_id;
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, posuda_id, datum, izvor, laboratorij, babo, ostatak_secera, uk_kiselina, ph, yan, alkohol, hlapive, so2_slobodni, so2_ukupni, napomena)
  select nv, m.new, mv.new, mo.new, a.datum, a.izvor, a.laboratorij, a.babo, a.ostatak_secera, a.uk_kiselina, a.ph, a.yan, a.alkohol, a.hlapive, a.so2_slobodni, a.so2_ukupni, a.napomena
  from podrum_analize a join _mop m on m.old = a.operacija_id left join _mv mv on mv.old = a.vino_id left join _mo mo on mo.old = a.posuda_id;

  insert into podrum_sredstva(vinarija_id, naziv, aktivno) select nv, naziv, aktivno from podrum_sredstva where vinarija_id = t.id;
  insert into podrum_kupci(vinarija_id, naziv, telefon, napomena, aktivan) select nv, naziv, telefon, napomena, aktivan from podrum_kupci where vinarija_id = t.id;

  create temp table _mpa on commit drop as select id as old, gen_random_uuid() as new from podrum_parcele where vinarija_id = t.id;
  insert into podrum_parcele(id, vinarija_id, oznaka, sorta, povrsina_ha, broj_loza, napomena, aktivna, geom, arkod_id, podloga, uzgoj, godina_sadnje, vinogorje, lokacija)
  select m.new, nv, p.oznaka, p.sorta, p.povrsina_ha, p.broj_loza, p.napomena, p.aktivna, p.geom, p.arkod_id, p.podloga, p.uzgoj, p.godina_sadnje, p.vinogorje, p.lokacija from podrum_parcele p join _mpa m on m.old = p.id;
  insert into podrum_berba(vinarija_id, datum, parcela_id, sorta, kg, babo, porijeklo, dobavljac, cijena_kg, napomena, ime, obrisano)
  select nv, b.datum, m.new, b.sorta, b.kg, b.babo, b.porijeklo, b.dobavljac, b.cijena_kg, b.napomena, b.ime, b.obrisano
  from podrum_berba b left join _mpa m on m.old = b.parcela_id where b.vinarija_id = t.id;

  create temp table _mm on commit drop as select id as old, gen_random_uuid() as new from podrum_materijal where vinarija_id = t.id;
  insert into podrum_materijal(id, vinarija_id, naziv, vrsta, format, boca_po_komadu, min_zaliha, napomena, aktivan)
  select m.new, nv, x.naziv, x.vrsta, x.format, x.boca_po_komadu, x.min_zaliha, x.napomena, x.aktivan from podrum_materijal x join _mm m on m.old = x.id;
  -- nabave i inventure ambalaže (ne i potrošnja vezana uz operacije, jer se operacije punjenja ne kopiraju)
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, dobavljac, napomena, ime)
  select nv, m.new, k.datum, k.kolicina, k.razlog, k.cijena, k.dobavljac, k.napomena, k.ime
  from podrum_materijal_kretanja k join _mm m on m.old = k.materijal_id where k.vinarija_id = t.id and not k.obrisano and k.operacija_id is null;

  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select nv, mv.new, x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, x.datum, null, x.ime
  from podrum_troskovi x left join _mv mv on mv.old = x.vino_id where x.vinarija_id = t.id and not x.obrisano;
  return nv;
end $function$;
