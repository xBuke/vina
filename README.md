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
