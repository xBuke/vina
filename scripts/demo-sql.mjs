// Generira SQL kojim se regionalni demo predlošci upisuju u bazu, iz istog izvora iz kojeg ih crta naslovnica (lib/predlosci.ts).
//   npm run demo:sql        → provjeri predloške i upiši supabase/migrations/20261203160000_podrum_regionalni_demo.sql
//   npm run demo:provjera   → samo provjeri (i usporedi s već generiranom datotekom)
// SQL je idempotentan: predložak koji već postoji se ne dira. Postojeće vinarije i kopije se ne mijenjaju.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { PREDLOSCI, provjeriPredlozak } from "../lib/predlosci.ts";

const IZLAZ = new URL("../supabase/migrations/20261203160000_podrum_regionalni_demo.sql", import.meta.url);
const uuid = (s) => { const h = createHash("sha1").update("podrum-demo:" + s).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const q = (v) => (v == null ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const red = (...v) => `(${v.map(q).join(", ")})`;
const U = (s) => ({ toString: () => s }); // sirovi SQL izraz
const sirovo = (v) => (v && typeof v === "object" && v.toString !== Object.prototype.toString ? String(v) : q(v));
const redS = (...v) => `(${v.map(sirovo).join(", ")})`;

const greske = Object.values(PREDLOSCI).flatMap(provjeriPredlozak);
if (greske.length) { console.error("Predlošci nisu dosljedni:\n" + greske.join("\n")); process.exit(1); }

function predlozakSql(p) {
  const v = p.id, id = (vrsta, k) => uuid(`${p.kljuc}:${vrsta}:${k}`);
  const L = [];
  L.push(`-- ${p.naziv} (${p.mjesto}) · tržište ${p.kljuc} · iznosi u ${p.valuta}`);
  L.push(`do $$\ndeclare v uuid := ${q(v)}; op uuid;\nbegin`);
  L.push(`  if exists (select 1 from podrum_vinarije where id = v) then raise notice 'Predložak ${p.kljuc} već postoji, preskačem.'; return; end if;`);
  L.push(`  perform set_config('podrum.rpc', '1', true); -- dopušta upis stanja posuda mimo podrum_operacija, kao podrum__kopiraj`);
  L.push(`  insert into podrum_vinarije(id, naziv, je_demo, demo_token, pretplata, podaci) values (v, ${q(p.naziv)}, true, ${q(p.token)}, 'besplatno', ${q(JSON.stringify({ trziste: p.kljuc, valuta: p.valuta }))}::jsonb);`);
  L.push(`  insert into podrum_prostorije(id, vinarija_id, naziv, redoslijed) values\n    ${p.sobe.map((s, i) => redS(id("soba", s.k), U("v"), s.naziv, i + 1)).join(",\n    ")};`);
  L.push(`  insert into podrum_vina(id, vinarija_id, naziv, godiste, vrsta, boja, tip) values\n    ${p.vina.map((x) => redS(id("vino", x.k), U("v"), x.naziv, x.godiste, x.vrsta || "vino", x.boja, x.tip)).join(",\n    ")};`);
  L.push(`  insert into podrum_posude(id, vinarija_id, prostorija_id, oznaka, vrsta, materijal, litraza, vino_id, litara, status, proizvodjac, paljenje, hrast, godina, redoslijed) values\n    ${p.posude.map((x, i) => redS(id("posuda", x.vrsta + x.oznaka), U("v"), id("soba", x.soba), x.oznaka, x.vrsta, x.materijal, x.litraza, x.vino ? id("vino", x.vino) : null, x.litara, x.status || "ok", x.proizvodjac ?? null, x.paljenje ?? null, x.hrast ?? null, x.godina ?? null, i + 1)).join(",\n    ")};`);
  L.push(`  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, ime) values (v, current_date, 'uvoz', 'Početno stanje demo podruma', 'Uvoz') returning id into op;`);
  L.push(`  insert into podrum_stavke(vinarija_id, operacija_id, posuda_id, vino_prije, litara_prije, vino_poslije, litara_poslije)\n    select v, op, p.id, null, 0, p.vino_id, p.litara from podrum_posude p where p.vinarija_id = v and (p.vino_id is not null or coalesce(p.litara, 0) <> 0);`);
  if (p.biljeske.length) L.push(`  insert into podrum_operacije(vinarija_id, datum, vrsta, opis, vino_id, ime) values\n    ${p.biljeske.map((b) => redS(U("v"), b.datum, "biljeska", b.opis, id("vino", b.vino), b.ime)).join(",\n    ")};`);
  p.analize.forEach((a, i) => {
    const oid = id("analiza", i);
    L.push(`  insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, ime) values ${redS(oid, U("v"), a.datum, "analiza", a.opis, id("vino", a.vino), "Enolog")};`);
    const k = Object.keys(a.v);
    L.push(`  insert into podrum_analize(vinarija_id, operacija_id, vino_id, datum, izvor, laboratorij, napomena, ${k.join(", ")}) values ${redS(U("v"), oid, id("vino", a.vino), a.datum, a.izvor, a.laboratorij ?? null, a.napomena ?? null, ...k.map((x) => a.v[x]))};`);
  });
  if (p.sredstva.length) L.push(`  insert into podrum_sredstva(vinarija_id, naziv) values ${p.sredstva.map((s) => redS(U("v"), s)).join(", ")};`);
  if (p.parcele.length) L.push(`  insert into podrum_parcele(id, vinarija_id, oznaka, sorta, povrsina_ha, broj_loza, vinogorje, lokacija) values\n    ${p.parcele.map((x) => redS(id("parcela", x.oznaka), U("v"), x.oznaka, x.sorta, x.ha, x.loza, x.vinogorje ?? null, x.lokacija ?? null)).join(",\n    ")};`);
  if (p.berba.length) L.push(`  -- cijena_kg je u valuti predloška (${p.valuta}); aplikacija je ne preračunava\n  insert into podrum_berba(vinarija_id, datum, parcela_id, sorta, kg, babo, porijeklo, dobavljac, cijena_kg, ime) values\n    ${p.berba.map((b) => redS(U("v"), b.datum, b.parcela ? id("parcela", b.parcela) : null, b.sorta, b.kg, b.babo, b.kupljeno ? "kupljeno" : "vlastito", b.kupljeno?.dobavljac ?? null, b.kupljeno?.cijenaKg ?? null, "Prijem")).join(",\n    ")};`);
  if (p.materijal.length) L.push(`  insert into podrum_materijal(vinarija_id, naziv, vrsta, format, boca_po_komadu, min_zaliha) values\n    ${p.materijal.map((m) => redS(U("v"), m.naziv, m.vrsta, m.format ?? null, m.bocaPoKomadu ?? 1, m.min)).join(",\n    ")};`);
  L.push(`end $$;`);
  return L.join("\n");
}

const zaBazu = Object.values(PREDLOSCI).filter((p) => !p.uBazi);
const sql = `-- GENERIRANO iz lib/predlosci.ts (npm run demo:sql). Ne uređuj ručno: promijeni predložak pa generiraj ponovo.
-- Regionalni demo predlošci: ${zaBazu.map((p) => `${p.naziv} (${p.kljuc})`).join(", ")}.
-- Što radi: dodaje ${zaBazu.length} nova retka u podrum_vinarije (je_demo = true, bez članova) s posudama, vinima, berbom i analizama.
-- Što NE radi: ne mijenja sheme, funkcije, postojeće vinarije ni postojeće demo kopije. Postojeća funkcija
-- podrum_demo_kopija(p_token) već otvara zasebnu kopiju po predlošku, pa nova funkcija nije potrebna.

${zaBazu.map(predlozakSql).join("\n\n")}
`;

// Druga datoteka: troškovi i nabave ambalaže za SVE predloške (i za onaj koji je već bio u bazi).
// Vino i ambalaža traže se po nazivu, pa datoteka ne ovisi o tome kako su reci dobili id.
const IZLAZ2 = new URL("../supabase/migrations/20261203191000_podrum_demo_troskovi.sql", import.meta.url);
function troskoviSql(p) {
  const vino = (k) => p.vina.find((x) => x.k === k);
  const tr = p.troskovi.map((x, i) => { const w = x.vino ? vino(x.vino) : null; return `(${i === 0 ? `${q(w?.naziv ?? null)}::text` : q(w?.naziv ?? null)}, ${x.godiste}, ${q(x.vrsta)}, ${q(x.opis)}, ${i === 0 ? `${q(x.kolicina ?? null)}::numeric` : q(x.kolicina ?? null)}, ${i === 0 ? `${q(x.jedinica ?? null)}::text` : q(x.jedinica ?? null)}, ${i === 0 ? `${q(x.cijena ?? null)}::numeric` : q(x.cijena ?? null)}, ${x.iznos})`; });
  const nb = p.nabava.map((n) => `(${q(n.naziv)}, ${n.kolicina}, ${n.cijena})`);
  return `-- ${p.naziv} · iznosi u ${p.valuta}
do $$
declare v uuid := ${q(p.id)};
begin
  if not exists (select 1 from podrum_vinarije where id = v) or exists (select 1 from podrum_troskovi where vinarija_id = v) then return; end if;
  perform set_config('podrum.rpc', '1', true); -- bez zapisa u dnevnik promjena, kao i ostatak predloška
  insert into podrum_troskovi(vinarija_id, vino_id, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos, datum, user_id, ime)
  select v, (select id from podrum_vina w where w.vinarija_id = v and w.naziv = x.vino and w.godiste = x.godiste limit 1), x.godiste, x.vrsta, x.opis, x.kolicina, x.jedinica, x.cijena, x.iznos, make_date(least(x.godiste, 2026), 11, 15), null, 'Uvoz'
  from (values
    ${tr.join(",\n    ")}
  ) x(vino, godiste, vrsta, opis, kolicina, jedinica, cijena, iznos);
  insert into podrum_materijal_kretanja(vinarija_id, materijal_id, datum, kolicina, razlog, cijena, ime)
  select v, m.id, date '2026-07-15', x.kolicina, 'nabava', x.cijena, 'Uvoz'
  from (values
    ${nb.join(",\n    ")}
  ) x(naziv, kolicina, cijena) join podrum_materijal m on m.vinarija_id = v and m.naziv = x.naziv
  where not exists (select 1 from podrum_materijal_kretanja k where k.materijal_id = m.id);
end $$;`;
}
const sql2 = `-- GENERIRANO iz lib/predlosci.ts (npm run demo:sql). Ne uređuj ručno.
-- Demo predlošci dobivaju troškove proizvodnje i nabave ambalaže s cijenama, da demo može pokazati trošak po boci.
-- Traži tablicu podrum_troskovi (20261203190000_podrum_troskovi.sql). Predložak koji već ima troškove se preskače.
-- Postojeće demo kopije se ne mijenjaju; nove kopije nasljeđuju ove podatke.

${Object.values(PREDLOSCI).map(troskoviSql).join("\n\n")}
`;

if (process.argv.includes("--provjera")) {
  const isto2 = existsSync(IZLAZ2) && readFileSync(IZLAZ2, "utf8") === sql2;
  if (!isto2) { console.log("Migracija troškova NE odgovara predlošcima: pokreni npm run demo:sql."); process.exit(1); }
  const isto = existsSync(IZLAZ) && readFileSync(IZLAZ, "utf8") === sql;
  console.log(`Predlošci su dosljedni (${Object.keys(PREDLOSCI).length}). Migracija ${isto ? "odgovara predlošcima." : "NE odgovara predlošcima: pokreni npm run demo:sql."}`);
  process.exit(isto ? 0 : 1);
}
writeFileSync(IZLAZ, sql);
writeFileSync(IZLAZ2, sql2);
console.log(`Upisano ${zaBazu.length} predložaka u ${IZLAZ.pathname}`);
