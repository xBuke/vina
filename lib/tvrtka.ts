// Podaci o prodavatelju za Uvjete korištenja i Pravila privatnosti. Jedno mjesto, da se ne razilaze.
export const TVRTKA = {
  naziv: "MangAI",
  vlasnik: "Marko Škorić",
  adresa: "Vukovarska 5, 20340 Ploče, Hrvatska",
  /** OIB upisati prije objave; dok je prazan, ne prikazuje se */
  oib: "",
  email: "marko@mangai.hr",
  telefon: "+385 92 355 7476",
  /** datum od kojeg dokumenti vrijede (upisati na dan objave) */
  vrijediOd: "",
};
/** false = nacrt: stranice postoje na /uvjeti i /privatnost, ali nisu povezane s naslovnice i nose oznaku nacrta. */
export const PRAVNO_OBJAVLJENO = false;
