// Prijevod aplikacije iza prijave. Izvorni tekst u kodu je hrvatski: tr("Pretoči") vraća prijevod
// na odabrani jezik, a ako prijevoda još nema, hrvatski. Tako se ekrani prevode postupno, bez praznina.
// Rječnik je u lib/tekst/app.ts. Jezik postavlja app/page.tsx pri svakom crtanju.
import type { Jezik } from "./jezici";
import { RJECNIK, MNOZINE } from "./tekst/app";
import { NOVO, NOVE_MNOZINE } from "./tekst/novo";

let JEZIK: Jezik = "hr";
export const postaviJezikApp = (j: Jezik) => { JEZIK = j; };
export const jezikApp = () => JEZIK;
const STUPAC: Record<Exclude<Jezik, "hr">, number> = { en: 0, sl: 1, sr: 2, mk: 3, sq: 4 };

/** Prijevod teksta. {0}, {1}… zamjenjuju se argumentima. */
export function tr(hr: string, ...a: (string | number)[]): string {
  const r = JEZIK === "hr" ? undefined : (RJECNIK[hr] || NOVO[hr])?.[STUPAC[JEZIK]];
  let s = r || hr;
  a.forEach((x, i) => { s = s.split(`{${i}}`).join(String(x)); });
  return s;
}

/** Oblik imenice uz broj na odabranom jeziku; null ako prijevoda nema (tada vrijedi hrvatski). */
export function oblikT(n: number, hr: [string, string, string]): string | null {
  if (JEZIK === "hr") return null;
  const f = (MNOZINE[hr.join("|")] || NOVE_MNOZINE[hr.join("|")])?.[JEZIK];
  if (!f) return null;
  const h = Math.abs(n) % 100, d = h % 10;
  const i = JEZIK === "sr" ? (d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2)
    : JEZIK === "sl" ? (h === 1 ? 0 : h === 2 ? 1 : h === 3 || h === 4 ? 2 : 3)
    : n === 1 ? 0 : 1;
  return f[Math.min(i, f.length - 1)];
}
