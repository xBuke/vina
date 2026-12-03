"use client";
import { tr } from "@/lib/i18n";
import { Kontakt, pokreniVodic } from "./Vodic";
const STEPS: [string, string][] = [
  ["Pregled", "Prvi ekran: koliko je vina u podrumu, boca na zalihi, berba, prodaja i zadaci. Pod „Treba pažnju” je sve što traži reakciju: temperatura izvan granica, kasni zadatak, karenca, ambalaža pri kraju, boce spremne za prodaju. Dodirni stavku i otvara se točno ono što treba."],
  ["Novi unos", "Tipka „Novi unos” gore desno (na mobitelu dolje) je prečac za sve: pretakanje, punjenje boca, analizu, sredstvo, dovoz grožđa, prskanje, prodaju, zadatak, nabavu ambalaže."],
  ["Podrum", "Prostorije s tankovima i bačvama, nacrtane prema veličini i obojane bojom vina. Upiši oznaku (npr. B4) ili ime vina u tražilicu. Dodirni posudu i otvara se kartica sa svim radnjama, analizama, temperaturom i poviješću."],
  ["Pretakanje i kupaže", "Odaberi kamo ide vino i koliko litara. Prije spremanja vidiš rečenicu što će se dogoditi. Ako u odredištu već ima drugog vina, aplikacija pita kako se zove kupaža."],
  ["Analize, sredstva i temperatura", "„Upiši analizu” prima osnovne i 30-ak dodatnih parametara. „Dodaj sredstvo” sam izračuna grame iz doze, a isto sredstvo možeš dodati u više posuda odjednom. Temperaturu upisuješ ručno, a granice postaviš po tanku."],
  ["Punjenje boca", "„Napuni boce” skida litre iz tanka i, ako je ambalaža upisana, sama skida boce, čepove, kapice, etikete i kartone. Biraš ide li vino odmah u prodaju ili odležava do planiranog datuma."],
  ["Skladište", "Boce na odležavanju sa datumom punjenja, mjestom i planiranim izlaskom; kad su spremne, „Pusti u prodaju”. Boce koje već imaš upišeš tipkom „Unesi postojeće boce”. Pod „Ambalaža” upisuješ nabavu i inventuru."],
  ["Prodaja i arhiva", "U Prodaji su boce na zalihi, prodaja kupcima i promet. Arhivska vina vodiš u Arhivi: mjesto, kušanja s ocjenom i svaki izlaz. E-etikete prave QR kod sa sastojcima za boce."],
  ["Vinograd", "Table na karti (klik na ARKOD parcelu, crtanje ili uvoz datoteke), prskanja s karencom i ispisom za inspekciju, uzorci grožđa i krivulja dozrijevanja. „Satelit” pokazuje koliko je koja tabla zelena kroz godinu i javlja kad neka zaostaje."],
  ["Berba i otkup", "Svaki dovoz na vagu je jedan upis: tabla ili dobavljač, sorta, kilogrami, Babo i cijena. Za dobavljače se vodi dug, isplate i otkupni list za ispis."],
  ["Zadaci", "Enolog zada posao s rokom i osobom, podrumar ga na mobitelu označi gotovim. Zadatak se može vezati uz posudu ili tablu. U prikazu „Kalendar” vidiš mjesec unaprijed, a posao koji se ponavlja zadaš iz predloška odjednom za više datuma."],
  ["Trošak po boci", "Uz vino upišeš grožđe, a za godište rad i režije; opći troškovi se dijele na vina po litrama. Ambalaža se uzima iz nabava i punjenja u Skladištu. Dobiješ trošak litre i boce svakog vina i razliku prema prodajnoj cijeni."],
  ["Bez interneta", "Kad u podrumu nema signala, pretakanja, sredstva, analize i bilješke spremaju se na mobitelu i šalju se sami kad se veza vrati. Ako je netko u međuvremenu promijenio istu posudu, unos se ne šalje nego te aplikacija pita što s njim. Ostalo (prodaja, punjenje, zadaci) traži vezu."],
  ["Uvoz iz Excela", "U vodiču „Složi podrum” i u Postavkama možeš učitati tablicu s posudama, vinima i stanjem. U „Novi unos” je „Analize iz datoteke” za izvještaj laboratorija ili izvoz s uređaja. Prije spremanja uvijek vidiš što će se upisati."],
  ["Izvještaji", "Izjava o zalihama, berbi i proizvodnji složene kako ih traži AGRONET, plus izvoz svega u Excel."],
  ["Greška?", "Nakon svakog spremanja dolje se pojavi „Poništi”. Poništiti možeš i kasnije, iz Dnevnika ili kartice posude. Ništa se ne briše: u Dnevniku se uvijek vidi tko je što i kada upisao."],
  ["Novi ljudi", "U Postavkama je kod vinarije. Pošalji ga enologu ili podrumaru, a oni se prijave svojim e-mailom i upišu kod."],
];

export default function Pomoc() {
  return (
    <div className="max-w-2xl">
      <p className="rounded-2xl border border-line bg-white px-4 py-3 mb-3 text-[15px]"><b>{tr("Aplikaciju stalno nadograđujemo.")}</b>{" "}{tr("Nove mogućnosti dobivaš čim izađu, bez instalacije i bez doplate. Fali ti nešto? Javi nam.")}</p>
      <div className="grid sm:grid-cols-2 gap-3 mb-5">
        <button onClick={pokreniVodic} className="text-left rounded-2xl border border-line bg-white p-4 hover:bg-stone-50">
          <b className="block text-[16.5px] mb-0.5">{tr("Vodič kroz aplikaciju")}</b>
          <span className="text-mute text-[14.5px]">{tr("Korak po korak kroz sve dijelove, za dvije minute.")}</span>
        </button>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <b className="block text-[16.5px] mb-0.5 text-emerald-950">{tr("Unijet ćemo podatke za vas")}</b>
          <span className="block text-emerald-900 text-[14.5px] mb-2.5">{tr("Pošaljite Excel, bilježnicu ili fotografije papira i sve ćemo unijeti.")}</span>
          <Kontakt />
        </div>
      </div>
      
      <ol className="space-y-3">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="rounded-2xl border border-line p-4 grid grid-cols-[2.5rem_1fr] gap-3">
            <span className="w-10 h-10 rounded-full bg-wine text-white grid place-items-center font-bold">{i + 1}</span>
            <div><div className="font-bold text-lg">{tr(t)}</div><p className="text-[16px]">{tr(d)}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
