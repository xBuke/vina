// Kojem tržištu pripada vinarija i u kojoj valuti su njezini iznosi.
// Demo kopija to nasljeđuje od predloška (kopija_od), prava vinarija iz podaci.trziste / podaci.valuta.
import type { Vinarija } from "./types";
import { PREDLOSCI, predlozakPoId } from "./predlosci";
import { PODRAZUMIJEVANO, spremljenoTrziste, trziste, type TrzisteProfil, type Valuta } from "./trzista";

export function trzisteVinarije(v: Pick<Vinarija, "id" | "kopija_od" | "podaci">): { profil: TrzisteProfil; valuta: Valuta } {
  const pr = predlozakPoId(v.kopija_od) || predlozakPoId(v.id);
  let kod: string | null = v.podaci?.trziste || null;
  if (!kod && pr) {
    if (pr.kljuc !== "zajednicki") kod = pr.kljuc;
    else { const s = spremljenoTrziste(); kod = s && PREDLOSCI[trziste(s)!.predlozak] === pr ? s : null; }
  }
  const profil = trziste(kod) || trziste(PODRAZUMIJEVANO)!;
  // iznosi se prikazuju u valuti u kojoj su upisani: demo nosi valutu predloška, prava vinarija svoju
  const valuta: Valuta = v.podaci?.valuta || (pr ? pr.valuta : "EUR");
  return { profil, valuta };
}
