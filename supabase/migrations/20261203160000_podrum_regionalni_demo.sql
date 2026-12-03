-- GENERIRANO iz lib/predlosci.ts (npm run demo:sql). Ne uređuj ručno: promijeni predložak pa generiraj ponovo.
-- Regionalni demo predlošci: Vinarija Suhozid (hr), Vinarija Tri Duda (rs), Klet Pod Murvo (si).
-- Što radi: dodaje 3 nova retka u podrum_vinarije (je_demo = true, bez članova) s posudama, vinima, berbom i analizama.
-- Što NE radi: ne mijenja sheme, funkcije, postojeće vinarije ni postojeće demo kopije. Postojeća funkcija
-- podrum_demo_kopija(p_token) već otvara zasebnu kopiju po predlošku, pa nova funkcija nije potrebna.

-- Vinarija Suhozid (Pelješac, Dalmacija) · tržište hr · iznosi u EUR
do $$
declare v uuid := '2939cfab-3e63-489a-87b0-101d05538e87'; op uuid;
begin
  if exists (select 1 from podrum_vinarije where id = v) then raise notice 'Predložak hr već postoji, preskačem.'; return; end if;
  perform set_config('podrum.rpc', '1', true); -- dopušta upis stanja posuda mimo podrum_operacija, kao podrum__kopiraj
  insert into podrum_vinarije(id, naziv, je_demo, demo_token, pretplata, podaci) values (v, 'Vinarija Suhozid', true, 'e20fc8a3beeb2cafda667f83', 'besplatno', '{"trziste":"hr","valuta":"EUR"}'::jsonb);
  insert into podrum_prostorije(id, vinarija_id, naziv, redoslijed) values
    ('d9c305f9-d951-5fbf-ad80-66b8db73e93e', v, 'Inox hala', 1),
    ('2e3670d3-c749-5c6a-aa30-fd4578e2a68b', v, 'Betonski tankovi', 2),
    ('609edc7c-7e9a-5b1b-ae7b-8b5442287d25', v, 'Barrique podrum', 3);
  insert into podrum_vina(id, vinarija_id, naziv, godiste, vrsta, boja, tip) values
    ('ba8e863f-ae79-55b2-a4af-476864ea44df', v, 'Pošip', 2026, 'vino', '#e3c75a', 'bijelo'),
    ('bd19967d-b716-5a51-a945-ee6bed52b066', v, 'Pošip sur lie', 2025, 'vino', '#d9b23a', 'bijelo'),
    ('f94db9ad-716c-580d-ac97-32b0666c11be', v, 'Rukatac', 2026, 'vino', '#efd77e', 'bijelo'),
    ('9a0e6f2d-38a9-5a7a-a115-20578970b9bd', v, 'Opolo', 2026, 'vino', '#e98aa0', 'ruzicasto'),
    ('aeb6c942-a095-5776-afb7-ca08bd1b6e7a', v, 'Plavac mali', 2026, 'vino', '#a3324f', 'crno'),
    ('8530d57c-a854-5982-aaf5-fd043521afe8', v, 'Plavac mali', 2025, 'vino', '#7a1f3d', 'crno'),
    ('502cf524-9aa6-5ec0-a61a-f5e3bc88e859', v, 'Plavac mali barrique', 2024, 'vino', '#4b1a3a', 'crno');
  insert into podrum_posude(id, vinarija_id, prostorija_id, oznaka, vrsta, materijal, litraza, vino_id, litara, status, proizvodjac, paljenje, hrast, godina, redoslijed) values
    ('85aca94e-a234-59ec-acde-366f5f8af39e', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T1', 'tank', 'inox', 5000, 'ba8e863f-ae79-55b2-a4af-476864ea44df', 4800, 'ok', null, null, null, null, 1),
    ('6135b4eb-717a-5f79-aee3-7bbcceacc4ea', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T2', 'tank', 'inox', 5000, 'ba8e863f-ae79-55b2-a4af-476864ea44df', 3100, 'ok', null, null, null, null, 2),
    ('f1704f68-4f56-5ef0-a950-24987d9ad377', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T3', 'tank', 'inox', 3000, 'ba8e863f-ae79-55b2-a4af-476864ea44df', 2400, 'ok', null, null, null, null, 3),
    ('e39ecd81-2f7b-5d1f-ad1e-20c52750e237', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T4', 'tank', 'inox', 3000, 'f94db9ad-716c-580d-ac97-32b0666c11be', 2750, 'ok', null, null, null, null, 4),
    ('eafb7320-ff07-5a48-a939-d70b13e1cac8', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T5', 'tank', 'inox', 2000, '9a0e6f2d-38a9-5a7a-a115-20578970b9bd', 1850, 'ok', null, null, null, null, 5),
    ('c0804cea-ef29-5a4f-a80a-7d4025ee36d2', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T6', 'tank', 'inox', 5000, 'aeb6c942-a095-5776-afb7-ca08bd1b6e7a', 4600, 'ok', null, null, null, null, 6),
    ('5e604ab0-d662-5f20-aae9-572d9bef906f', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T7', 'tank', 'inox', 3000, null, 0, 'ok', null, null, null, null, 7),
    ('38c9dc12-d89e-57be-a4eb-ed3de48b7d44', v, 'd9c305f9-d951-5fbf-ad80-66b8db73e93e', 'T8', 'tank', 'inox', 1000, 'bd19967d-b716-5a51-a945-ee6bed52b066', null, 'ok', null, null, null, null, 8),
    ('635b4132-4233-5805-a4bc-5d8ff80003fc', v, '2e3670d3-c749-5c6a-aa30-fd4578e2a68b', 'B1', 'tank', 'beton', 2500, '8530d57c-a854-5982-aaf5-fd043521afe8', 2350, 'ok', null, null, null, null, 9),
    ('6d01bc32-2dd2-5d5b-a3b1-97ec5277588c', v, '2e3670d3-c749-5c6a-aa30-fd4578e2a68b', 'B2', 'tank', 'beton', 2500, 'aeb6c942-a095-5776-afb7-ca08bd1b6e7a', 1200, 'ok', null, null, null, null, 10),
    ('da0fdcd5-bf6e-5edd-a0a6-d8a9f4d133aa', v, '2e3670d3-c749-5c6a-aa30-fd4578e2a68b', 'J1', 'tank', 'jaje', 900, 'bd19967d-b716-5a51-a945-ee6bed52b066', 850, 'ok', null, null, null, null, 11),
    ('18f333d5-a9ef-52a5-a5c9-77d1429dd308', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', 'V1', 'tank', 'drvo', 1500, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 1400, 'ok', null, null, null, null, 12),
    ('24bcc7b7-6aba-5bf9-aa14-8903a33fb5f7', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '1', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Radoux', 'M+', 'S', 2020, 13),
    ('3e3c80f9-7887-5711-a8d6-1ce88f50b21a', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '2', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Nadalié', 'ML', 'A', 2021, 14),
    ('fe97c1cb-1785-5d4b-ac0e-a41a646b8299', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '3', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Taransaud', 'MT', 'F', 2022, 15),
    ('ec3fbed5-2b86-5fde-a43f-b36e883513c5', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '4', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2023, 16),
    ('46efee79-a817-5ada-adb4-a90e82d4ea5f', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '5', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Radoux', 'M+', 'S', 2024, 17),
    ('522a36b6-a0b1-5cbd-a771-6b3a922c05ff', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '6', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Nadalié', 'ML', 'A', 2020, 18),
    ('bf071cda-212f-57bd-a84a-2aa84ef8aa83', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '7', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Taransaud', 'MT', 'F', 2021, 19),
    ('75dd25f3-c2a4-5b41-a91c-a6843919565e', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '8', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2022, 20),
    ('f82759ea-e3e5-5a66-a8f7-a966e6be9964', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '9', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Radoux', 'M+', 'S', 2023, 21),
    ('b0579fd2-dab3-51c0-afc5-04c518c68199', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '10', 'bacva', 'barrique', 225, '8530d57c-a854-5982-aaf5-fd043521afe8', 225, 'ok', 'Nadalié', 'ML', 'A', 2024, 22),
    ('af10e045-e6df-59ef-a7af-69da392352de', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '11', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Taransaud', 'MT', 'F', 2020, 23),
    ('ca32a38a-cc82-56f9-a052-feed637e5977', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '12', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2021, 24),
    ('88baf97c-fc1f-5aa6-aa7b-fa1c75a543e1', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '13', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Radoux', 'M+', 'S', 2022, 25),
    ('a400226f-d011-50c9-a1a3-914418d2f0bc', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '14', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Nadalié', 'ML', 'A', 2023, 26),
    ('d432a571-ba86-5dde-a149-5ce72f1f2ba9', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '15', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Taransaud', 'MT', 'F', 2024, 27),
    ('0ac9208e-ce5f-5e52-a2d2-a24bf428e5d8', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '16', 'bacva', 'barrique', 225, '502cf524-9aa6-5ec0-a61a-f5e3bc88e859', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2020, 28),
    ('17afc6f0-28e5-5417-a610-79e82e0ab973', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '17', 'bacva', 'barrique', 225, null, 0, 'ok', 'Radoux', 'M+', 'S', 2021, 29),
    ('cdb515ff-74d6-5eae-a639-fe4ce052860c', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '18', 'bacva', 'barrique', 225, null, 0, 'reparirana', 'Nadalié', 'ML', 'A', 2022, 30),
    ('077f45fc-463c-5768-a3a1-f67ebb26034f', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '19', 'bacva', 'barrique', 225, null, 0, 'brett', 'Taransaud', 'MT', 'F', 2023, 31),
    ('888c29e0-c344-5b14-a41b-e9e99ca47360', v, '609edc7c-7e9a-5b1b-ae7b-8b5442287d25', '20', 'bacva', 'barrique', 225, null, 0, 'otpis', 'Seguin Moreau', 'M', 'F', 2024, 32);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, ime) values (v, current_date, 'uvoz', 'Početno stanje demo podruma', 'Uvoz') returning id into op;
  insert into podrum_stavke(vinarija_id, operacija_id, posuda_id, vino_prije, litara_prije, vino_poslije, litara_poslije)
    select v, op, p.id, null, 0, p.vino_id, p.litara from podrum_posude p where p.vinarija_id = v and (p.vino_id is not null or coalesce(p.litara, 0) <> 0);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, vino_id, ime) values
    (v, '2026-08-25', 'biljeska', 'T1: inokulacija kvascem + hranjivo za kvasce', 'ba8e863f-ae79-55b2-a4af-476864ea44df', 'Enolog'),
    (v, '2026-09-20', 'biljeska', 'T6: potapanje klobuka 2 × dnevno, 26 °C', 'aeb6c942-a095-5776-afb7-ca08bd1b6e7a', 'Podrumar'),
    (v, '2026-11-05', 'biljeska', 'B1 → barrique 1–10: pretakanje 2.250 L, gubitak 15 L', '8530d57c-a854-5982-aaf5-fd043521afe8', 'Podrumar'),
    (v, '2026-11-28', 'biljeska', 'T3: hladna stabilizacija, −4 °C, 10 dana', 'ba8e863f-ae79-55b2-a4af-476864ea44df', 'Enolog');
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('1a6ddfc6-2b64-56d6-afaa-e1bbca930133', v, '2026-08-24', 'analiza', 'Pošip: analiza mošta', 'ba8e863f-ae79-55b2-a4af-476864ea44df', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, babo, uk_kiselina, ph, yan) values (v, '1a6ddfc6-2b64-56d6-afaa-e1bbca930133', 'ba8e863f-ae79-55b2-a4af-476864ea44df', '2026-08-24', 'vlastito', null, 'Mošt, tabla Čara', 19.5, 6.4, 3.32, 170);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('8b9fe6cb-c8e7-51ea-a011-d56380d7e329', v, '2026-10-18', 'analiza', 'Pošip: analiza iz laboratorija', 'ba8e863f-ae79-55b2-a4af-476864ea44df', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, '8b9fe6cb-c8e7-51ea-a011-d56380d7e329', 'ba8e863f-ae79-55b2-a4af-476864ea44df', '2026-10-18', 'laboratorij', 'Vanjski laboratorij, izvještaj 1042/26', null, 13.4, 1.6, 5.9, 3.38, 0.38, 24, 88);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('860df67c-0998-5c59-a851-c95f0cbf2af8', v, '2026-11-20', 'analiza', 'Plavac mali 2025: analiza iz laboratorija', '8530d57c-a854-5982-aaf5-fd043521afe8', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, '860df67c-0998-5c59-a851-c95f0cbf2af8', '8530d57c-a854-5982-aaf5-fd043521afe8', '2026-11-20', 'laboratorij', 'Vanjski laboratorij, izvještaj 1188/26', null, 14.6, 2.4, 5.3, 3.66, 0.58, 27, 94);
  insert into podrum_sredstva(vinarija_id, naziv) values (v, 'Kalijev metabisulfit'), (v, 'Bentonit'), (v, 'Kvasac EC-1118'), (v, 'Hranjivo za kvasce'), (v, 'Enzim za bistrenje'), (v, 'Tanin');
  insert into podrum_parcele(id, vinarija_id, oznaka, sorta, povrsina_ha, broj_loza, vinogorje, lokacija) values
    ('4a66e524-303f-5798-aa74-a8ff3be24034', v, 'Postup', 'Plavac mali', 1.4, 7200, 'Pelješac', null),
    ('43f02b4a-d0de-570c-a6d5-0e3042e3a6d1', v, 'Ponikve', 'Plavac mali', 0.9, 4600, 'Pelješac', null),
    ('01bf5add-107c-5424-af04-ef215cc4acd2', v, 'Čara', 'Pošip', 1.6, 7000, 'Korčula', null),
    ('832e046d-b3ea-563b-adfe-00b19a34e89e', v, 'Smokvica', 'Rukatac', 0.5, 2300, 'Korčula', null);
  -- cijena_kg je u valuti predloška (EUR); aplikacija je ne preračunava
  insert into podrum_berba(vinarija_id, datum, parcela_id, sorta, kg, babo, porijeklo, dobavljac, cijena_kg, ime) values
    (v, '2026-08-24', '01bf5add-107c-5424-af04-ef215cc4acd2', 'Pošip', 5200, 19.5, 'vlastito', null, null, 'Prijem'),
    (v, '2026-08-26', '01bf5add-107c-5424-af04-ef215cc4acd2', 'Pošip', 4900, 20, 'vlastito', null, null, 'Prijem'),
    (v, '2026-08-29', '832e046d-b3ea-563b-adfe-00b19a34e89e', 'Rukatac', 3900, 18.5, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-10', null, 'Plavac mali', 2600, 21.5, 'kupljeno', 'OPG Marević (primjer)', 1.3, 'Prijem'),
    (v, '2026-09-14', '43f02b4a-d0de-570c-a6d5-0e3042e3a6d1', 'Plavac mali', 4100, 22, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-19', '4a66e524-303f-5798-aa74-a8ff3be24034', 'Plavac mali', 5600, 23.5, 'vlastito', null, null, 'Prijem');
  insert into podrum_materijal(vinarija_id, naziv, vrsta, format, boca_po_komadu, min_zaliha) values
    (v, 'Boca 0,75 L (bordo)', 'boca', 0.75, 1, 1000),
    (v, 'Boca 1,5 L (magnum)', 'boca', 1.5, 1, 50),
    (v, 'Čep prirodni pluto', 'cep', null, 1, 1000),
    (v, 'Kapica (termoskupljajuća)', 'kapica', null, 1, 1000),
    (v, 'Etiketa prednja', 'etiketa', null, 1, 1000),
    (v, 'Kontraetiketa', 'etiketa', null, 1, 1000),
    (v, 'Karton 6 × 0,75 L', 'karton', 0.75, 6, 100);
end $$;

-- Vinarija Tri Duda (Oplenac, Šumadija) · tržište rs · iznosi u RSD
do $$
declare v uuid := '01be043e-5771-448a-982a-1e7950c4267d'; op uuid;
begin
  if exists (select 1 from podrum_vinarije where id = v) then raise notice 'Predložak rs već postoji, preskačem.'; return; end if;
  perform set_config('podrum.rpc', '1', true); -- dopušta upis stanja posuda mimo podrum_operacija, kao podrum__kopiraj
  insert into podrum_vinarije(id, naziv, je_demo, demo_token, pretplata, podaci) values (v, 'Vinarija Tri Duda', true, 'f21c408f248efdc11356f0a2', 'besplatno', '{"trziste":"rs","valuta":"RSD"}'::jsonb);
  insert into podrum_prostorije(id, vinarija_id, naziv, redoslijed) values
    ('f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', v, 'Inoks hala', 1),
    ('f034c798-8c59-505e-a6de-bcc8bfe7725d', v, 'Betonski sudovi', 2),
    ('5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', v, 'Barik podrum', 3);
  insert into podrum_vina(id, vinarija_id, naziv, godiste, vrsta, boja, tip) values
    ('3faa97f8-c30c-51fe-aac5-0b43145bb99a', v, 'Tamjanika', 2026, 'vino', '#e3c75a', 'bijelo'),
    ('4c2e4863-c373-584c-ac52-7e6b7a20dacc', v, 'Smederevka', 2026, 'vino', '#efd77e', 'bijelo'),
    ('170aa37c-61e2-5ec1-ac1a-4b6caa1f3231', v, 'Morava', 2026, 'vino', '#d9b23a', 'bijelo'),
    ('e6e895c7-658a-5be2-accc-159721a5b2ec', v, 'Roze od Prokupca', 2026, 'vino', '#e98aa0', 'ruzicasto'),
    ('d6199891-3d0d-5030-a16c-e395a9830301', v, 'Prokupac', 2026, 'vino', '#a3324f', 'crno'),
    ('638e5470-1c19-5af7-a967-bbafb1e7fab2', v, 'Prokupac', 2025, 'vino', '#7a1f3d', 'crno'),
    ('7eb8ca14-1cec-5580-a0f3-3a51c0fda757', v, 'Prokupac barik', 2024, 'vino', '#4b1a3a', 'crno');
  insert into podrum_posude(id, vinarija_id, prostorija_id, oznaka, vrsta, materijal, litraza, vino_id, litara, status, proizvodjac, paljenje, hrast, godina, redoslijed) values
    ('d09be4d7-15bb-532e-a3d9-814e86dc68ec', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T1', 'tank', 'inox', 5000, '3faa97f8-c30c-51fe-aac5-0b43145bb99a', 4700, 'ok', null, null, null, null, 1),
    ('a0ace6fc-c420-5b4b-acf0-85bb550bcd56', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T2', 'tank', 'inox', 5000, '4c2e4863-c373-584c-ac52-7e6b7a20dacc', 3300, 'ok', null, null, null, null, 2),
    ('c0e75419-0aee-5085-aa2a-d664a5189d19', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T3', 'tank', 'inox', 3000, 'd6199891-3d0d-5030-a16c-e395a9830301', 2400, 'ok', null, null, null, null, 3),
    ('bdac8228-16da-534f-a497-1e93080f7d2e', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T4', 'tank', 'inox', 3000, '170aa37c-61e2-5ec1-ac1a-4b6caa1f3231', 2800, 'ok', null, null, null, null, 4),
    ('5142dec5-0695-592c-ac4d-886bdedc52f6', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T5', 'tank', 'inox', 2000, 'e6e895c7-658a-5be2-accc-159721a5b2ec', 1900, 'ok', null, null, null, null, 5),
    ('626488bc-083b-5fe8-a564-f184871085a8', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T6', 'tank', 'inox', 5000, 'd6199891-3d0d-5030-a16c-e395a9830301', 4500, 'ok', null, null, null, null, 6),
    ('a1f6e734-ba8b-52ef-a0a3-a93ae0aa9a00', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T7', 'tank', 'inox', 3000, null, 0, 'ok', null, null, null, null, 7),
    ('ec702ad3-4358-5423-a0ab-79fbb4428228', v, 'f8edcb67-a0a3-5d6b-a209-f48f8b2fb895', 'T8', 'tank', 'inox', 1000, '3faa97f8-c30c-51fe-aac5-0b43145bb99a', null, 'ok', null, null, null, null, 8),
    ('091d9592-6a6b-5de0-ace5-d1a3c2827f51', v, 'f034c798-8c59-505e-a6de-bcc8bfe7725d', 'B1', 'tank', 'beton', 2500, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 2300, 'ok', null, null, null, null, 9),
    ('90a31794-88c8-5fb6-a37e-c05fbf1907c2', v, 'f034c798-8c59-505e-a6de-bcc8bfe7725d', 'B2', 'tank', 'beton', 2500, 'd6199891-3d0d-5030-a16c-e395a9830301', 1100, 'ok', null, null, null, null, 10),
    ('1168a6cd-6716-5eb9-a8ae-bfe14abbc09e', v, 'f034c798-8c59-505e-a6de-bcc8bfe7725d', 'J1', 'tank', 'jaje', 900, '170aa37c-61e2-5ec1-ac1a-4b6caa1f3231', 860, 'ok', null, null, null, null, 11),
    ('c5ed567e-51b1-54ec-ac6b-c5190b80d08d', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', 'V1', 'tank', 'drvo', 1500, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 1450, 'ok', null, null, null, null, 12),
    ('453df3ff-0fb4-55c6-af0d-fb128233577a', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '1', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Radoux', 'M+', 'S', 2020, 13),
    ('4f5a371d-5f4f-54f8-a9e6-9a18422d0cbf', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '2', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Nadalié', 'ML', 'A', 2021, 14),
    ('a62863f9-79a2-5caf-a31b-7299f40f5090', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '3', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Taransaud', 'MT', 'F', 2022, 15),
    ('4d8b434a-498f-51c3-a901-9ca21a7f6ce7', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '4', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2023, 16),
    ('7c429710-3b58-5ba6-ae6d-659bb3ce1877', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '5', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Radoux', 'M+', 'S', 2024, 17),
    ('733a2c5d-8554-53d6-a39b-8d43a8be30f7', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '6', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Nadalié', 'ML', 'A', 2020, 18),
    ('5a27cc52-5136-5d8f-ab70-ab92a5dacf78', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '7', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Taransaud', 'MT', 'F', 2021, 19),
    ('49b0c972-16f1-5b10-a300-255f425afa4d', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '8', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2022, 20),
    ('5eeaff43-f02a-5b1b-a531-d892b55928b2', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '9', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Radoux', 'M+', 'S', 2023, 21),
    ('7b634816-1237-5281-a469-f27e9345c9bb', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '10', 'bacva', 'barrique', 225, '638e5470-1c19-5af7-a967-bbafb1e7fab2', 225, 'ok', 'Nadalié', 'ML', 'A', 2024, 22),
    ('e6108a0c-76f8-51e5-a38e-d85bf732f805', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '11', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Taransaud', 'MT', 'F', 2020, 23),
    ('f5528138-7d02-506d-ae3e-140c9933be7c', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '12', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2021, 24),
    ('e9a49454-6ec9-532d-a206-35c239989ef4', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '13', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Radoux', 'M+', 'S', 2022, 25),
    ('1b5b06b9-fe03-50c2-af20-5e59fccbdb57', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '14', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Nadalié', 'ML', 'A', 2023, 26),
    ('13982ed9-a95d-5722-a4bf-b766e368b170', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '15', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Taransaud', 'MT', 'F', 2024, 27),
    ('d800e550-f6e2-5cd4-aade-4a90ca3dad55', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '16', 'bacva', 'barrique', 225, '7eb8ca14-1cec-5580-a0f3-3a51c0fda757', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2020, 28),
    ('4184edce-494b-5c2c-a473-032c52942e90', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '17', 'bacva', 'barrique', 225, null, 0, 'ok', 'Radoux', 'M+', 'S', 2021, 29),
    ('bcafbee6-a2da-599c-a183-b7a104af2afb', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '18', 'bacva', 'barrique', 225, null, 0, 'reparirana', 'Nadalié', 'ML', 'A', 2022, 30),
    ('578c7041-fda7-55f6-aca4-39918216b880', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '19', 'bacva', 'barrique', 225, null, 0, 'brett', 'Taransaud', 'MT', 'F', 2023, 31),
    ('73e782d4-8121-5158-aded-08f908868d33', v, '5510a1b4-35bb-56cb-ae3f-fbff1122d4f4', '20', 'bacva', 'barrique', 225, null, 0, 'otpis', 'Seguin Moreau', 'M', 'F', 2024, 32);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, ime) values (v, current_date, 'uvoz', 'Početno stanje demo podruma', 'Uvoz') returning id into op;
  insert into podrum_stavke(vinarija_id, operacija_id, posuda_id, vino_prije, litara_prije, vino_poslije, litara_poslije)
    select v, op, p.id, null, 0, p.vino_id, p.litara from podrum_posude p where p.vinarija_id = v and (p.vino_id is not null or coalesce(p.litara, 0) <> 0);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, vino_id, ime) values
    (v, '2026-09-03', 'biljeska', 'T1: inokulacija kvascem + hrana za kvasce', '3faa97f8-c30c-51fe-aac5-0b43145bb99a', 'Enolog'),
    (v, '2026-09-27', 'biljeska', 'T6: potapanje klobuka 2 × dnevno, 25 °C', 'd6199891-3d0d-5030-a16c-e395a9830301', 'Podrumar'),
    (v, '2026-11-06', 'biljeska', 'B1 → barik 1–10: pretakanje 2.250 L, gubitak 15 L', '638e5470-1c19-5af7-a967-bbafb1e7fab2', 'Podrumar'),
    (v, '2026-11-27', 'biljeska', 'T5: hladna stabilizacija, −4 °C, 10 dana', 'e6e895c7-658a-5be2-accc-159721a5b2ec', 'Enolog');
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('79ef74f7-a2f9-5488-a9bb-f51e2fa4fbf1', v, '2026-09-02', 'analiza', 'Tamjanika: analiza šire', '3faa97f8-c30c-51fe-aac5-0b43145bb99a', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, babo, uk_kiselina, ph, yan) values (v, '79ef74f7-a2f9-5488-a9bb-f51e2fa4fbf1', '3faa97f8-c30c-51fe-aac5-0b43145bb99a', '2026-09-02', 'vlastito', null, 'Šira, parcela Banja', 19, 6.6, 3.3, 175);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('fd448e42-0b96-52ad-a10c-25a1905441a9', v, '2026-10-20', 'analiza', 'Tamjanika: analiza iz laboratorije', '3faa97f8-c30c-51fe-aac5-0b43145bb99a', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, 'fd448e42-0b96-52ad-a10c-25a1905441a9', '3faa97f8-c30c-51fe-aac5-0b43145bb99a', '2026-10-20', 'laboratorij', 'Spoljna laboratorija, izveštaj 1042/26', null, 12.8, 2.2, 6.1, 3.34, 0.36, 25, 90);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('4b05a840-8752-57ef-a646-a6d378a752f4', v, '2026-11-21', 'analiza', 'Prokupac 2025: analiza iz laboratorije', '638e5470-1c19-5af7-a967-bbafb1e7fab2', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, '4b05a840-8752-57ef-a646-a6d378a752f4', '638e5470-1c19-5af7-a967-bbafb1e7fab2', '2026-11-21', 'laboratorij', 'Spoljna laboratorija, izveštaj 1188/26', null, 13.6, 1.9, 5.7, 3.52, 0.52, 28, 92);
  insert into podrum_sredstva(vinarija_id, naziv) values (v, 'Kalijum-metabisulfit'), (v, 'Bentonit'), (v, 'Kvasac EC-1118'), (v, 'Hrana za kvasce'), (v, 'Enzim za bistrenje'), (v, 'Tanin');
  insert into podrum_parcele(id, vinarija_id, oznaka, sorta, povrsina_ha, broj_loza, vinogorje, lokacija) values
    ('6a0446c1-57ff-5005-ad0b-97e81b77ff22', v, 'Vinča', 'Prokupac', 1.8, 8100, 'Oplenačko vinogorje', null),
    ('96defe4a-4f43-5823-a86c-1dfa24740991', v, 'Lipovac', 'Prokupac', 1.1, 5000, 'Oplenačko vinogorje', null),
    ('22c9eeff-fb82-52ab-ac52-cf097c68a20d', v, 'Banja', 'Tamjanika', 1.2, 5400, 'Oplenačko vinogorje', null),
    ('24f0229e-882d-552e-ad81-fead9f53c88f', v, 'Jarmenovci', 'Smederevka', 0.7, 3100, 'Oplenačko vinogorje', null);
  -- cijena_kg je u valuti predloška (RSD); aplikacija je ne preračunava
  insert into podrum_berba(vinarija_id, datum, parcela_id, sorta, kg, babo, porijeklo, dobavljac, cijena_kg, ime) values
    (v, '2026-09-02', '22c9eeff-fb82-52ab-ac52-cf097c68a20d', 'Tamjanika', 5800, 19, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-06', '24f0229e-882d-552e-ad81-fead9f53c88f', 'Smederevka', 4300, 18, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-09', null, 'Morava', 3700, 19.5, 'kupljeno', 'PG Jovanović (primer)', 75, 'Prijem'),
    (v, '2026-09-22', '96defe4a-4f43-5823-a86c-1dfa24740991', 'Prokupac', 4800, 21, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-26', '6a0446c1-57ff-5005-ad0b-97e81b77ff22', 'Prokupac', 6900, 22, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-28', null, 'Prokupac', 2400, 21.5, 'kupljeno', 'PG Milošević (primer)', 95, 'Prijem');
  insert into podrum_materijal(vinarija_id, naziv, vrsta, format, boca_po_komadu, min_zaliha) values
    (v, 'Flaša 0,75 L (bordo)', 'boca', 0.75, 1, 1000),
    (v, 'Flaša 1,5 L (magnum)', 'boca', 1.5, 1, 50),
    (v, 'Čep od prirodne plute', 'cep', null, 1, 1000),
    (v, 'Kapica (termoskupljajuća)', 'kapica', null, 1, 1000),
    (v, 'Etiketa prednja', 'etiketa', null, 1, 1000),
    (v, 'Kontraetiketa', 'etiketa', null, 1, 1000),
    (v, 'Kutija 6 × 0,75 L', 'karton', 0.75, 6, 100);
end $$;

-- Klet Pod Murvo (Goriška brda) · tržište si · iznosi u EUR
do $$
declare v uuid := 'f307e41a-50b3-4e8f-a619-edfd77353e17'; op uuid;
begin
  if exists (select 1 from podrum_vinarije where id = v) then raise notice 'Predložak si već postoji, preskačem.'; return; end if;
  perform set_config('podrum.rpc', '1', true); -- dopušta upis stanja posuda mimo podrum_operacija, kao podrum__kopiraj
  insert into podrum_vinarije(id, naziv, je_demo, demo_token, pretplata, podaci) values (v, 'Klet Pod Murvo', true, '32ac2736c035d062f64bbb57', 'besplatno', '{"trziste":"si","valuta":"EUR"}'::jsonb);
  insert into podrum_prostorije(id, vinarija_id, naziv, redoslijed) values
    ('98713c87-8769-5816-a004-13c03ef6ca80', v, 'Inox dvorana', 1),
    ('909ae956-0952-530c-adf8-3ff75869f007', v, 'Betonske posode', 2),
    ('1adca000-af95-5cb1-a370-d9194e0e812f', v, 'Barrique klet', 3);
  insert into podrum_vina(id, vinarija_id, naziv, godiste, vrsta, boja, tip) values
    ('b49257e1-54b7-5312-ab71-214f8bbaa7ed', v, 'Rebula', 2026, 'vino', '#e3c75a', 'bijelo'),
    ('00c419a7-5eaa-5f17-a310-7e89f6fd2a04', v, 'Rebula macerirana', 2025, 'vino', '#e2853f', 'bijelo'),
    ('9665fd39-145d-5302-a0ec-84d1b255882d', v, 'Sauvignonasse', 2026, 'vino', '#efd77e', 'bijelo'),
    ('a6ac89a9-95e8-5cfa-a415-0e5a12590657', v, 'Rosé', 2026, 'vino', '#e98aa0', 'ruzicasto'),
    ('30e4256d-3bb3-55cb-a67d-78098bccb493', v, 'Merlot', 2026, 'vino', '#a3324f', 'crno'),
    ('0d91f224-bb24-53f3-ab0f-22fcfef721cc', v, 'Merlot', 2025, 'vino', '#7a1f3d', 'crno'),
    ('1e8f0682-27b1-58bf-aab4-dcd0cac9466a', v, 'Merlot barrique', 2024, 'vino', '#4b1a3a', 'crno');
  insert into podrum_posude(id, vinarija_id, prostorija_id, oznaka, vrsta, materijal, litraza, vino_id, litara, status, proizvodjac, paljenje, hrast, godina, redoslijed) values
    ('52f7976c-d4ae-5344-a9f4-bc5b796515ee', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T1', 'tank', 'inox', 5000, 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 4800, 'ok', null, null, null, null, 1),
    ('fc3f747a-0f02-5d59-af7f-0ae22c4b91bc', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T2', 'tank', 'inox', 5000, 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 3000, 'ok', null, null, null, null, 2),
    ('707d4d18-b383-5207-a172-5892c6b9b831', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T3', 'tank', 'inox', 3000, 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 2400, 'ok', null, null, null, null, 3),
    ('5d6017f8-3d6b-5bd6-a5cb-80be300a7f32', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T4', 'tank', 'inox', 3000, '9665fd39-145d-5302-a0ec-84d1b255882d', 2700, 'ok', null, null, null, null, 4),
    ('a391820d-ccf4-5bcb-aefc-288345858ac5', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T5', 'tank', 'inox', 2000, 'a6ac89a9-95e8-5cfa-a415-0e5a12590657', 1800, 'ok', null, null, null, null, 5),
    ('b5d46672-02dc-5410-a0c2-34d844b48f29', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T6', 'tank', 'inox', 5000, '30e4256d-3bb3-55cb-a67d-78098bccb493', 4600, 'ok', null, null, null, null, 6),
    ('74dc024a-53de-5d8d-a5a6-4c31cb9ab79d', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T7', 'tank', 'inox', 3000, null, 0, 'ok', null, null, null, null, 7),
    ('2ee12734-e506-54a9-ad6b-9cdf4a692611', v, '98713c87-8769-5816-a004-13c03ef6ca80', 'T8', 'tank', 'inox', 1000, '9665fd39-145d-5302-a0ec-84d1b255882d', null, 'ok', null, null, null, null, 8),
    ('7c49e7ca-155c-5e11-a6dc-04226ae2fbcb', v, '909ae956-0952-530c-adf8-3ff75869f007', 'B1', 'tank', 'beton', 2500, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 2350, 'ok', null, null, null, null, 9),
    ('d18a2fb7-2e0f-5611-aac2-6ea1905b57d3', v, '909ae956-0952-530c-adf8-3ff75869f007', 'B2', 'tank', 'beton', 2500, '30e4256d-3bb3-55cb-a67d-78098bccb493', 1250, 'ok', null, null, null, null, 10),
    ('b4a17923-8dad-5165-ac6d-1167d565ac96', v, '909ae956-0952-530c-adf8-3ff75869f007', 'J1', 'tank', 'jaje', 900, '00c419a7-5eaa-5f17-a310-7e89f6fd2a04', 870, 'ok', null, null, null, null, 11),
    ('39dda6fb-2193-54a2-a83c-be185e6e9924', v, '1adca000-af95-5cb1-a370-d9194e0e812f', 'V1', 'tank', 'drvo', 1500, '00c419a7-5eaa-5f17-a310-7e89f6fd2a04', 1400, 'ok', null, null, null, null, 12),
    ('3755c71f-1d25-5e8a-ac97-0493945e8f31', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '1', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Radoux', 'M+', 'S', 2020, 13),
    ('d8278c1d-0edd-5b1d-a51a-2fa9f5c8f938', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '2', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Nadalié', 'ML', 'A', 2021, 14),
    ('179c1597-83ce-5249-a32e-0d68e7ddf8f1', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '3', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Taransaud', 'MT', 'F', 2022, 15),
    ('9fd1a2f6-7369-5ac7-a053-99a13686cb9d', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '4', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2023, 16),
    ('4af2e50f-9a63-54f1-a9f1-f69ae43561e3', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '5', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Radoux', 'M+', 'S', 2024, 17),
    ('89b0cf34-479b-58b7-a3ea-4ffadb6f7a91', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '6', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Nadalié', 'ML', 'A', 2020, 18),
    ('69e5aa48-a7d8-5708-a5b8-7b82d917cc3b', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '7', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Taransaud', 'MT', 'F', 2021, 19),
    ('21453568-df73-5bf5-a7b9-af65e18338d4', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '8', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2022, 20),
    ('c06549b3-f8a8-5b83-a3d8-455c5473ab79', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '9', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Radoux', 'M+', 'S', 2023, 21),
    ('82a6bf8b-9afc-5dfa-acf3-e321c3f595f8', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '10', 'bacva', 'barrique', 225, '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 225, 'ok', 'Nadalié', 'ML', 'A', 2024, 22),
    ('b6761907-9c65-5da1-a925-969694487ac1', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '11', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Taransaud', 'MT', 'F', 2020, 23),
    ('829d58fc-86f6-558f-a6d0-800c64bdea8b', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '12', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2021, 24),
    ('36254b35-fb9a-56d3-acdc-f8ad25b163c9', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '13', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Radoux', 'M+', 'S', 2022, 25),
    ('223d8200-057f-5c45-a7cd-5e1bc85e0c20', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '14', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Nadalié', 'ML', 'A', 2023, 26),
    ('dc6665e0-fb63-5450-a988-83d4cbfbd440', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '15', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Taransaud', 'MT', 'F', 2024, 27),
    ('01dca614-c1a1-50ed-a037-40dfd67e4ab0', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '16', 'bacva', 'barrique', 225, '1e8f0682-27b1-58bf-aab4-dcd0cac9466a', 225, 'ok', 'Seguin Moreau', 'M', 'F', 2020, 28),
    ('e97751c2-8fb9-5366-a675-431d8f5c128c', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '17', 'bacva', 'barrique', 225, null, 0, 'ok', 'Radoux', 'M+', 'S', 2021, 29),
    ('84bb50c9-bd57-539e-adf8-da37679ccd0c', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '18', 'bacva', 'barrique', 225, null, 0, 'reparirana', 'Nadalié', 'ML', 'A', 2022, 30),
    ('687f6f48-16ba-5f6c-adb6-2f576d7deafc', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '19', 'bacva', 'barrique', 225, null, 0, 'brett', 'Taransaud', 'MT', 'F', 2023, 31),
    ('6e269486-253f-5abf-ae33-3db193595f70', v, '1adca000-af95-5cb1-a370-d9194e0e812f', '20', 'bacva', 'barrique', 225, null, 0, 'otpis', 'Seguin Moreau', 'M', 'F', 2024, 32);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, ime) values (v, current_date, 'uvoz', 'Početno stanje demo podruma', 'Uvoz') returning id into op;
  insert into podrum_stavke(vinarija_id, operacija_id, posuda_id, vino_prije, litara_prije, vino_poslije, litara_poslije)
    select v, op, p.id, null, 0, p.vino_id, p.litara from podrum_posude p where p.vinarija_id = v and (p.vino_id is not null or coalesce(p.litara, 0) <> 0);
  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, vino_id, ime) values
    (v, '2026-09-09', 'biljeska', 'T1: inokulacija s kvasovkami + hrana za kvasovke', 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 'Enolog'),
    (v, '2026-09-23', 'biljeska', 'T6: potapljanje klobuka 2 × dnevno, 25 °C', '30e4256d-3bb3-55cb-a67d-78098bccb493', 'Kletar'),
    (v, '2026-11-04', 'biljeska', 'B1 → barrique 1–10: pretok 2.250 L, izguba 15 L', '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 'Kletar'),
    (v, '2026-11-26', 'biljeska', 'T5: hladna stabilizacija, −4 °C, 10 dni', 'a6ac89a9-95e8-5cfa-a415-0e5a12590657', 'Enolog');
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('026b1309-07bc-5de5-a88b-913f43378e27', v, '2026-09-08', 'analiza', 'Rebula: analiza mošta', 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, babo, uk_kiselina, ph, yan) values (v, '026b1309-07bc-5de5-a88b-913f43378e27', 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', '2026-09-08', 'vlastito', null, 'Mošt, parcela Medana', 18.5, 6.9, 3.28, 165);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('5d0e29f6-692f-5f9a-a7e7-a0d6fe46415f', v, '2026-10-19', 'analiza', 'Rebula: analiza iz laboratorija', 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, '5d0e29f6-692f-5f9a-a7e7-a0d6fe46415f', 'b49257e1-54b7-5312-ab71-214f8bbaa7ed', '2026-10-19', 'laboratorij', 'Zunanji laboratorij, poročilo 1042/26', null, 12.9, 1.4, 6.2, 3.31, 0.35, 23, 86);
  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ('ac08fc33-ce8e-5fdf-aaf7-a5657ffd38d0', v, '2026-11-19', 'analiza', 'Merlot 2025: analiza iz laboratorija', '0d91f224-bb24-53f3-ab0f-22fcfef721cc', 'Enolog');
  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, alkohol, ostatak_secera, uk_kiselina, ph, hlapive, so2_slobodni, so2_ukupni) values (v, 'ac08fc33-ce8e-5fdf-aaf7-a5657ffd38d0', '0d91f224-bb24-53f3-ab0f-22fcfef721cc', '2026-11-19', 'laboratorij', 'Zunanji laboratorij, poročilo 1188/26', null, 14.1, 2, 5.5, 3.57, 0.54, 27, 95);
  insert into podrum_sredstva(vinarija_id, naziv) values (v, 'Kalijev metabisulfit'), (v, 'Bentonit'), (v, 'Kvasovke EC-1118'), (v, 'Hrana za kvasovke'), (v, 'Encim za bistrenje'), (v, 'Tanin');
  insert into podrum_parcele(id, vinarija_id, oznaka, sorta, povrsina_ha, broj_loza, vinogorje, lokacija) values
    ('b9f8788c-decb-51d7-a340-380815079034', v, 'Medana', 'Rebula', 1.5, 6800, 'Goriška brda', null),
    ('0f0a4c02-1a29-58c5-ad3a-7ec8ac4b6738', v, 'Višnjevik', 'Rebula', 0.9, 4100, 'Goriška brda', null),
    ('834b8e1f-2c94-5d04-a688-6da2a1d18bc2', v, 'Kozana', 'Merlot', 1.3, 5900, 'Goriška brda', null),
    ('b14a0b3d-0390-5833-a4df-7d3f84001deb', v, 'Šmartno', 'Sauvignonasse', 0.6, 2700, 'Goriška brda', null);
  -- cijena_kg je u valuti predloška (EUR); aplikacija je ne preračunava
  insert into podrum_berba(vinarija_id, datum, parcela_id, sorta, kg, babo, porijeklo, dobavljac, cijena_kg, ime) values
    (v, '2026-09-01', 'b14a0b3d-0390-5833-a4df-7d3f84001deb', 'Sauvignonasse', 3800, 19.5, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-08', 'b9f8788c-decb-51d7-a340-380815079034', 'Rebula', 6100, 18.5, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-10', '0f0a4c02-1a29-58c5-ad3a-7ec8ac4b6738', 'Rebula', 4400, 19, 'vlastito', null, null, 'Prijem'),
    (v, '2026-09-12', null, 'Rebula', 2200, 18.5, 'kupljeno', 'Kmetija Simčič (primer)', 1.1, 'Prijem'),
    (v, '2026-09-21', '834b8e1f-2c94-5d04-a688-6da2a1d18bc2', 'Merlot', 7300, 22, 'vlastito', null, null, 'Prijem');
  insert into podrum_materijal(vinarija_id, naziv, vrsta, format, boca_po_komadu, min_zaliha) values
    (v, 'Steklenica 0,75 L (bordo)', 'boca', 0.75, 1, 1000),
    (v, 'Steklenica 1,5 L (magnum)', 'boca', 1.5, 1, 50),
    (v, 'Zamašek naravna pluta', 'cep', null, 1, 1000),
    (v, 'Kapica (termokrčljiva)', 'kapica', null, 1, 1000),
    (v, 'Etiketa sprednja', 'etiketa', null, 1, 1000),
    (v, 'Hrbtna etiketa', 'etiketa', null, 1, 1000),
    (v, 'Karton 6 × 0,75 L', 'karton', 0.75, 6, 100);
end $$;
