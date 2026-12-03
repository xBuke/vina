// Demo predlošci: izmišljene vinarije po tržištu. Ovo je JEDINI izvor za
//  1) plan i sažetak na naslovnici (components/Landing.tsx) i
//  2) SQL kojim se predložak upisuje u bazu (npm run demo:sql → supabase/migrations/…).
// Zato ono što piše na naslovnici i ono što korisnik otvori u demu ne može biti različito.
// Datoteka ne uvozi ništa osim tipova, da je i skripta može učitati izravno.

import type { KljucPredloska, Valuta } from "./trzista";

export type PVino = { k: string; naziv: string; godiste: number; tip: "bijelo" | "ruzicasto" | "crno"; boja: string; vrsta?: string };
export type PPosuda = {
  oznaka: string; vrsta: "tank" | "bacva"; materijal: string; litraza: number | null; vino: string | null; litara: number | null; soba: string;
  status?: "ok" | "reparirana" | "brett" | "otpis"; proizvodjac?: string; hrast?: string; paljenje?: string; godina?: number; napomena?: string;
};
export type PParcela = { oznaka: string; sorta: string; ha: number; loza: number; vinogorje?: string; lokacija?: string };
export type PBerba = { datum: string; parcela: string | null; sorta: string; kg: number; babo: number; kupljeno?: { dobavljac: string; cijenaKg: number } };
export type PBiljeska = { datum: string; opis: string; vino: string; ime: string };
export type PAnaliza = { datum: string; opis: string; vino: string; izvor: "vlastito" | "laboratorij"; laboratorij?: string; napomena?: string; v: Partial<Record<"babo" | "ostatak_secera" | "uk_kiselina" | "ph" | "yan" | "alkohol" | "hlapive" | "so2_slobodni" | "so2_ukupni", number>> };
export type PMaterijal = { naziv: string; vrsta: "boca" | "cep" | "kapica" | "etiketa" | "karton" | "ostalo"; format?: number; bocaPoKomadu?: number; min: number };

/** Trošak proizvodnje. vino null = opći trošak godišta (dijeli se po litrama). Iznosi su u valuti predloška. */
export type PTrosak = { vino: string | null; godiste: number; vrsta: "grozdje" | "rad" | "sredstva" | "rezije" | "oprema" | "ostalo"; opis: string; iznos: number; kolicina?: number; jedinica?: string; cijena?: number };
/** Nabava ambalaže s cijenom po komadu; naziv mora postojati u popisu ambalaže. */
export type PNabava = { naziv: string; kolicina: number; cijena: number };

export type Predlozak = {
  kljuc: KljucPredloska;
  /** id retka predloška u podrum_vinarije; demo kopije ga nose u kopija_od */
  id: string;
  /** demo_token: s njim podrum_demo_kopija otvara ili vraća korisnikovu kopiju */
  token: string;
  naziv: string;
  mjesto: string;
  /** valuta u kojoj su UNESENI iznosi ovog predloška (cijena grožđa i sl.) */
  valuta: Valuta;
  /** je li predložak već u produkcijskoj bazi (false = čeka migraciju) */
  uBazi: boolean;
  sobe: { k: string; naziv: string }[];
  vina: PVino[];
  posude: PPosuda[];
  parcele: PParcela[];
  berba: PBerba[];
  sredstva: string[];
  materijal: PMaterijal[];
  biljeske: PBiljeska[];
  analize: PAnaliza[];
  troskovi: PTrosak[];
  nabava: PNabava[];
  /** posude koje naslovnica ističe: inox, beton, bačva */
  istaknuto: [string, string, string];
  /** tijek na naslovnici: iz koje posude se toči i u koju */
  tijek: { iz: string; u: string };
};

const BACVARI: [string, string, string][] = [["Radoux", "S", "M+"], ["Nadalié", "A", "ML"], ["Taransaud", "F", "MT"], ["Seguin Moreau", "F", "M"]];
const t = (oznaka: string, materijal: string, litraza: number, vino: string | null, litara: number | null, soba: string): PPosuda => ({ oznaka, vrsta: "tank", materijal, litraza, vino, litara, soba });
/** Niz barrique bačava od–do. Prazne ostaju bez vina. */
function bacve(od: number, d: number, vino: string | null, soba: string, status: Record<number, PPosuda["status"]> = {}): PPosuda[] {
  return Array.from({ length: d - od + 1 }, (_, i) => {
    const n = od + i, b = BACVARI[(n - 1) % 4];
    return { oznaka: String(n), vrsta: "bacva" as const, materijal: "barrique", litraza: 225, vino, litara: vino ? 225 : 0, soba, status: status[n] || "ok", proizvodjac: b[0], hrast: b[1], paljenje: b[2], godina: 2020 + ((n - 1) % 5) };
  });
}
const amb = (boca: string, magnum: string, cep: string, kapica: string, et: string, kontra: string, karton: string): PMaterijal[] => [
  { naziv: boca, vrsta: "boca", format: 0.75, min: 1000 }, { naziv: magnum, vrsta: "boca", format: 1.5, min: 50 }, { naziv: cep, vrsta: "cep", min: 1000 },
  { naziv: kapica, vrsta: "kapica", min: 1000 }, { naziv: et, vrsta: "etiketa", min: 1000 }, { naziv: kontra, vrsta: "etiketa", min: 1000 }, { naziv: karton, vrsta: "karton", format: 0.75, bocaPoKomadu: 6, min: 100 },
];

const gr = (vino: string, godiste: number, opis: string, kg: number, cijena: number): PTrosak => ({ vino, godiste, vrsta: "grozdje", opis, kolicina: kg, jedinica: "kg", cijena, iznos: Math.round(kg * cijena * 100) / 100 });
const rad = (godiste: number, opis: string, sati: number, satnica: number): PTrosak => ({ vino: null, godiste, vrsta: "rad", opis, kolicina: sati, jedinica: "h", cijena: satnica, iznos: sati * satnica });
const opci = (godiste: number, vrsta: PTrosak["vrsta"], opis: string, iznos: number): PTrosak => ({ vino: null, godiste, vrsta, opis, iznos });
/** Nabava po redu iz amb(): boca, magnum, čep, kapica, etiketa, kontraetiketa, karton. */
const nab = (m: PMaterijal[], cijene: number[]): PNabava[] => m.map((x, i) => ({ naziv: x.naziv, kolicina: [12000, 200, 12000, 12000, 12000, 12000, 2000][i], cijena: cijene[i] }));

/* ───────────── Hrvatska: Dalmacija ───────────── */
const HR: Predlozak = {
  kljuc: "hr", id: "2939cfab-3e63-489a-87b0-101d05538e87", token: "e20fc8a3beeb2cafda667f83",
  naziv: "Vinarija Suhozid", mjesto: "Pelješac, Dalmacija", valuta: "EUR", uBazi: false,
  sobe: [{ k: "inox", naziv: "Inox hala" }, { k: "beton", naziv: "Betonski tankovi" }, { k: "bar", naziv: "Barrique podrum" }],
  vina: [
    { k: "posip26", naziv: "Pošip", godiste: 2026, tip: "bijelo", boja: "#e3c75a" },
    { k: "posipSL", naziv: "Pošip sur lie", godiste: 2025, tip: "bijelo", boja: "#d9b23a" },
    { k: "rukatac", naziv: "Rukatac", godiste: 2026, tip: "bijelo", boja: "#efd77e" },
    { k: "opolo", naziv: "Opolo", godiste: 2026, tip: "ruzicasto", boja: "#e98aa0" },
    { k: "plavac26", naziv: "Plavac mali", godiste: 2026, tip: "crno", boja: "#a3324f" },
    { k: "plavac25", naziv: "Plavac mali", godiste: 2025, tip: "crno", boja: "#7a1f3d" },
    { k: "plavac24", naziv: "Plavac mali barrique", godiste: 2024, tip: "crno", boja: "#4b1a3a" },
  ],
  posude: [
    t("T1", "inox", 5000, "posip26", 4800, "inox"), t("T2", "inox", 5000, "posip26", 3100, "inox"), t("T3", "inox", 3000, "posip26", 2400, "inox"),
    t("T4", "inox", 3000, "rukatac", 2750, "inox"), t("T5", "inox", 2000, "opolo", 1850, "inox"), t("T6", "inox", 5000, "plavac26", 4600, "inox"),
    t("T7", "inox", 3000, null, 0, "inox"), t("T8", "inox", 1000, "posipSL", null, "inox"),
    t("B1", "beton", 2500, "plavac25", 2350, "beton"), t("B2", "beton", 2500, "plavac26", 1200, "beton"), t("J1", "jaje", 900, "posipSL", 850, "beton"),
    t("V1", "drvo", 1500, "plavac24", 1400, "bar"),
    ...bacve(1, 10, "plavac25", "bar"), ...bacve(11, 16, "plavac24", "bar"), ...bacve(17, 20, null, "bar", { 18: "reparirana", 19: "brett", 20: "otpis" }),
  ],
  parcele: [
    { oznaka: "Postup", sorta: "Plavac mali", ha: 1.4, loza: 7200, vinogorje: "Pelješac" }, { oznaka: "Ponikve", sorta: "Plavac mali", ha: 0.9, loza: 4600, vinogorje: "Pelješac" },
    { oznaka: "Čara", sorta: "Pošip", ha: 1.6, loza: 7000, vinogorje: "Korčula" }, { oznaka: "Smokvica", sorta: "Rukatac", ha: 0.5, loza: 2300, vinogorje: "Korčula" },
  ],
  berba: [
    { datum: "2026-08-24", parcela: "Čara", sorta: "Pošip", kg: 5200, babo: 19.5 }, { datum: "2026-08-26", parcela: "Čara", sorta: "Pošip", kg: 4900, babo: 20 },
    { datum: "2026-08-29", parcela: "Smokvica", sorta: "Rukatac", kg: 3900, babo: 18.5 },
    { datum: "2026-09-10", parcela: null, sorta: "Plavac mali", kg: 2600, babo: 21.5, kupljeno: { dobavljac: "OPG Marević (primjer)", cijenaKg: 1.3 } },
    { datum: "2026-09-14", parcela: "Ponikve", sorta: "Plavac mali", kg: 4100, babo: 22 }, { datum: "2026-09-19", parcela: "Postup", sorta: "Plavac mali", kg: 5600, babo: 23.5 },
  ],
  sredstva: ["Kalijev metabisulfit", "Bentonit", "Kvasac EC-1118", "Hranjivo za kvasce", "Enzim za bistrenje", "Tanin"],
  materijal: amb("Boca 0,75 L (bordo)", "Boca 1,5 L (magnum)", "Čep prirodni pluto", "Kapica (termoskupljajuća)", "Etiketa prednja", "Kontraetiketa", "Karton 6 × 0,75 L"),
  biljeske: [
    { datum: "2026-08-25", opis: "T1: inokulacija kvascem + hranjivo za kvasce", vino: "posip26", ime: "Enolog" },
    { datum: "2026-09-20", opis: "T6: potapanje klobuka 2 × dnevno, 26 °C", vino: "plavac26", ime: "Podrumar" },
    { datum: "2026-11-05", opis: "B1 → barrique 1–10: pretakanje 2.250 L, gubitak 15 L", vino: "plavac25", ime: "Podrumar" },
    { datum: "2026-11-28", opis: "T3: hladna stabilizacija, −4 °C, 10 dana", vino: "posip26", ime: "Enolog" },
  ],
  analize: [
    { datum: "2026-08-24", opis: "Pošip: analiza mošta", vino: "posip26", izvor: "vlastito", napomena: "Mošt, tabla Čara", v: { babo: 19.5, uk_kiselina: 6.4, ph: 3.32, yan: 170 } },
    { datum: "2026-10-18", opis: "Pošip: analiza iz laboratorija", vino: "posip26", izvor: "laboratorij", laboratorij: "Vanjski laboratorij, izvještaj 1042/26", v: { alkohol: 13.4, ostatak_secera: 1.6, uk_kiselina: 5.9, ph: 3.38, hlapive: 0.38, so2_slobodni: 24, so2_ukupni: 88 } },
    { datum: "2026-11-20", opis: "Plavac mali 2025: analiza iz laboratorija", vino: "plavac25", izvor: "laboratorij", laboratorij: "Vanjski laboratorij, izvještaj 1188/26", v: { alkohol: 14.6, ostatak_secera: 2.4, uk_kiselina: 5.3, ph: 3.66, hlapive: 0.58, so2_slobodni: 27, so2_ukupni: 94 } },
  ],
  troskovi: [
    gr("posip26", 2026, "Vlastito grožđe, Čara", 10100, 0.9), gr("rukatac", 2026, "Vlastito grožđe, Smokvica", 3900, 0.8),
    gr("plavac26", 2026, "Kupljeno grožđe, OPG Marević (primjer)", 2600, 1.3), gr("plavac26", 2026, "Vlastito grožđe, Postup i Ponikve", 7200, 1), gr("opolo", 2026, "Vlastito grožđe, Ponikve", 2500, 1),
    rad(2026, "Rad u podrumu", 1200, 9), opci(2026, "rezije", "Struja i voda", 3400), opci(2026, "sredstva", "Enološka sredstva", 1900), opci(2026, "oprema", "Amortizacija opreme", 4000),
    gr("plavac25", 2025, "Vlastito grožđe", 6400, 1), gr("posipSL", 2025, "Vlastito grožđe", 1300, 0.9), opci(2025, "rezije", "Rad i režije, udio u 2026.", 5200),
    gr("plavac24", 2024, "Vlastito grožđe", 3900, 1), { vino: "plavac24", godiste: 2024, vrsta: "oprema", opis: "Barrique bačve, udio", iznos: 1800 }, opci(2024, "rezije", "Rad i režije, udio u 2026.", 3000),
  ],
  nabava: nab(amb("Boca 0,75 L (bordo)", "Boca 1,5 L (magnum)", "Čep prirodni pluto", "Kapica (termoskupljajuća)", "Etiketa prednja", "Kontraetiketa", "Karton 6 × 0,75 L"), [0.42, 1.1, 0.28, 0.05, 0.12, 0.06, 0.6]),
  istaknuto: ["T3", "B1", "4"], tijek: { iz: "T3", u: "T7" },
};

/* ───────────── Srbija: Šumadija ───────────── */
const RS: Predlozak = {
  kljuc: "rs", id: "01be043e-5771-448a-982a-1e7950c4267d", token: "f21c408f248efdc11356f0a2",
  naziv: "Vinarija Tri Duda", mjesto: "Oplenac, Šumadija", valuta: "RSD", uBazi: false,
  sobe: [{ k: "inox", naziv: "Inoks hala" }, { k: "beton", naziv: "Betonski sudovi" }, { k: "bar", naziv: "Barik podrum" }],
  vina: [
    { k: "tamjanika", naziv: "Tamjanika", godiste: 2026, tip: "bijelo", boja: "#e3c75a" },
    { k: "smederevka", naziv: "Smederevka", godiste: 2026, tip: "bijelo", boja: "#efd77e" },
    { k: "morava", naziv: "Morava", godiste: 2026, tip: "bijelo", boja: "#d9b23a" },
    { k: "roze", naziv: "Roze od Prokupca", godiste: 2026, tip: "ruzicasto", boja: "#e98aa0" },
    { k: "prokupac26", naziv: "Prokupac", godiste: 2026, tip: "crno", boja: "#a3324f" },
    { k: "prokupac25", naziv: "Prokupac", godiste: 2025, tip: "crno", boja: "#7a1f3d" },
    { k: "kupaza24", naziv: "Prokupac barik", godiste: 2024, tip: "crno", boja: "#4b1a3a" },
  ],
  posude: [
    t("T1", "inox", 5000, "tamjanika", 4700, "inox"), t("T2", "inox", 5000, "smederevka", 3300, "inox"), t("T3", "inox", 3000, "prokupac26", 2400, "inox"),
    t("T4", "inox", 3000, "morava", 2800, "inox"), t("T5", "inox", 2000, "roze", 1900, "inox"), t("T6", "inox", 5000, "prokupac26", 4500, "inox"),
    t("T7", "inox", 3000, null, 0, "inox"), t("T8", "inox", 1000, "tamjanika", null, "inox"),
    t("B1", "beton", 2500, "prokupac25", 2300, "beton"), t("B2", "beton", 2500, "prokupac26", 1100, "beton"), t("J1", "jaje", 900, "morava", 860, "beton"),
    t("V1", "drvo", 1500, "kupaza24", 1450, "bar"),
    ...bacve(1, 10, "prokupac25", "bar"), ...bacve(11, 16, "kupaza24", "bar"), ...bacve(17, 20, null, "bar", { 18: "reparirana", 19: "brett", 20: "otpis" }),
  ],
  parcele: [
    { oznaka: "Vinča", sorta: "Prokupac", ha: 1.8, loza: 8100, vinogorje: "Oplenačko vinogorje" }, { oznaka: "Lipovac", sorta: "Prokupac", ha: 1.1, loza: 5000, vinogorje: "Oplenačko vinogorje" },
    { oznaka: "Banja", sorta: "Tamjanika", ha: 1.2, loza: 5400, vinogorje: "Oplenačko vinogorje" }, { oznaka: "Jarmenovci", sorta: "Smederevka", ha: 0.7, loza: 3100, vinogorje: "Oplenačko vinogorje" },
  ],
  berba: [
    { datum: "2026-09-02", parcela: "Banja", sorta: "Tamjanika", kg: 5800, babo: 19 }, { datum: "2026-09-06", parcela: "Jarmenovci", sorta: "Smederevka", kg: 4300, babo: 18 },
    { datum: "2026-09-09", parcela: null, sorta: "Morava", kg: 3700, babo: 19.5, kupljeno: { dobavljac: "PG Jovanović (primer)", cijenaKg: 75 } },
    { datum: "2026-09-22", parcela: "Lipovac", sorta: "Prokupac", kg: 4800, babo: 21 }, { datum: "2026-09-26", parcela: "Vinča", sorta: "Prokupac", kg: 6900, babo: 22 },
    { datum: "2026-09-28", parcela: null, sorta: "Prokupac", kg: 2400, babo: 21.5, kupljeno: { dobavljac: "PG Milošević (primer)", cijenaKg: 95 } },
  ],
  sredstva: ["Kalijum-metabisulfit", "Bentonit", "Kvasac EC-1118", "Hrana za kvasce", "Enzim za bistrenje", "Tanin"],
  materijal: amb("Flaša 0,75 L (bordo)", "Flaša 1,5 L (magnum)", "Čep od prirodne plute", "Kapica (termoskupljajuća)", "Etiketa prednja", "Kontraetiketa", "Kutija 6 × 0,75 L"),
  biljeske: [
    { datum: "2026-09-03", opis: "T1: inokulacija kvascem + hrana za kvasce", vino: "tamjanika", ime: "Enolog" },
    { datum: "2026-09-27", opis: "T6: potapanje klobuka 2 × dnevno, 25 °C", vino: "prokupac26", ime: "Podrumar" },
    { datum: "2026-11-06", opis: "B1 → barik 1–10: pretakanje 2.250 L, gubitak 15 L", vino: "prokupac25", ime: "Podrumar" },
    { datum: "2026-11-27", opis: "T5: hladna stabilizacija, −4 °C, 10 dana", vino: "roze", ime: "Enolog" },
  ],
  analize: [
    { datum: "2026-09-02", opis: "Tamjanika: analiza šire", vino: "tamjanika", izvor: "vlastito", napomena: "Šira, parcela Banja", v: { babo: 19, uk_kiselina: 6.6, ph: 3.3, yan: 175 } },
    { datum: "2026-10-20", opis: "Tamjanika: analiza iz laboratorije", vino: "tamjanika", izvor: "laboratorij", laboratorij: "Spoljna laboratorija, izveštaj 1042/26", v: { alkohol: 12.8, ostatak_secera: 2.2, uk_kiselina: 6.1, ph: 3.34, hlapive: 0.36, so2_slobodni: 25, so2_ukupni: 90 } },
    { datum: "2026-11-21", opis: "Prokupac 2025: analiza iz laboratorije", vino: "prokupac25", izvor: "laboratorij", laboratorij: "Spoljna laboratorija, izveštaj 1188/26", v: { alkohol: 13.6, ostatak_secera: 1.9, uk_kiselina: 5.7, ph: 3.52, hlapive: 0.52, so2_slobodni: 28, so2_ukupni: 92 } },
  ],
  troskovi: [
    gr("tamjanika", 2026, "Sopstveno grožđe, Banja", 5800, 70), gr("smederevka", 2026, "Sopstveno grožđe, Jarmenovci", 4300, 55), gr("morava", 2026, "Kupljeno grožđe, PG Jovanović (primer)", 3700, 75),
    gr("roze", 2026, "Sopstveno grožđe, Lipovac", 2600, 80), gr("prokupac26", 2026, "Kupljeno grožđe, PG Milošević (primer)", 2400, 95), gr("prokupac26", 2026, "Sopstveno grožđe, Vinča i Lipovac", 9100, 80),
    rad(2026, "Rad u podrumu", 1200, 650), opci(2026, "rezije", "Struja i voda", 380000), opci(2026, "sredstva", "Enološka sredstva", 210000), opci(2026, "oprema", "Amortizacija opreme", 450000),
    gr("prokupac25", 2025, "Sopstveno grožđe", 6300, 80), opci(2025, "rezije", "Rad i režije, udeo u 2026.", 600000),
    gr("kupaza24", 2024, "Sopstveno grožđe", 3900, 80), { vino: "kupaza24", godiste: 2024, vrsta: "oprema", opis: "Barik burad, udeo", iznos: 210000 }, opci(2024, "rezije", "Rad i režije, udeo u 2026.", 350000),
  ],
  nabava: nab(amb("Flaša 0,75 L (bordo)", "Flaša 1,5 L (magnum)", "Čep od prirodne plute", "Kapica (termoskupljajuća)", "Etiketa prednja", "Kontraetiketa", "Kutija 6 × 0,75 L"), [49, 130, 33, 6, 14, 7, 70]),
  istaknuto: ["T3", "B1", "4"], tijek: { iz: "T3", u: "T7" },
};

/* ───────────── Slovenija: Goriška brda ───────────── */
const SI: Predlozak = {
  kljuc: "si", id: "f307e41a-50b3-4e8f-a619-edfd77353e17", token: "32ac2736c035d062f64bbb57",
  naziv: "Klet Pod Murvo", mjesto: "Goriška brda", valuta: "EUR", uBazi: false,
  sobe: [{ k: "inox", naziv: "Inox dvorana" }, { k: "beton", naziv: "Betonske posode" }, { k: "bar", naziv: "Barrique klet" }],
  vina: [
    { k: "rebula26", naziv: "Rebula", godiste: 2026, tip: "bijelo", boja: "#e3c75a" },
    { k: "rebulaM", naziv: "Rebula macerirana", godiste: 2025, tip: "bijelo", boja: "#e2853f" },
    { k: "sauv", naziv: "Sauvignonasse", godiste: 2026, tip: "bijelo", boja: "#efd77e" },
    { k: "rose", naziv: "Rosé", godiste: 2026, tip: "ruzicasto", boja: "#e98aa0" },
    { k: "merlot26", naziv: "Merlot", godiste: 2026, tip: "crno", boja: "#a3324f" },
    { k: "merlot25", naziv: "Merlot", godiste: 2025, tip: "crno", boja: "#7a1f3d" },
    { k: "merlot24", naziv: "Merlot barrique", godiste: 2024, tip: "crno", boja: "#4b1a3a" },
  ],
  posude: [
    t("T1", "inox", 5000, "rebula26", 4800, "inox"), t("T2", "inox", 5000, "rebula26", 3000, "inox"), t("T3", "inox", 3000, "rebula26", 2400, "inox"),
    t("T4", "inox", 3000, "sauv", 2700, "inox"), t("T5", "inox", 2000, "rose", 1800, "inox"), t("T6", "inox", 5000, "merlot26", 4600, "inox"),
    t("T7", "inox", 3000, null, 0, "inox"), t("T8", "inox", 1000, "sauv", null, "inox"),
    t("B1", "beton", 2500, "merlot25", 2350, "beton"), t("B2", "beton", 2500, "merlot26", 1250, "beton"), t("J1", "jaje", 900, "rebulaM", 870, "beton"),
    t("V1", "drvo", 1500, "rebulaM", 1400, "bar"),
    ...bacve(1, 10, "merlot25", "bar"), ...bacve(11, 16, "merlot24", "bar"), ...bacve(17, 20, null, "bar", { 18: "reparirana", 19: "brett", 20: "otpis" }),
  ],
  parcele: [
    { oznaka: "Medana", sorta: "Rebula", ha: 1.5, loza: 6800, vinogorje: "Goriška brda" }, { oznaka: "Višnjevik", sorta: "Rebula", ha: 0.9, loza: 4100, vinogorje: "Goriška brda" },
    { oznaka: "Kozana", sorta: "Merlot", ha: 1.3, loza: 5900, vinogorje: "Goriška brda" }, { oznaka: "Šmartno", sorta: "Sauvignonasse", ha: 0.6, loza: 2700, vinogorje: "Goriška brda" },
  ],
  berba: [
    { datum: "2026-09-01", parcela: "Šmartno", sorta: "Sauvignonasse", kg: 3800, babo: 19.5 }, { datum: "2026-09-08", parcela: "Medana", sorta: "Rebula", kg: 6100, babo: 18.5 },
    { datum: "2026-09-10", parcela: "Višnjevik", sorta: "Rebula", kg: 4400, babo: 19 },
    { datum: "2026-09-12", parcela: null, sorta: "Rebula", kg: 2200, babo: 18.5, kupljeno: { dobavljac: "Kmetija Simčič (primer)", cijenaKg: 1.1 } },
    { datum: "2026-09-21", parcela: "Kozana", sorta: "Merlot", kg: 7300, babo: 22 },
  ],
  sredstva: ["Kalijev metabisulfit", "Bentonit", "Kvasovke EC-1118", "Hrana za kvasovke", "Encim za bistrenje", "Tanin"],
  materijal: amb("Steklenica 0,75 L (bordo)", "Steklenica 1,5 L (magnum)", "Zamašek naravna pluta", "Kapica (termokrčljiva)", "Etiketa sprednja", "Hrbtna etiketa", "Karton 6 × 0,75 L"),
  biljeske: [
    { datum: "2026-09-09", opis: "T1: inokulacija s kvasovkami + hrana za kvasovke", vino: "rebula26", ime: "Enolog" },
    { datum: "2026-09-23", opis: "T6: potapljanje klobuka 2 × dnevno, 25 °C", vino: "merlot26", ime: "Kletar" },
    { datum: "2026-11-04", opis: "B1 → barrique 1–10: pretok 2.250 L, izguba 15 L", vino: "merlot25", ime: "Kletar" },
    { datum: "2026-11-26", opis: "T5: hladna stabilizacija, −4 °C, 10 dni", vino: "rose", ime: "Enolog" },
  ],
  analize: [
    { datum: "2026-09-08", opis: "Rebula: analiza mošta", vino: "rebula26", izvor: "vlastito", napomena: "Mošt, parcela Medana", v: { babo: 18.5, uk_kiselina: 6.9, ph: 3.28, yan: 165 } },
    { datum: "2026-10-19", opis: "Rebula: analiza iz laboratorija", vino: "rebula26", izvor: "laboratorij", laboratorij: "Zunanji laboratorij, poročilo 1042/26", v: { alkohol: 12.9, ostatak_secera: 1.4, uk_kiselina: 6.2, ph: 3.31, hlapive: 0.35, so2_slobodni: 23, so2_ukupni: 86 } },
    { datum: "2026-11-19", opis: "Merlot 2025: analiza iz laboratorija", vino: "merlot25", izvor: "laboratorij", laboratorij: "Zunanji laboratorij, poročilo 1188/26", v: { alkohol: 14.1, ostatak_secera: 2, uk_kiselina: 5.5, ph: 3.57, hlapive: 0.54, so2_slobodni: 27, so2_ukupni: 95 } },
  ],
  troskovi: [
    gr("rebula26", 2026, "Kupljeno grozdje, Kmetija Simčič (primer)", 2200, 1.1), gr("rebula26", 2026, "Lastno grozdje, Medana in Višnjevik", 10500, 1), gr("sauv", 2026, "Lastno grozdje, Šmartno", 3800, 1.1),
    gr("rose", 2026, "Lastno grozdje, Kozana", 2400, 1.1), gr("merlot26", 2026, "Lastno grozdje, Kozana", 4900, 1.1),
    rad(2026, "Delo v kleti", 1200, 11), opci(2026, "rezije", "Elektrika in voda", 3800), opci(2026, "sredstva", "Enološka sredstva", 2100), opci(2026, "oprema", "Amortizacija opreme", 4500),
    gr("rebulaM", 2025, "Lastno grozdje", 3100, 1), gr("merlot25", 2025, "Lastno grozdje", 6300, 1.1), opci(2025, "rezije", "Delo in stroški, delež v 2026", 6000),
    gr("merlot24", 2024, "Lastno grozdje", 1900, 1.1), { vino: "merlot24", godiste: 2024, vrsta: "oprema", opis: "Barrique sodi, delež", iznos: 1800 }, opci(2024, "rezije", "Delo in stroški, delež v 2026", 2000),
  ],
  nabava: nab(amb("Steklenica 0,75 L (bordo)", "Steklenica 1,5 L (magnum)", "Zamašek naravna pluta", "Kapica (termokrčljiva)", "Etiketa sprednja", "Hrbtna etiketa", "Karton 6 × 0,75 L"), [0.45, 1.2, 0.3, 0.05, 0.13, 0.07, 0.65]),
  istaknuto: ["T3", "B1", "4"], tijek: { iz: "T3", u: "T7" },
};

/* ───────────── Zajednički operativni demo: postojeći „Stari Grm" (već u bazi) ───────────── */
// Prepisano iz produkcijske baze 3. 12. 2026. Ovaj predložak se NE generira u SQL; ovdje je samo da naslovnica crta isto što demo otvara.
const ZAJ: Predlozak = {
  kljuc: "zajednicki", id: "3254edd8-cf2e-4517-a839-e8275027e796", token: "8c53d4f9346ad5754a0415db",
  naziv: "Vinarija Stari Grm", mjesto: "zajednički primjer", valuta: "EUR", uBazi: true,
  sobe: [{ k: "inox", naziv: "Inox hala" }, { k: "beton", naziv: "Betonski tankovi" }, { k: "bar", naziv: "Barrique podrum" }],
  vina: [
    { k: "gras", naziv: "Graševina", godiste: 2026, tip: "bijelo", boja: "#e3c75a" }, { k: "chard", naziv: "Chardonnay", godiste: 2026, tip: "bijelo", boja: "#d9b23a" },
    { k: "malv", naziv: "Malvazija", godiste: 2026, tip: "bijelo", boja: "#efd77e" }, { k: "rose", naziv: "Rosé", godiste: 2026, tip: "ruzicasto", boja: "#e98aa0" },
    { k: "baza", naziv: "Baza za pjenušac", godiste: 2026, tip: "bijelo", boja: "#efe4bd", vrsta: "baza za pjenušac" },
    { k: "merlot26", naziv: "Merlot", godiste: 2026, tip: "crno", boja: "#c0496a" }, { k: "merlot25", naziv: "Merlot", godiste: 2025, tip: "crno", boja: "#7a1f3d" },
    { k: "cuvee", naziv: "Cuvée crno", godiste: 2024, tip: "crno", boja: "#a3324f" }, { k: "cab", naziv: "Cabernet Sauvignon", godiste: 2024, tip: "crno", boja: "#4b1a3a" },
  ],
  posude: [
    t("T1", "inox", 5000, "gras", 4800, "inox"), t("T2", "inox", 5000, "gras", 3200, "inox"), t("T3", "inox", 3000, "chard", 2900, "inox"), t("T4", "inox", 3000, "malv", 2700, "inox"),
    t("T5", "inox", 2000, "rose", 1850, "inox"), t("T6", "inox", 2000, "baza", 1900, "inox"), t("T7", "inox", 1000, null, 0, "inox"), t("T8", "inox", 1000, "chard", 600, "inox"),
    t("T9", "inox", 500, null, 0, "inox"), t("T10", "inox", 5000, "merlot26", 4600, "inox"),
    t("B1", "beton", 2500, "merlot25", 2400, "beton"), t("J1", "jaje", 900, "malv", 850, "beton"), t("B2", "beton", 2500, "cuvee", 2300, "beton"), t("B3", "beton", 2500, null, 0, "beton"),
    t("V1", "drvo", 1500, "cuvee", 1400, "bar"),
    ...bacve(1, 10, "merlot25", "bar"), ...bacve(11, 18, "cab", "bar"), ...bacve(19, 24, null, "bar", { 20: "reparirana", 23: "brett", 24: "otpis" }),
  ],
  parcele: [], berba: [], sredstva: [], materijal: [], biljeske: [], analize: [],
  // Ambalaža postoji u bazi pod ovim nazivima; ovdje se navodi samo radi nabave s cijenama.
  troskovi: [
    gr("gras", 2026, "Vlastito grožđe", 8100, 0.75), gr("chard", 2026, "Vlastito grožđe", 3000, 0.9), gr("baza", 2026, "Vlastito grožđe, Chardonnay", 1600, 0.9), gr("malv", 2026, "Vlastito grožđe", 4800, 0.9),
    gr("merlot26", 2026, "Vlastito grožđe", 6000, 0.9), gr("rose", 2026, "Vlastito grožđe, Merlot", 1800, 0.9),
    rad(2026, "Rad u podrumu", 1300, 9), opci(2026, "rezije", "Struja i voda", 3600), opci(2026, "sredstva", "Enološka sredstva", 2000), opci(2026, "oprema", "Amortizacija opreme", 4200),
    gr("merlot25", 2025, "Vlastito grožđe", 6200, 0.9), opci(2025, "rezije", "Rad i režije, udio u 2026.", 4500),
    gr("cab", 2024, "Vlastito grožđe", 2500, 1), gr("cuvee", 2024, "Vlastito grožđe", 5000, 0.9), { vino: "cab", godiste: 2024, vrsta: "oprema", opis: "Barrique bačve, udio", iznos: 2400 }, opci(2024, "rezije", "Rad i režije, udio u 2026.", 4000),
  ],
  nabava: nab(amb("Boca 0,75 L (bordo)", "Boca 1,5 L (magnum)", "Čep prirodni pluto", "Kapica (termoskupljajuća)", "Etiketa prednja", "Kontraetiketa", "Karton 6 × 0,75 L"), [0.42, 1.1, 0.28, 0.05, 0.12, 0.06, 0.6]),
  istaknuto: ["T3", "B1", "4"], tijek: { iz: "T8", u: "T7" },
};

export const PREDLOSCI: Record<KljucPredloska, Predlozak> = { hr: HR, rs: RS, si: SI, zajednicki: ZAJ };
export const predlozakPoId = (id: string | null | undefined) => Object.values(PREDLOSCI).find((p) => p.id === id);
export const predlozakPoTokenu = (tok: string | null | undefined) => Object.values(PREDLOSCI).find((p) => p.token === tok);

/** Predložak u obliku koji crtaju iste komponente kao i pravi podrum (Posuda, Vino, Prostorija). */
export function uPodatke(p: Predlozak) {
  const vid = "predlozak-" + p.kljuc;
  const prostorije = p.sobe.map((s, i) => ({ id: `${vid}-s-${s.k}`, vinarija_id: vid, naziv: s.naziv, redoslijed: i + 1, aktivna: true }));
  const vina = p.vina.map((v) => ({ id: `${vid}-v-${v.k}`, vinarija_id: vid, naziv: v.naziv, godiste: v.godiste as number | null, vrsta: v.vrsta || "vino", boja: v.boja, napomena: null as string | null, aktivno: true, tip: v.tip as "bijelo" | "ruzicasto" | "crno" | null }));
  const posude = p.posude.map((x, i) => ({
    id: `${vid}-p-${x.vrsta}-${x.oznaka}`, vinarija_id: vid, prostorija_id: `${vid}-s-${x.soba}` as string | null, oznaka: x.oznaka, vrsta: x.vrsta, materijal: x.materijal, litraza: x.litraza,
    vino_id: x.vino ? `${vid}-v-${x.vino}` : null, litara: x.litara, status: (x.status || "ok") as "ok" | "reparirana" | "brett" | "otpis",
    proizvodjac: x.proizvodjac ?? null, model: null as string | null, paljenje: x.paljenje ?? null, hrast: x.hrast ?? null, godina: x.godina ?? null, napomena: x.napomena ?? null,
    aktivna: true, redoslijed: i + 1, temp_min: null as number | null, temp_max: null as number | null,
  }));
  return { prostorije, vina, posude };
}

/** Provjera da je predložak u sebi dosljedan. Vraća popis grešaka (prazan = u redu). */
export function provjeriPredlozak(p: Predlozak): string[] {
  const g: string[] = [];
  const vina = new Set(p.vina.map((v) => v.k)), sobe = new Set(p.sobe.map((s) => s.k));
  const vidjeno = new Set<string>();
  p.posude.forEach((x) => {
    const k = x.vrsta + ":" + x.oznaka;
    if (vidjeno.has(k)) g.push(`${p.kljuc}: oznaka ${x.oznaka} se ponavlja`); vidjeno.add(k);
    if (x.vino && !vina.has(x.vino)) g.push(`${p.kljuc}: ${x.oznaka} ima nepoznato vino ${x.vino}`);
    if (!sobe.has(x.soba)) g.push(`${p.kljuc}: ${x.oznaka} je u nepoznatoj prostoriji ${x.soba}`);
    if (x.litraza != null && x.litara != null && x.litara > x.litraza) g.push(`${p.kljuc}: ${x.oznaka} ima više vina nego što stane`);
    if (!x.vino && (x.litara || 0) > 0) g.push(`${p.kljuc}: ${x.oznaka} ima litre bez vina`);
  });
  [...p.istaknuto, p.tijek.iz, p.tijek.u].forEach((o) => { if (!p.posude.some((x) => x.oznaka === o)) g.push(`${p.kljuc}: istaknuta posuda ${o} ne postoji`); });
  const iz = p.posude.find((x) => x.oznaka === p.tijek.iz), u = p.posude.find((x) => x.oznaka === p.tijek.u);
  if (iz && u && (!(iz.litara || 0) || (u.litara || 0) > 0 || (u.litraza || 0) < (iz.litara || 0))) g.push(`${p.kljuc}: tijek ${p.tijek.iz} → ${p.tijek.u} nije izvediv (izvor mora imati vino, odredište biti prazno i dovoljno veliko)`);
  [...p.biljeske, ...p.analize].forEach((b) => { if (!vina.has(b.vino)) g.push(`${p.kljuc}: bilješka/analiza za nepoznato vino ${b.vino}`); });
  p.troskovi.forEach((x) => { if (x.vino && !p.vina.some((v) => v.k === x.vino && v.godiste === x.godiste)) g.push(`${p.kljuc}: trošak za nepoznato vino ${x.vino} ${x.godiste}`); });
  p.nabava.forEach((n) => { if (p.materijal.length && !p.materijal.some((m) => m.naziv === n.naziv)) g.push(`${p.kljuc}: nabava za nepoznatu ambalažu ${n.naziv}`); });
  p.berba.forEach((b) => { if (b.parcela && !p.parcele.some((x) => x.oznaka === b.parcela)) g.push(`${p.kljuc}: berba s nepoznate parcele ${b.parcela}`); });
  return g;
}
