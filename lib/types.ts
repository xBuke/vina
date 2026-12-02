export type Vinarija = { id: string; naziv: string; kod: string; je_demo: boolean; kopija_od: string | null; demo_token: string | null };
export type Clan = { vinarija_id: string; user_id: string; ime: string; uloga: string };
export type Prostorija = { id: string; vinarija_id: string; naziv: string; redoslijed: number; aktivna: boolean };
export type Vino = { id: string; vinarija_id: string; naziv: string; godiste: number | null; vrsta: string; boja: string; napomena: string | null; aktivno: boolean };
export type Posuda = {
  id: string; vinarija_id: string; prostorija_id: string | null; oznaka: string; vrsta: "tank" | "bacva"; materijal: string;
  litraza: number | null; vino_id: string | null; litara: number | null; status: "ok" | "reparirana" | "brett" | "otpis";
  proizvodjac: string | null; model: string | null; paljenje: string | null; hrast: string | null; godina: number | null;
  napomena: string | null; aktivna: boolean; redoslijed: number;
};
export type Operacija = {
  id: string; vinarija_id: string; datum: string; kada: string; vrsta: string; opis: string; vino_id: string | null;
  user_id: string | null; ime: string | null; ponistava: string | null; ponistena_s: string | null;
};
export type Stavka = { id: number; operacija_id: string; posuda_id: string; vino_prije: string | null; litara_prije: number | null; vino_poslije: string | null; litara_poslije: number | null };
export type Analiza = {
  id: string; operacija_id: string | null; vino_id: string | null; posuda_id: string | null; datum: string; izvor: string; laboratorij: string | null;
  babo: number | null; ostatak_secera: number | null; uk_kiselina: number | null; ph: number | null; yan: number | null;
  alkohol: number | null; hlapive: number | null; so2_slobodni: number | null; so2_ukupni: number | null; napomena: string | null;
};
export type Dodatak = { id: number; operacija_id: string; sredstvo: string; doza_g_hl: number | null; grama: number | null };
export type Sredstvo = { id: string; vinarija_id: string; naziv: string; aktivno: boolean };
export type Kupac = { id: string; vinarija_id: string; naziv: string; telefon: string | null; napomena: string | null; aktivan: boolean };
export type Boca = { id: number; operacija_id: string; vino_id: string; kolicina: number; format: number };
export type Prodaja = { id: string; operacija_id: string; kupac_id: string | null; kupac: string; vino_id: string | null; kolicina: number; jedinica: "boca" | "L"; cijena: number; datum: string };
export type Parcela = { id: string; vinarija_id: string; oznaka: string; sorta: string | null; povrsina_ha: number | null; broj_loza: number | null; napomena: string | null; aktivna: boolean };
export type Berba = {
  id: string; vinarija_id: string; datum: string | null; parcela_id: string | null; sorta: string | null; kg: number; babo: number | null;
  porijeklo: "vlastito" | "kupljeno"; dobavljac: string | null; cijena_kg: number | null; napomena: string | null; ime: string | null; obrisano: boolean; created_at: string;
};
export type Arhiva = {
  id: string; vinarija_id: string; vino_id: string | null; naziv: string; godiste: number | null; format: number;
  mjesto: string | null; cijena: number | null; napomena: string | null; aktivna: boolean; created_at: string;
};
export type ArhivaKretanje = { id: number; operacija_id: string; arhiva_id: string; kolicina: number; razlog: string; ocjena: number | null; biljeska: string | null };
export type Promjena = { id: number; kada: string; user_id: string | null; ime: string | null; tablica: string; radnja: string; staro: any; novo: any };

export type Data = {
  vinarija: Vinarija;
  clanovi: Clan[];
  prostorije: Prostorija[];
  vina: Vino[];
  posude: Posuda[];
  operacije: Operacija[];
  stavke: Stavka[];
  analize: Analiza[];
  dodaci: Dodatak[];
  sredstva: Sredstvo[];
  kupci: Kupac[];
  boce: Boca[];
  prodaje: Prodaja[];
  parcele: Parcela[];
  berba: Berba[];
  promjene: Promjena[];
  arhiva: Arhiva[];
  arhivaKretanja: ArhivaKretanje[];
};

export type OpInput = {
  vrsta: string;
  opis: string;
  datum?: string;
  vino?: string | null;
  stavke?: { posuda: string; vino: string | null; litara: number }[];
  dodaci?: { sredstvo: string; doza: number | null; grama: number | null }[];
  analiza?: Record<string, any> | null;
  boce?: { vino: string; kolicina: number; format?: number }[];
  arhiva?: { stavka: string; kolicina: number; razlog: string; ocjena?: number | null; biljeska?: string | null }[];
  prodaja?: { kupac_id?: string | null; kupac: string; vino?: string | null; kolicina: number; jedinica: "boca" | "L"; cijena: number } | null;
};
