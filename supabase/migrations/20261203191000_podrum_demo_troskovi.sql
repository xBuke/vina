-- GENERIRANO iz lib/predlosci.ts (npm run demo:sql). Ne uređuj ručno.
-- Demo predlošci dobivaju troškove proizvodnje i nabave ambalaže s cijenama, da demo može pokazati trošak po boci.
-- Traži tablicu podrum_troskovi (20261203190000_podrum_troskovi.sql). Predložak koji već ima troškove se preskače.
-- Postojeće demo kopije se ne mijenjaju; nove kopije nasljeđuju ove podatke.

-- Vinarija Suhozid · iznosi u EUR
do $$
declare v uuid := '2939cfab-3e63-489a-87b0-101d05538e87';
begin
  if not exists (select 1 from podrum_vinarije where id = v) or exists (select 1 from podrum_troskovi where vinarija_id = v) then return; end if;
  perform set_config('podrum.rpc', '1', true); -- bez zapisa u dnevnik promjena, kao i ostatak predloška
  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select v, (select id from podrum_vina w where w.vinarija_id = v and w.naziv = x.vino and w.godiste = x.godiste limit 1), x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, make_date(least(x.godiste, 2026), 11, 15), null, 'Uvoz'
  from (values
    ('Pošip'::text, 2026, 'grozdje', 'Vlastito grožđe, Čara', 10100::numeric, 'kg'::text, 0.9::numeric, 9090),
    ('Rukatac', 2026, 'grozdje', 'Vlastito grožđe, Smokvica', 3900, 'kg', 0.8, 3120),
    ('Plavac mali', 2026, 'grozdje', 'Kupljeno grožđe, OPG Marević (primjer)', 2600, 'kg', 1.3, 3380),
    ('Plavac mali', 2026, 'grozdje', 'Vlastito grožđe, Postup i Ponikve', 7200, 'kg', 1, 7200),
    ('Opolo', 2026, 'grozdje', 'Vlastito grožđe, Ponikve', 2500, 'kg', 1, 2500),
    (null, 2026, 'rad', 'Rad u podrumu', 1200, 'h', 9, 10800),
    (null, 2026, 'rezije', 'Struja i voda', null, null, null, 3400),
    (null, 2026, 'sredstva', 'Enološka sredstva', null, null, null, 1900),
    (null, 2026, 'oprema', 'Amortizacija opreme', null, null, null, 4000),
    ('Plavac mali', 2025, 'grozdje', 'Vlastito grožđe', 6400, 'kg', 1, 6400),
    ('Pošip sur lie', 2025, 'grozdje', 'Vlastito grožđe', 1300, 'kg', 0.9, 1170),
    (null, 2025, 'rezije', 'Rad i režije, udio u 2026.', null, null, null, 5200),
    ('Plavac mali barrique', 2024, 'grozdje', 'Vlastito grožđe', 3900, 'kg', 1, 3900),
    ('Plavac mali barrique', 2024, 'oprema', 'Barrique bačve, udio', null, null, null, 1800),
    (null, 2024, 'rezije', 'Rad i režije, udio u 2026.', null, null, null, 3000)
  ) x(vino, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos);
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, ime)
  select v, m.id, date '2026-07-15', x.kolicina, 'nabava', x.cijena, 'Uvoz'
  from (values
    ('Boca 0,75 L (bordo)', 12000, 0.42),
    ('Boca 1,5 L (magnum)', 200, 1.1),
    ('Čep prirodni pluto', 12000, 0.28),
    ('Kapica (termoskupljajuća)', 12000, 0.05),
    ('Etiketa prednja', 12000, 0.12),
    ('Kontraetiketa', 12000, 0.06),
    ('Karton 6 × 0,75 L', 2000, 0.6)
  ) x(naziv, kolicina, cijena) join podrum_materijal m on m.vinarija_id = v and m.naziv = x.naziv
  where not exists (select 1 from podrum_materijal_kretanja k where k.materijal_id = m.id);
end $$;

-- Vinarija Tri Duda · iznosi u RSD
do $$
declare v uuid := '01be043e-5771-448a-982a-1e7950c4267d';
begin
  if not exists (select 1 from podrum_vinarije where id = v) or exists (select 1 from podrum_troskovi where vinarija_id = v) then return; end if;
  perform set_config('podrum.rpc', '1', true); -- bez zapisa u dnevnik promjena, kao i ostatak predloška
  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select v, (select id from podrum_vina w where w.vinarija_id = v and w.naziv = x.vino and w.godiste = x.godiste limit 1), x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, make_date(least(x.godiste, 2026), 11, 15), null, 'Uvoz'
  from (values
    ('Tamjanika'::text, 2026, 'grozdje', 'Sopstveno grožđe, Banja', 5800::numeric, 'kg'::text, 70::numeric, 406000),
    ('Smederevka', 2026, 'grozdje', 'Sopstveno grožđe, Jarmenovci', 4300, 'kg', 55, 236500),
    ('Morava', 2026, 'grozdje', 'Kupljeno grožđe, PG Jovanović (primer)', 3700, 'kg', 75, 277500),
    ('Roze od Prokupca', 2026, 'grozdje', 'Sopstveno grožđe, Lipovac', 2600, 'kg', 80, 208000),
    ('Prokupac', 2026, 'grozdje', 'Kupljeno grožđe, PG Milošević (primer)', 2400, 'kg', 95, 228000),
    ('Prokupac', 2026, 'grozdje', 'Sopstveno grožđe, Vinča i Lipovac', 9100, 'kg', 80, 728000),
    (null, 2026, 'rad', 'Rad u podrumu', 1200, 'h', 650, 780000),
    (null, 2026, 'rezije', 'Struja i voda', null, null, null, 380000),
    (null, 2026, 'sredstva', 'Enološka sredstva', null, null, null, 210000),
    (null, 2026, 'oprema', 'Amortizacija opreme', null, null, null, 450000),
    ('Prokupac', 2025, 'grozdje', 'Sopstveno grožđe', 6300, 'kg', 80, 504000),
    (null, 2025, 'rezije', 'Rad i režije, udeo u 2026.', null, null, null, 600000),
    ('Prokupac barik', 2024, 'grozdje', 'Sopstveno grožđe', 3900, 'kg', 80, 312000),
    ('Prokupac barik', 2024, 'oprema', 'Barik burad, udeo', null, null, null, 210000),
    (null, 2024, 'rezije', 'Rad i režije, udeo u 2026.', null, null, null, 350000)
  ) x(vino, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos);
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, ime)
  select v, m.id, date '2026-07-15', x.kolicina, 'nabava', x.cijena, 'Uvoz'
  from (values
    ('Flaša 0,75 L (bordo)', 12000, 49),
    ('Flaša 1,5 L (magnum)', 200, 130),
    ('Čep od prirodne plute', 12000, 33),
    ('Kapica (termoskupljajuća)', 12000, 6),
    ('Etiketa prednja', 12000, 14),
    ('Kontraetiketa', 12000, 7),
    ('Kutija 6 × 0,75 L', 2000, 70)
  ) x(naziv, kolicina, cijena) join podrum_materijal m on m.vinarija_id = v and m.naziv = x.naziv
  where not exists (select 1 from podrum_materijal_kretanja k where k.materijal_id = m.id);
end $$;

-- Klet Pod Murvo · iznosi u EUR
do $$
declare v uuid := 'f307e41a-50b3-4e8f-a619-edfd77353e17';
begin
  if not exists (select 1 from podrum_vinarije where id = v) or exists (select 1 from podrum_troskovi where vinarija_id = v) then return; end if;
  perform set_config('podrum.rpc', '1', true); -- bez zapisa u dnevnik promjena, kao i ostatak predloška
  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select v, (select id from podrum_vina w where w.vinarija_id = v and w.naziv = x.vino and w.godiste = x.godiste limit 1), x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, make_date(least(x.godiste, 2026), 11, 15), null, 'Uvoz'
  from (values
    ('Rebula'::text, 2026, 'grozdje', 'Kupljeno grozdje, Kmetija Simčič (primer)', 2200::numeric, 'kg'::text, 1.1::numeric, 2420),
    ('Rebula', 2026, 'grozdje', 'Lastno grozdje, Medana in Višnjevik', 10500, 'kg', 1, 10500),
    ('Sauvignonasse', 2026, 'grozdje', 'Lastno grozdje, Šmartno', 3800, 'kg', 1.1, 4180),
    ('Rosé', 2026, 'grozdje', 'Lastno grozdje, Kozana', 2400, 'kg', 1.1, 2640),
    ('Merlot', 2026, 'grozdje', 'Lastno grozdje, Kozana', 4900, 'kg', 1.1, 5390),
    (null, 2026, 'rad', 'Delo v kleti', 1200, 'h', 11, 13200),
    (null, 2026, 'rezije', 'Elektrika in voda', null, null, null, 3800),
    (null, 2026, 'sredstva', 'Enološka sredstva', null, null, null, 2100),
    (null, 2026, 'oprema', 'Amortizacija opreme', null, null, null, 4500),
    ('Rebula macerirana', 2025, 'grozdje', 'Lastno grozdje', 3100, 'kg', 1, 3100),
    ('Merlot', 2025, 'grozdje', 'Lastno grozdje', 6300, 'kg', 1.1, 6930),
    (null, 2025, 'rezije', 'Delo in stroški, delež v 2026', null, null, null, 6000),
    ('Merlot barrique', 2024, 'grozdje', 'Lastno grozdje', 1900, 'kg', 1.1, 2090),
    ('Merlot barrique', 2024, 'oprema', 'Barrique sodi, delež', null, null, null, 1800),
    (null, 2024, 'rezije', 'Delo in stroški, delež v 2026', null, null, null, 2000)
  ) x(vino, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos);
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, ime)
  select v, m.id, date '2026-07-15', x.kolicina, 'nabava', x.cijena, 'Uvoz'
  from (values
    ('Steklenica 0,75 L (bordo)', 12000, 0.45),
    ('Steklenica 1,5 L (magnum)', 200, 1.2),
    ('Zamašek naravna pluta', 12000, 0.3),
    ('Kapica (termokrčljiva)', 12000, 0.05),
    ('Etiketa sprednja', 12000, 0.13),
    ('Hrbtna etiketa', 12000, 0.07),
    ('Karton 6 × 0,75 L', 2000, 0.65)
  ) x(naziv, kolicina, cijena) join podrum_materijal m on m.vinarija_id = v and m.naziv = x.naziv
  where not exists (select 1 from podrum_materijal_kretanja k where k.materijal_id = m.id);
end $$;

-- Vinarija Stari Grm · iznosi u EUR
do $$
declare v uuid := '3254edd8-cf2e-4517-a839-e8275027e796';
begin
  if not exists (select 1 from podrum_vinarije where id = v) or exists (select 1 from podrum_troskovi where vinarija_id = v) then return; end if;
  perform set_config('podrum.rpc', '1', true); -- bez zapisa u dnevnik promjena, kao i ostatak predloška
  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select v, (select id from podrum_vina w where w.vinarija_id = v and w.naziv = x.vino and w.godiste = x.godiste limit 1), x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, make_date(least(x.godiste, 2026), 11, 15), null, 'Uvoz'
  from (values
    ('Graševina'::text, 2026, 'grozdje', 'Vlastito grožđe', 8100::numeric, 'kg'::text, 0.75::numeric, 6075),
    ('Chardonnay', 2026, 'grozdje', 'Vlastito grožđe', 3000, 'kg', 0.9, 2700),
    ('Baza za pjenušac', 2026, 'grozdje', 'Vlastito grožđe, Chardonnay', 1600, 'kg', 0.9, 1440),
    ('Malvazija', 2026, 'grozdje', 'Vlastito grožđe', 4800, 'kg', 0.9, 4320),
    ('Merlot', 2026, 'grozdje', 'Vlastito grožđe', 6000, 'kg', 0.9, 5400),
    ('Rosé', 2026, 'grozdje', 'Vlastito grožđe, Merlot', 1800, 'kg', 0.9, 1620),
    (null, 2026, 'rad', 'Rad u podrumu', 1300, 'h', 9, 11700),
    (null, 2026, 'rezije', 'Struja i voda', null, null, null, 3600),
    (null, 2026, 'sredstva', 'Enološka sredstva', null, null, null, 2000),
    (null, 2026, 'oprema', 'Amortizacija opreme', null, null, null, 4200),
    ('Merlot', 2025, 'grozdje', 'Vlastito grožđe', 6200, 'kg', 0.9, 5580),
    (null, 2025, 'rezije', 'Rad i režije, udio u 2026.', null, null, null, 4500),
    ('Cabernet Sauvignon', 2024, 'grozdje', 'Vlastito grožđe', 2500, 'kg', 1, 2500),
    ('Cuvée crno', 2024, 'grozdje', 'Vlastito grožđe', 5000, 'kg', 0.9, 4500),
    ('Cabernet Sauvignon', 2024, 'oprema', 'Barrique bačve, udio', null, null, null, 2400),
    (null, 2024, 'rezije', 'Rad i režije, udio u 2026.', null, null, null, 4000)
  ) x(vino, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos);
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, ime)
  select v, m.id, date '2026-07-15', x.kolicina, 'nabava', x.cijena, 'Uvoz'
  from (values
    ('Boca 0,75 L (bordo)', 12000, 0.42),
    ('Boca 1,5 L (magnum)', 200, 1.1),
    ('Čep prirodni pluto', 12000, 0.28),
    ('Kapica (termoskupljajuća)', 12000, 0.05),
    ('Etiketa prednja', 12000, 0.12),
    ('Kontraetiketa', 12000, 0.06),
    ('Karton 6 × 0,75 L', 2000, 0.6)
  ) x(naziv, kolicina, cijena) join podrum_materijal m on m.vinarija_id = v and m.naziv = x.naziv
  where not exists (select 1 from podrum_materijal_kretanja k where k.materijal_id = m.id);
end $$;
