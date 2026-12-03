export type Vinarija = { id: string; naziv: string; kod: string; je_demo: boolean; kopija_od: string | null; demo_token: string | null; uredaj_token: string | null; podaci?: any; obrasci?: any; pretplata?: string | null; pretplata_do?: string | null; plan?: string | null };
export type Clan = { vinarija_id: string; user_id: string; ime: string; uloga: string };
export type Prostorija = { id: string; vinarija_id: string; naziv: string; redoslijed: number; aktivna: boolean };
export type Vino = { id: string; vinarija_id: string; naziv: string; godiste: number | null; vrsta: string; boja: string; napomena: string | null; aktivno: boolean; tip: "bijelo" | "ruzicasto" | "crno" | null };
export type Posuda = {
  id: string; vinarija_id: string; prostorija_id: string | null; oznaka: string; vrsta: "tank" | "bacva"; materijal: string;
  litraza: number | null; vino_id: string | null; litara: number | null; status: "ok" | "reparirana" | "brett" | "otpis";
  proizvodjac: string | null; model: string | null; paljenje: string | null; hrast: string | null; godina: number | null;
  napomena: string | null; aktivna: boolean; redoslijed: number; temp_min: number | null; temp_max: number | null;
};
export type Operacija = {
  id: string; vinarija_id: string; datum: string; kada: string; vrsta: string; opis: string; vino_id: string | null;
  user_id: string | null; ime: string | null; ponistava: string | null; ponistena_s: string | null;
  /** unos je spremljen na uređaju i još nije poslan (rad bez interneta) */
  ceka?: boolean;
};
export type Stavka = { id: number; operacija_id: string; posuda_id: string; vino_prije: string | null; litara_prije: number | null; vino_poslije: string | null; litara_poslije: number | null };
export type Analiza = {
  id: string; operacija_id: string | null; vino_id: string | null; posuda_id: string | null; datum: string; izvor: string; laboratorij: string | null;
  babo: number | null; ostatak_secera: number | null; uk_kiselina: number | null; ph: number | null; yan: number | null;
  alkohol: number | null; hlapive: number | null; so2_slobodni: number | null; so2_ukupni: number | null; napomena: string | null;
  dodatno: Record<string, number> | null; parcela_id: string | null;
};
export type Dodatak = { id: number; operacija_id: string; sredstvo: string; doza_g_hl: number | null; grama: number | null };
export type Sredstvo = { id: string; vinarija_id: string; naziv: string; aktivno: boolean };
export type Kupac = { id: string; vinarija_id: string; naziv: string; telefon: string | null; napomena: string | null; aktivan: boolean };
export type Boca = { id: number; operacija_id: string; vino_id: string; kolicina: number; format: number; faza?: "prodaja" | "odlezavanje"; serija_id?: string | null };
export type Serija = { id: string; vino_id: string; format: number; datum_punjenja: string | null; mjesto: string | null; izlazak: string | null; napomena: string | null; aktivna: boolean; created_at: string };
export type Materijal = { id: string; naziv: string; vrsta: "boca" | "cep" | "kapica" | "etiketa" | "karton" | "ostalo"; format: number | null; boca_po_komadu: number; min_zaliha: number | null; napomena: string | null; aktivan: boolean };
export type MaterijalKretanje = { id: string; materijal_id: string; operacija_id: string | null; datum: string; kolicina: number; razlog: string; cijena: number | null; dobavljac: string | null; napomena: string | null; ime: string | null; obrisano: boolean; created_at: string };
export type Prodaja = { id: string; operacija_id: string; kupac_id: string | null; kupac: string; vino_id: string | null; kolicina: number; jedinica: "boca" | "L"; cijena: number; datum: string };
export type Parcela = {
  id: string; vinarija_id: string; oznaka: string; sorta: string | null; povrsina_ha: number | null; broj_loza: number | null; napomena: string | null; aktivna: boolean;
  geom: any | null; arkod_id: string | null; podloga: string | null; uzgoj: string | null; godina_sadnje: number | null; vinogorje: string | null; lokacija: string | null;
};
export type Dobavljac = { id: string; vinarija_id: string; naziv: string; oib: string | null; adresa: string | null; iban: string | null; telefon: string | null; napomena: string | null; aktivan: boolean };
export type Isplata = { id: string; vinarija_id: string; dobavljac_id: string; datum: string; iznos: number; napomena: string | null; ime: string | null; obrisano: boolean; created_at: string };
export type Zastita = {
  id: string; vinarija_id: string; datum: string; vrsta: "zastita" | "gnojidba" | "ostalo"; parcele: string[]; sredstvo: string; aktivna_tvar: string | null;
  doza: number | null; jedinica: string | null; kolicina: number | null; povrsina_ha: number | null; karenca_dana: number | null; razlog: string | null;
  voda_l: number | null; napomena: string | null; ime: string | null; obrisano: boolean; created_at: string;
};
export type Zadatak = {
  id: string; vinarija_id: string; naslov: string; opis: string | null; rok: string | null; prioritet: 1 | 2 | 3; status: "otvoren" | "u_tijeku" | "gotov" | "otkazan";
  podrucje: "podrum" | "vinograd" | "berba" | "ostalo"; dodijeljeno: string | null; dodijeljeno_ime: string | null; posuda_id: string | null; parcela_id: string | null;
  vino_id: string | null; user_id: string | null; ime: string | null; zavrseno_kada: string | null; zavrsio_ime: string | null; created_at: string;
};
export type Mjerenje = { id: number; posuda_id: string; kada: string; vrsta: "temp" | "babo" | "gustoca"; vrijednost: number; izvor: "rucno" | "uredaj"; ime: string | null };
export type Etiketa = {
  id: string; vinarija_id: string; vino_id: string | null; kod: string; naziv: string; kategorija: string | null; alkohol: number | null; ostatak_secera: number | null;
  volumen: number | null; sastojci: string | null; alergeni: string | null; proizvodjac: string | null; podrijetlo: string | null; objavljeno: boolean; aktivna: boolean; created_at: string;
};
export type Berba = {
  id: string; vinarija_id: string; datum: string | null; parcela_id: string | null; sorta: string | null; kg: number; babo: number | null;
  porijeklo: "vlastito" | "kupljeno"; dobavljac: string | null; dobavljac_id: string | null; cijena_kg: number | null; napomena: string | null; ime: string | null; obrisano: boolean; created_at: string;
};
export type Arhiva = {
  id: string; vinarija_id: string; vino_id: string | null; naziv: string; godiste: number | null; format: number;
  mjesto: string | null; cijena: number | null; napomena: string | null; aktivna: boolean; created_at: string;
};
export type ArhivaKretanje = { id: number; operacija_id: string; arhiva_id: string; kolicina: number; razlog: string; ocjena: number | null; biljeska: string | null };
export type VrstaTroska = "grozdje" | "rad" | "sredstva" | "rezije" | "oprema" | "ostalo";
/** Trošak proizvodnje: uz jedno vino (vino_id) ili opći trošak godišta (vino_id null), koji se dijeli po litrama. */
export type Trosak = {
  id: string; vinarija_id: string; vino_id: string | null; godiste: number | null; vrsta: VrstaTroska; opis: string | null;
  kolicina: number | null; jedinica: string | null; cijena: number | null; iznos: number; datum: string; ime: string | null; obrisano: boolean; created_at: string;
};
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
  serije: Serija[];
  materijal: Materijal[];
  materijalKretanja: MaterijalKretanje[];
  prodaje: Prodaja[];
  parcele: Parcela[];
  berba: Berba[];
  promjene: Promjena[];
  arhiva: Arhiva[];
  arhivaKretanja: ArhivaKretanje[];
  dobavljaci: Dobavljac[];
  isplate: Isplata[];
  zastita: Zastita[];
  zadaci: Zadatak[];
  mjerenja: Mjerenje[];
  etikete: Etiketa[];
  troskovi: Trosak[];
};

export type OpInput = {
  vrsta: string;
  opis: string;
  datum?: string;
  vino?: string | null;
  stavke?: { posuda: string; vino: string | null; litara: number }[];
  dodaci?: { sredstvo: string; doza: number | null; grama: number | null }[];
  analiza?: Record<string, any> | null;
  boce?: { vino: string; kolicina: number; format?: number; faza?: "prodaja" | "odlezavanje"; serija?: string | null }[];
  materijal?: { materijal: string; kolicina: number }[];
  arhiva?: { stavka: string; kolicina: number; razlog: string; ocjena?: number | null; biljeska?: string | null }[];
  prodaja?: { kupac_id?: string | null; kupac: string; vino?: string | null; kolicina: number; jedinica: "boca" | "L"; cijena: number } | null;
};
