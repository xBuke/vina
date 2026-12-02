const STEPS: [string, string][] = [
  ["Plan podruma", "Na prvom ekranu su prostorije. Dodirni prostoriju da je otvoriš i vidiš tankove i bačve, nacrtane prema veličini i obojane bojom vina. „Popis” umjesto „Plan” pokazuje iste posude kao tablicu."],
  ["Pronađi vino", "Upiši u tražilicu oznaku tanka (npr. B4) ili ime vina (npr. Pošip). Ili otvori „Vina u podrumu” i dodirni vino: na planu ostaju samo njegove posude."],
  ["Otvori posudu", "Dodirni tank ili bačvu. Otvara se kartica s količinom, vinom i gumbima za sve radnje."],
  ["Pretoči", "Odaberi u koju posudu ide vino i koliko litara. Prije spremanja vidiš rečenicu što će se dogoditi. Ako u odredištu već ima drugog vina, aplikacija pita kako se zove kupaža."],
  ["Bačve", "Gumb „Napuni bačve” na tanku puni više bačava odjednom. Na planu, kod svake skupine bačava, gumb „Pretoči sve” prazni cijelu skupinu u jedan tank."],
  ["Analize i sredstva", "„Upiši analizu” prima Babo, ostatak šećera, kiseline, pH i YAN, i iz vlastitog mjerenja i iz laboratorija. „Dodaj sredstvo” sam izračuna grame iz doze."],
  ["Boce i prodaja", "„Napuni boce” skida litre iz tanka i dodaje boce na zalihu. Standardna boca od 0,75 L je već odabrana, a ostali formati (do 18 L) su pod „Drugi format”. Boce prodaješ u kartici Prodaja, a rinfuzu iz kartice tanka."],
  ["Arhiva", "U Više → Arhiva vodiš arhivska vina: boce sa zalihe prebaciš tipkom „U arhivu”, a stara godišta upišeš ručno. Mjesto (regal, polica) upisuješ kako želiš. Za svako vino bilježiš kušanja s ocjenom i svaki izlaz: prodaju, poklon, natjecanje."],
  ["Berba", "Svaki dovoz grožđa na vagu je jedan upis: datum, tabla ili dobavljač, sorta, kilogrami i Babo. Zbroj po sortama i danima radi se sam."],
  ["Greška?", "Nakon svakog spremanja dolje se pojavi „Poništi”. Poništiti možeš i kasnije, iz Dnevnika ili kartice posude. Ništa se ne briše: u Dnevniku se uvijek vidi tko je što i kada upisao."],
  ["Novi ljudi", "U Postavkama je kod vinarije. Pošalji ga enologu ili podrumaru, a oni se prijave svojim e-mailom i upišu kod."],
];

export default function Pomoc() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-[32px] font-bold leading-tight mb-4">Kako se koristi</h1>
      <ol className="space-y-3">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="rounded-2xl border border-line p-4 grid grid-cols-[2.5rem_1fr] gap-3">
            <span className="w-10 h-10 rounded-full bg-wine text-white grid place-items-center font-bold">{i + 1}</span>
            <div><div className="font-bold text-lg">{t}</div><p className="text-[16px]">{d}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
