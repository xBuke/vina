// Podaci o prodavatelju za Uvjete korištenja i Pravila privatnosti. Jedno mjesto, da se ne razilaze.
export const TVRTKA = {
  naziv: "MangAI, obrt za računalno programiranje i savjetovanje",
  vlasnik: "Marko Škorić",
  adresa: "Vukovarska 5, 20340 Ploče, Hrvatska",
  /** OIB upisati prije objave; dok je prazan, ne prikazuje se */
  oib: "",
  /** matični broj obrta (javno na mangai.hr) */
  mbo: "99415437",
  email: "marko@mangai.hr",
  telefon: "+385 92 355 7476",
  /** datum od kojeg dokumenti vrijede (upisati na dan objave) */
  vrijediOd: "3. 12. 2026.",
};
/** false = nacrt: stranice postoje na /uvjeti i /privatnost, ali nisu povezane s naslovnice i nose oznaku nacrta. */
export const PRAVNO_OBJAVLJENO = true;
