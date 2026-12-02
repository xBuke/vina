/** Nutritivne vrijednosti vina na 100 mL, iz alkohola i ostatka šećera. */
export function nutritivno(alkohol: number | null, secer: number | null) {
  const alkG = (alkohol || 0) * 0.789; // g alkohola na 100 mL
  const ug = (secer || 0) / 10; // g šećera na 100 mL
  const kcal = alkG * 7 + ug * 4;
  return { kcal: Math.round(kcal), kj: Math.round(kcal * 4.184), ugljikohidrati: Math.round(ug * 10) / 10, secera: Math.round(ug * 10) / 10 };
}

export function etiketaUrl(kod: string) {
  if (typeof window === "undefined") return `https://podrum.mangai.hr/e/${kod}`;
  return `${location.origin}/e/${kod}`;
}

export const PREDLOZAK_SASTOJAKA = "Grožđe, konzervans: sulfiti";
