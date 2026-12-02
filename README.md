# Podrum

Web aplikacija za evidenciju podruma vinarije: tankovi i bačve na vizualnom planu, pretakanja, kupaže, punjenje, analize, enološka sredstva, berba po danima i tablama, prodaja boca i rinfuze s cijenama, te dnevnik svih unosa (tko, što, kada) koji se ne može brisati.

- Next.js 15 + Tailwind 4, Supabase (Postgres, prijava kodom na e-mail, RLS), Vercel
- Tablice u bazi imaju prefiks `podrum_`. Stanje posuda mijenja se samo preko funkcije `podrum_operacija`, a poništava preko `podrum_ponisti`.
- Varijable okruženja: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Izrada i održavanje: MangAI
