import type { Analiza, Operacija } from "./types";
import { ANALIZA_POLJA, num } from "./format";

/** Dodatni parametri analize (spremaju se u polje "dodatno"). [ključ, naziv, jedinica, skupina] */
export const ANALIZA_DODATNO: [string, string, string, string][] = [
  ["ekstrakt", "Ekstrakt", " g/L", "Osnovno"],
  ["ekstrakt_bez_secera", "Ekstrakt bez šećera", " g/L", "Osnovno"],
  ["gustoca", "Gustoća", " g/mL", "Osnovno"],
  ["co2", "CO₂", " mg/L", "Osnovno"],
  ["temperatura", "Temperatura", " °C", "Osnovno"],
  ["glukoza", "Glukoza", " g/L", "Šećeri"],
  ["fruktoza", "Fruktoza", " g/L", "Šećeri"],
  ["glicerol", "Glicerol", " g/L", "Šećeri"],
  ["vinska", "Vinska kiselina", " g/L", "Kiseline"],
  ["jabucna", "Jabučna kiselina", " g/L", "Kiseline"],
  ["mlijecna", "Mliječna kiselina", " g/L", "Kiseline"],
  ["limunska", "Limunska kiselina", " g/L", "Kiseline"],
  ["askorbinska", "Askorbinska kiselina", " mg/L", "Kiseline"],
  ["so2_molekularni", "SO₂ molekularni", " mg/L", "Sumpor"],
  ["apa", "Alfa-amino dušik", " mg/L", "Dušik"],
  ["amonijak", "Amonijačni dušik", " mg/L", "Dušik"],
  ["kalij", "Kalij", " mg/L", "Minerali"],
  ["kalcij", "Kalcij", " mg/L", "Minerali"],
  ["zeljezo", "Željezo", " mg/L", "Minerali"],
  ["bakar", "Bakar", " mg/L", "Minerali"],
  ["ukupni_fenoli", "Ukupni fenoli", " mg/L", "Fenoli i boja"],
  ["antocijani", "Antocijani", " mg/L", "Fenoli i boja"],
  ["a420", "Boja A420", "", "Fenoli i boja"],
  ["a520", "Boja A520", "", "Fenoli i boja"],
  ["intenzitet_boje", "Intenzitet boje", "", "Fenoli i boja"],
  ["ton_boje", "Ton boje", "", "Fenoli i boja"],
  ["proteinska_stab", "Proteinska stabilnost", " NTU", "Stabilnost"],
  ["tartaratna_stab", "Tartaratna stabilnost", " µS", "Stabilnost"],
  ["mutnoca", "Mutnoća", " NTU", "Stabilnost"],
  ["acetaldehid", "Acetaldehid", " mg/L", "Mane"],
  ["etil_acetat", "Etil acetat", " mg/L", "Mane"],
  ["etilfenol", "4-etilfenol (Brett)", " µg/L", "Mane"],
  ["metanol", "Metanol", " mg/L", "Mane"],
];

/** Zadnja analiza vina u jednom retku, npr. "Babo 18° · pH 3,3". */
export function analizaVrijednosti(a: Analiza) {
  const osn = ANALIZA_POLJA.filter(([k]) => (a as any)[k] != null).map(([k, l, u]) => `${l} ${num((a as any)[k])}${u}`);
  const dod = ANALIZA_DODATNO.filter(([k]) => a.dodatno?.[k] != null).map(([k, l, u]) => `${l} ${num(Number(a.dodatno![k]))}${u}`);
  return [...osn, ...dod];
}
export function zadnjaAnaliza(analize: Analiza[], operacije: Operacija[], vinoId: string) {
  const pon = new Set(operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  return analize.filter((a) => a.vino_id === vinoId && !(a.operacija_id && pon.has(a.operacija_id))).sort((a, b) => b.datum.localeCompare(a.datum))[0];
}
