// Prijevod aplikacije iza prijave. Izvorni tekst u kodu je hrvatski: tr("Pretoči") vraća prijevod
// na odabrani jezik, a ako prijevoda još nema, hrvatski. Tako se ekrani prevode postupno, bez praznina.
// Rječnik je u lib/tekst/app.ts. Jezik postavlja app/page.tsx pri svakom crtanju.
import type { Jezik } from "./jezici";
import { RJECNIK, MNOZINE } from "./tekst/app";

let JEZIK: Jezik = "hr";
export const postaviJezikApp = (j: Jezik) => { JEZIK = j; };
export const jezikApp = () => JEZIK;
const STUPAC: Record<Exclude<Jezik, "hr">, number> = { en: 0, sl: 1, sr: 2, mk: 3, sq: 4 };

/** Prijevod teksta. {0}, {1}… zamjenjuju se argumentima. */
export function tr(hr: string, ...a: (string | number)[]): string {
  const r = JEZIK === "hr" ? undefined : RJECNIK[hr]?.[STUPAC[JEZIK]];
  let s = r || hr;
  a.forEach((x, i) => { s = s.split(`{${i}}`).join(String(x)); });
  return s;
}

/** Broj s imenicom u pravom obliku za jezik, npr. brojT(3, "posuda"). Ključ je iz MNOZINE. */
export function brojT(n: number, kljuc: keyof typeof MNOZINE): string {
  const f = MNOZINE[kljuc][JEZIK];
  const d = n % 10, h = n % 100;
  let i: number;
  if (JEZIK === "hr" || JEZIK === "sr") i = d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
  else if (JEZIK === "sl") i = h === 1 ? 0 : h === 2 ? 1 : h === 3 || h === 4 ? 2 : 3;
  else i = n === 1 ? 0 : 1;
  return `${n.toLocaleString("hr-HR")} ${f[Math.min(i, f.length - 1)]}`;
}
