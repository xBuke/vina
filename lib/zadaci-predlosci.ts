// Predlošci zadataka: poslovi koji se u podrumu i vinogradu ponavljaju svake godine.
// Ugrađeni su ovdje; vlastite predloške vinarija čuva u podrum_vinarije.podaci.predlosci_zadataka, pa ih vide svi članovi.
import type { Zadatak } from "./types";

export type Ponavljanje = "" | "7" | "14" | "28" | "mj";
export const PONAVLJANJA: [Ponavljanje, string][] = [["", "Ne ponavlja se"], ["7", "Svaki tjedan"], ["14", "Svaka 2 tjedna"], ["28", "Svaka 4 tjedna"], ["mj", "Svaki mjesec"]];
export type PredlozakZadatka = { naslov: string; opis?: string; podrucje: Zadatak["podrucje"]; ponavljanje?: Ponavljanje; puta?: number };

/** Naslovi su hrvatski izvor; prikaz ih prevodi kao i ostatak aplikacije. */
export const UGRADJENI: PredlozakZadatka[] = [
  { naslov: "Nadoliti bačve", podrucje: "podrum", ponavljanje: "14", puta: 6 },
  { naslov: "Provjeriti slobodni SO₂", podrucje: "podrum", ponavljanje: "28", puta: 4 },
  { naslov: "Pretok s taloga", podrucje: "podrum" },
  { naslov: "Bistrenje bentonitom", podrucje: "podrum" },
  { naslov: "Hladna stabilizacija", podrucje: "podrum" },
  { naslov: "Analiza prije punjenja", podrucje: "podrum" },
  { naslov: "Filtracija i punjenje", podrucje: "podrum" },
  { naslov: "Oprati i sumporiti prazne bačve", podrucje: "podrum", ponavljanje: "28", puta: 6 },
  { naslov: "Inventura ambalaže", podrucje: "podrum", ponavljanje: "mj", puta: 6 },
  { naslov: "Rezidba", podrucje: "vinograd" },
  { naslov: "Vezanje", podrucje: "vinograd" },
  { naslov: "Plijevljenje mladica", podrucje: "vinograd" },
  { naslov: "Zaštita vinograda", podrucje: "vinograd", ponavljanje: "14", puta: 6 },
  { naslov: "Zelena rezidba i prorjeđivanje", podrucje: "vinograd" },
  { naslov: "Uzorci grožđa za dozrijevanje", podrucje: "vinograd", ponavljanje: "7", puta: 5 },
  { naslov: "Pripremiti opremu za berbu", podrucje: "berba" },
  { naslov: "Dogovoriti berače", podrucje: "berba" },
];

/** Datumi niza: prvi je zadani rok, ostali u razmaku. */
export function datumiNiza(prvi: string, p: Ponavljanje, puta: number): string[] {
  if (!prvi) return [""];
  if (!p) return [prvi];
  const [y, m, d] = prvi.split("-").map(Number);
  const n = Math.max(1, Math.min(52, Math.round(puta) || 1));
  return Array.from({ length: n }, (_, i) => {
    const x = p === "mj" ? new Date(Date.UTC(y, m - 1 + i, Math.min(d, new Date(Date.UTC(y, m + i, 0)).getUTCDate()))) : new Date(Date.UTC(y, m - 1, d + i * Number(p)));
    return x.toISOString().slice(0, 10);
  });
}
