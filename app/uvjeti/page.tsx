import type { Metadata } from "next";
import { PravnaStranica, Prodavatelj } from "@/components/Pravno";
import { PRAVNO_OBJAVLJENO } from "@/lib/tvrtka";

export const metadata: Metadata = { title: "Uvjeti korištenja · Podrum", robots: PRAVNO_OBJAVLJENO ? undefined : { index: false } };

export default function Uvjeti() {
  return (
    <PravnaStranica naslov="Uvjeti korištenja">
      <section><h2>1. Tko pruža uslugu</h2><p>Podrum je web aplikacija za evidenciju podruma vinarije. Uslugu pruža:</p><Prodavatelj /></section>
      <section><h2>2. Za koga je usluga</h2><p>Usluga je namijenjena vinarijama i drugim poslovnim korisnicima. Osoba koja otvara vinariju u aplikaciji potvrđuje da to čini u okviru svoje djelatnosti i da je ovlaštena prihvatiti ove uvjete u ime vinarije.</p></section>
      <section><h2>3. Račun i pristup</h2><ul><li>Prijava je kodom koji stiže na e-mail; lozinke nema. Odgovoran si za pristup svom e-mailu.</li><li>Vlasnik vinarije poziva druge osobe kodom vinarije i odgovara za to koga je pozvao.</li><li>Svaki upis nosi ime osobe koja ga je napravila i ostaje u dnevniku.</li></ul></section>
      <section><h2>4. Demo</h2><p>Demo je besplatan i sadrži izmišljenu vinariju. Svaki korisnik dobiva vlastitu kopiju. Demo kopije možemo obrisati nakon duljeg nekorištenja.</p></section>
      <section><h2>5. Cijena i plaćanje</h2><ul><li>Pretplata je 49 € mjesečno ili 499 € godišnje po vinariji, s neograničenim brojem korisnika.</li><li>MangAI nije u sustavu PDV-a, pa se PDV ne obračunava (članak 90. Zakona o porezu na dodanu vrijednost). Navedena cijena je konačna.</li><li>Plaća se karticom preko Stripea. Pretplata se automatski obnavlja na kraju svakog razdoblja dok je ne otkažeš.</li><li>Račun stiže na e-mail. Porezni tretman ovisi o državi i statusu kupca i prikazuje se na računu.</li><li>Promjenu cijene najavljujemo e-mailom najmanje 30 dana unaprijed; vrijedi od sljedećeg razdoblja.</li></ul></section>
      <section><h2>6. Otkazivanje</h2><p>Pretplatu možeš otkazati u bilo kojem trenutku kroz „Upravljaj pretplatom”. Pristup traje do kraja plaćenog razdoblja. Već plaćeno razdoblje se ne vraća, osim ako je usluga bila nedostupna našom krivnjom.</p></section>
      <section><h2>7. Tvoji podaci</h2><p>Podaci koje upišeš (posude, vina, analize, berba, prodaja) pripadaju vinariji. U svakom trenutku ih možeš izvesti u Excel. Nakon prestanka pretplate podatke čuvamo još 90 dana da ih možeš izvesti ili obnoviti pretplatu, a zatim ih brišemo, osim onoga što moramo čuvati po zakonu. Kako obrađujemo osobne podatke piše u <a href="/privatnost">Pravilima privatnosti</a>.</p></section>
      <section><h2>8. Dostupnost i nadogradnje</h2><p>Aplikaciju stalno nadograđujemo i nove mogućnosti dobivaš bez doplate. Trudimo se da bude dostupna bez prekida, ali ne jamčimo neprekidan rad: mogući su kratki prekidi zbog održavanja ili kvara kod pružatelja infrastrukture.</p></section>
      <section><h2>9. Točnost evidencija i obrazaca</h2><p>Aplikacija računa stanja iz onoga što upišeš. Izračuni za službene obrasce pomoć su pri popunjavanju; za točnost podataka koje predaješ nadležnim tijelima odgovara vinarija.</p></section>
      <section><h2>10. Odgovornost</h2><p>Ne odgovaramo za izmaklu dobit ni za posrednu štetu. Naša ukupna odgovornost ograničena je na iznos koji je vinarija platila za uslugu u 12 mjeseci prije događaja, osim u slučajevima u kojima zakon ne dopušta ograničenje.</p></section>
      <section><h2>11. Prestanak s naše strane</h2><p>Pristup možemo obustaviti ako se usluga koristi protivno ovim uvjetima ili zakonu, ili ako pretplata nije plaćena. Prije toga se javljamo e-mailom, osim kad je hitno radi sigurnosti.</p></section>
      <section><h2>12. Izmjene uvjeta</h2><p>Bitne izmjene najavljujemo e-mailom najmanje 30 dana unaprijed. Ako se ne slažeš, možeš otkazati pretplatu prije nego što izmjene stupe na snagu.</p></section>
      <section><h2>13. Pravo i sporovi</h2><p>Primjenjuje se pravo Republike Hrvatske. Sporove pokušavamo riješiti dogovorom, a ako to ne uspije, nadležan je sud prema sjedištu pružatelja usluge.</p></section>
    </PravnaStranica>
  );
}
