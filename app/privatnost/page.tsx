import type { Metadata } from "next";
import { PravnaStranica, Prodavatelj } from "@/components/Pravno";
import { PRAVNO_OBJAVLJENO, TVRTKA } from "@/lib/tvrtka";

export const metadata: Metadata = { title: "Pravila privatnosti · Podrum", robots: PRAVNO_OBJAVLJENO ? undefined : { index: false } };

export default function Privatnost() {
  return (
    <PravnaStranica naslov="Pravila privatnosti">
      <section><h2>1. Tko obrađuje podatke</h2><Prodavatelj /><p>Za podatke o tvom korisničkom računu i plaćanju mi smo voditelj obrade. Za podatke koje vinarija upisuje u aplikaciju (uključujući imena zaposlenika, kupaca i dobavljača) vinarija je voditelj obrade, a mi izvršitelj koji ih obrađuje samo radi pružanja usluge.</p></section>
      <section><h2>2. Koje podatke obrađujemo</h2><ul>
        <li><b>Račun:</b> e-mail adresa, ime koje upišeš, vrijeme prijave.</li>
        <li><b>Vinarija:</b> naziv i sve što upišeš u evidenciju: posude, vina, analize, berba, table, prodaja, kupci i dobavljači.</li>
        <li><b>Dnevnik:</b> tko je što i kada upisao ili promijenio.</li>
        <li><b>Plaćanje:</b> status i razdoblje pretplate. Podatke o kartici vidi i čuva samo Stripe.</li>
        <li><b>Tehnički podaci:</b> IP adresa i podaci o pregledniku u zapisima poslužitelja; država iz koje dolazi zahtjev, samo da na naslovnici predložimo primjer za tu državu.</li>
      </ul></section>
      <section><h2>3. Zašto i na temelju čega</h2><ul>
        <li>Pružanje usluge i naplata: izvršenje ugovora.</li>
        <li>Računi i knjigovodstvo: zakonska obveza.</li>
        <li>Sigurnost, sprečavanje zloupotrebe i poboljšanje aplikacije: legitimni interes.</li>
      </ul><p>Podatke ne prodajemo i ne koristimo za oglašavanje.</p></section>
      <section><h2>4. Kome ih povjeravamo</h2><ul>
        <li><b>Supabase</b>: baza podataka i prijava, poslužitelji u Europskoj uniji.</li>
        <li><b>Vercel</b>: poslužitelj web aplikacije.</li>
        <li><b>Stripe</b>: naplata karticom.</li>
        <li><b>Google Fonts</b>: fontovi stranice se učitavaju s Googleovih poslužitelja.</li>
        <li><b>Open-Meteo</b> i pružatelj satelitskih snimaka: prognoza i snimke za lokaciju vinograda, ako je ucrtaš; šalju se samo koordinate.</li>
      </ul><p>Neki od tih pružatelja mogu obrađivati podatke izvan Europskoga gospodarskog prostora; tada se prijenos temelji na standardnim ugovornim klauzulama ili odluci o primjerenosti.</p></section>
      <section><h2>5. Koliko dugo čuvamo</h2><ul>
        <li>Podatke vinarije: dok traje pretplata i 90 dana nakon prestanka.</li>
        <li>Demo kopije: do brisanja zbog nekorištenja.</li>
        <li>Račune i podatke o plaćanju: koliko traže porezni propisi.</li>
      </ul></section>
      <section><h2>6. Kolačići i lokalna pohrana</h2><p>Ne koristimo kolačiće za praćenje ni oglašavanje. U pregledniku čuvamo samo ono što je nužno za rad: prijavu, odabrani jezik, državu i postavke prikaza.</p></section>
      <section><h2>7. Tvoja prava</h2><p>Imaš pravo na pristup, ispravak, brisanje, ograničenje obrade, prenosivost podataka i prigovor. Javi se na <a href={`mailto:${TVRTKA.email}`}>{TVRTKA.email}</a> i odgovaramo u roku od 30 dana. Pritužbu možeš podnijeti i nadzornom tijelu: u Hrvatskoj je to Agencija za zaštitu osobnih podataka (AZOP), a u drugim državama nadležno tijelo te države.</p></section>
      <section><h2>8. Sigurnost</h2><p>Promet je šifriran, pristup podacima vinarije imaju samo osobe koje je vinarija pozvala, a svaka promjena ostaje zapisana u dnevniku.</p></section>
      <section><h2>9. Izmjene</h2><p>Bitne izmjene ovih pravila najavljujemo e-mailom prije nego što stupe na snagu.</p></section>
    </PravnaStranica>
  );
}
