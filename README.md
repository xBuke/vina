# Podrum

Web aplikacija za evidenciju podruma vinarije: tankovi i bačve na vizualnom planu, pretakanja, kupaže, punjenje, analize, enološka sredstva, berba po danima i tablama, prodaja boca i rinfuze s cijenama, te dnevnik svih unosa (tko, što, kada) koji se ne može brisati.

- Next.js 15 + Tailwind 4, Supabase (Postgres, prijava kodom na e-mail, RLS), Vercel
- Tablice u bazi imaju prefiks `podrum_`. Stanje posuda mijenja se samo preko funkcije `podrum_operacija`, a poništava preko `podrum_ponisti`.
- Varijable okruženja: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Izrada i održavanje: MangAI

## Tržišta, jezici i demo

- **Tržište** (`lib/trzista.ts`) određuje demonstracijsku vinariju, valutu zapisa i dostupne obrasce. **Jezik** (`lib/jezici.ts`) određuje samo tekst sučelja. Biraju se odvojeno.
- Poveznice: `/?market=hr|si|rs|ba|me|mk|al`, po želji i `&lang=hr|en|sl|sr|mk|sq`. Redoslijed: poveznica, raniji ručni izbor, prijedlog prema državi (bez GPS-a).
- **Demo predlošci** su u `lib/predlosci.ts`. Iz njih se crta plan na naslovnici i generira SQL za bazu: `npm run demo:sql` upisuje `supabase/migrations/…_podrum_regionalni_demo.sql`. `npm run provjera` provjerava tipove i je li migracija usklađena s predlošcima.
- Crtež posuda je u `components/Vessel.tsx`, pločice plana u `components/PlanPodruma.tsx`. Pregled svih oblika i stanja bez prijave: `/posude`.

## Trošak po boci, rad bez interneta, uvozi, kalendar

- **Trošak po boci** (`lib/troskovi.ts`, `components/Troskovi.tsx`): tablica `podrum_troskovi`. Trošak uz vino ili opći trošak godišta (dijeli se po litrama). Ambalaža se računa iz nabava i punjenja. Dok tablice nema u bazi, ekran se ne nudi (`imaDio("troskovi")`).
- **Rad bez interneta** (`lib/offline.ts`, `components/Veza.tsx`, `public/sw.js`): snimka stanja u IndexedDB, red unosa u `localStorage`, slanje redom kad se veza vrati. Prije slanja se provjerava je li posuda u stanju u kojem je bila pri unosu. Bez veze rade samo unosi kroz `podrum_operacija`.
- **Uvoz iz Excela** (`lib/uvoz.ts`, `components/Uvoz.tsx`) i **analize iz datoteke** (`lib/uvoz-analiza.ts`, `components/UvozAnaliza.tsx`): čitanje i plan su čiste funkcije, spremanje je u komponenti.
- **Kalendar i predlošci zadataka** (`components/Kalendar.tsx`, `lib/zadaci-predlosci.ts`): vlastiti predlošci su u `podrum_vinarije.podaci.predlosci_zadataka`.
- Migracije koje treba primijeniti redom: `20261203190000_podrum_troskovi.sql`, `20261203191000_podrum_demo_troskovi.sql`, `20261203200000_podrum_operacija_id.sql`.
- Prijevodi novih dijelova su u `lib/tekst/novo.ts`.
