// Jezik sučelja. Odvojen je od tržišta (lib/trzista.ts): srpski demo se može gledati na engleskom,
// slovenski na hrvatskom. Ovdje su tekstovi naslovnice, plana podruma i prijave na šest jezika.
// Ostatak aplikacije iza prijave zasad je na hrvatskom.
import { PRIJAVA, type PrijavaTekst } from "./tekst/prijava";

export type Jezik = "hr" | "en" | "sl" | "sr" | "mk" | "sq";

export const JEZICI: { kod: Jezik; naziv: string }[] = [
  { kod: "hr", naziv: "Hrvatski" },
  { kod: "en", naziv: "English" },
  { kod: "sl", naziv: "Slovenščina" },
  { kod: "sr", naziv: "Srpski" },
  { kod: "mk", naziv: "Македонски" },
  { kod: "sq", naziv: "Shqip" },
];
const jest = (s: string | null | undefined): Jezik | null => (JEZICI.some((j) => j.kod === s) ? (s as Jezik) : null);

/** Jezik koji je posjetitelj sam odabrao (ili je zadan u poveznici ?lang=en). */
export function odabraniJezik(): Jezik | null {
  try {
    const u = jest(new URLSearchParams(location.search).get("lang"));
    if (u) return u;
    return jest(localStorage.getItem("podrum-jezik"));
  } catch { return null; }
}
/** Prijedlog iz jezika preglednika. Vraća null ako preglednik ne govori nijedan jezik regije. */
export function jezikPreglednika(): Jezik | null {
  try {
    const n = (navigator.language || "").toLowerCase();
    if (n.startsWith("sl")) return "sl";
    if (n.startsWith("sr") || n.startsWith("bs") || n.startsWith("cnr")) return "sr";
    if (n.startsWith("mk")) return "mk";
    if (n.startsWith("sq")) return "sq";
    if (n.startsWith("hr")) return "hr";
    if (n.startsWith("en")) return "en";
    return null;
  } catch { return null; }
}
/** Redoslijed: vlastiti izbor, jezik preglednika, pa jezik koji predlaže tržište. */
export function pocetniJezik(prijedlogTrzista?: Jezik): Jezik {
  return odabraniJezik() || jezikPreglednika() || prijedlogTrzista || "en";
}
export function spremiJezik(j: Jezik) {
  try { localStorage.setItem("podrum-jezik", j); } catch {}
  try { document.documentElement.lang = j; } catch {}
}

export type PlanTekst = {
  prazno: string; nepoznato: string; puna: string; prazna: string; od: string; bacva: string;
  oblik: { inox: string; beton: string; jaje: string; bacva: string; drvo: string; neutral: string };
  status: { brett: string; reparirana: string; otpis: string };
  kratko: { brett: string; reparirana: string; otpis: string };
  mjerka: string; znakovi: string;
};
type Tijek = { iz: string; u: string; l: string; vino: string; boca: string };
export type Tekst = {
  nav: { prijava: string; drzava: string; jezik: string };
  hero: { naslov: string; podnaslov: string; demo: string; sitno: string; plan: (vinarija: string, mjesto: string) => string; dodirni: string; cinjenice: string[] };
  prijedlog: { pitanje: (drzava: string) => string; da: string; ne: string; odakle: string };
  sazetak: { vino: string; kolicina: string; kapacitet: string; slobodno: string; uDemu: string };
  tijek: { naslov: string; uvod: string; k1: (x: Tijek) => [string, string]; k2: (x: Tijek) => [string, string]; k3: (x: Tijek) => [string, string]; jos: string; nadogradnje: string };
  /** krug jedne berbe: osam koraka, [naziv, kada, što se tada upisuje] */
  ciklus: { naslov: string; uvod: string; krug: [string, string, string][]; opet: string };
  uvoz: { naslov: string; usluga: [string, string]; sam: [string, string] };
  drzava: { naslov: (d: string) => string; puni: (v: string, m: string) => string; zajednicki: (v: string) => string; izjave: string; pilot: string; valuta: (z: string) => string };
  cijena: { naslov: string; mj: string; god: string; mjPo: string; godPo: string; napomena: string; odvojeno: string; kreniMj: string; kreniGod: string; kako: string; demo: string };
  pitanja: { naslov: string; lista: [string, string][] };
  kontakt: { naslov: string; tekst: string };
  podnozje: string;
  /** napomena da je aplikacija iza prijave na hrvatskom; prazno za hrvatski */
  appJezik: string;
  demoNema: { naslov: string; tekst: (v: string) => string; zajednicki: string; natrag: string };
  /** put do plaćanja nakon „Kreni mjesečno/godišnje”: tri koraka */
  kupnja: { mj: string; god: string; koraci: [string, string, string]; opis: string };
  plan: PlanTekst;
  login: PrijavaTekst;
};

const hr: Tekst = {
  nav: { prijava: "Prijava", drzava: "Država", jezik: "Jezik" },
  hero: {
    naslov: "Cijeli podrum na jednom mjestu.",
    podnaslov: "Vidi što je u svakom tanku, koliko boca odležava i što je spremno za prodaju. Upisuješ s mobitela, između dva tanka.",
    demo: "Otvori ovaj podrum u demu",
    sitno: "Otvara se odmah, bez prijave i bez kartice. Dobivaš svoju kopiju.",
    plan: (v, m) => `${v}, ${m}. Izmišljena vinarija za demo.`,
    dodirni: "Dodirni posudu",
    cinjenice: ["49 € mjesečno za cijelu vinariju, bez ograničenja broja korisnika", "Tankove, vina i stanje unesemo mi iz tvog Excela ili bilježnice", "Radi na mobitelu i računalu, bez instalacije"],
  },
  prijedlog: { pitanje: (d) => `Vinarija ti je u državi ${d}?`, da: "Pokaži taj primjer", ne: "Ne", odakle: "Odakle je tvoja vinarija?" },
  sazetak: { vino: "Vino", kolicina: "U posudi", kapacitet: "Stane", slobodno: "Slobodno", uDemu: "U demu ovu posudu možeš pretočiti, napuniti u boce ili joj upisati analizu." },
  tijek: {
    naslov: "Od tanka do boce u tri upisa",
    uvod: "Svaki upis traje nekoliko dodira. Stanje posuda i boca aplikacija računa sama, a sve se može poništiti.",
    k1: (x) => ["Pretakanje", `${x.l} L vina ${x.vino} iz ${x.iz} u prazan ${x.u}. ${x.iz} ostaje prazan, ${x.u} pokazuje ${x.l} L.`],
    k2: (x) => ["Punjenje", `Iz ${x.u} napuniš ${x.boca} boca od 0,75 L. Tank se isprazni, a ambalaža se sama skine sa zalihe.`],
    k3: (x) => ["Stanje boca", `${x.boca} boca odležava s datumom punjenja. Kad ih pustiš, pojave se u prodaji.`],
    jos: "U istoj aplikaciji su i analize uz svako vino, berba po dovozima, otkup grožđa, prodaja i dnevnik koji se ne briše.",
    nadogradnje: "Aplikaciju stalno nadograđujemo. Nove mogućnosti dobivaš čim izađu, bez instalacije i bez doplate.",
  },
  ciklus: { naslov: "Godina vina, od rezidbe do boce", uvod: "Svaka berba prođe isti krug, a dok jedna odležava, druga već raste. Podrum prati cijeli krug na jednom mjestu. Dodirni korak i vidi što tada upisuješ.", krug: [["Rezidba", "zima", "Posao u vinogradu zadaš kao zadatak po tabli, s rokom i osobom. Table su ucrtane na satelitskoj karti, s površinom i brojem trsova."], ["Zaštita", "proljeće i ljeto", "Svako prskanje s tablom, sredstvom i dozom. Aplikacija broji karencu i upozorava da se ne bere prije isteka, a evidenciju ispišeš za inspekciju."], ["Dozrijevanje", "srpanj i kolovoz", "Satelitska snimka pokazuje koliko je koja tabla zelena i javlja kad neka zaostaje. Uzorci grožđa crtaju krivulju šećera i kiselina, uz prognozu za vinograd."], ["Berba i otkup", "kolovoz do listopada", "Svaki dovoz na vagu je jedan upis: tabla, sorta, kilogrami i šećer. Za kupljeno grožđe vodiš dobavljača, cijenu, dug, isplate i otkupni list."], ["Vrenje", "jesen", "Temperatura po tanku s granicama i upozorenjem, sredstva s dozom koju aplikacija preračuna u grame, analize mošta i mladog vina."], ["Pretakanje i odležavanje", "zima i dalje", "Pretakanja i kupaže u nekoliko dodira. Svaka bačva ima karticu s hrastom, paljenjem i upozorenjem na Brett. Inventura podruma s mobitelom."], ["Punjenje", "kad je vino spremno", "Punjenje skida litre iz tanka, a boce, čepove, kapice, etikete i kartone sa zalihe. Vidiš inventuru ambalaže i što treba naručiti. Boce odležavaju do datuma koji zadaš."], ["Prodaja", "cijele godine", "Boce i rinfuza s cijenama, kupci i promet po mjesecima. Arhivska vina s kušanjima i e-etikete s QR kodom."]], opet: "A u vinogradu je opet vrijeme za rezidbu." },
  uvoz: {
    naslov: "Kako počinješ sa svojim podacima",
    usluga: ["Mi unesemo umjesto tebe", "Pošalji Excel, bilježnicu ili fotografije papira s popisom tankova, vina i stanja. Unesemo ih, a ti provjeriš. To je usluga pri uvođenju i uključena je u pretplatu."],
    sam: ["Ili složiš sam", "Vodič u pet koraka: prostorije, tankovi, bačve, vina, stanje. Ili učitaj svoju Excel tablicu s posudama, vinima i stanjem: prije spremanja vidiš što će se dodati. Izvoz u Excel isto postoji."],
  },
  drzava: {
    naslov: (d) => `Što je spremno za državu ${d}`,
    puni: (v, m) => `Demo otvara ${v} (${m}), s lokalnim sortama i nazivima.`,
    zajednicki: (v) => `Demo otvara zajednički operativni primjer ${v}: plan podruma, pretakanja, punjenje, analize i prodaja rade jednako.`,
    izjave: "Aplikacija iz upisa slaže podatke za Izjavu o berbi, zalihama i proizvodnji (AGRONET), a table dodaješ klikom na ARKOD parcelu.",
    pilot: "Nacionalne evidencije za ovu državu su u pripremi. Hrvatski obrasci se ovdje ne prikazuju, a izvoz u Excel radi za sve podatke.",
    valuta: (z) => `Prodaju vina i otkup grožđa vodiš u svojoj valuti (${z}). Iznosi se prikazuju u valuti u kojoj su upisani, bez preračunavanja.`,
  },
  cijena: {
    naslov: "Cijena", mj: "49 €", god: "499 €", mjPo: "mjesečno", godPo: "godišnje",
    napomena: "Plaćaš karticom, bez ugovora. Godišnje plaćanje ti uštedi 89 €.",
    odvojeno: "Pretplata se naplaćuje u eurima u svim državama. To nema veze s valutom u kojoj vodiš prodaju i otkup.",
    kreniMj: "Kreni mjesečno", kreniGod: "Kreni godišnje", demo: "Prvo isprobaj demo",
    kako: "Prijaviš se e-mailom, upišeš naziv vinarije i platiš karticom preko Stripea. Vinarija se otvara odmah, a otkazati možeš kad želiš.",
  },
  pitanja: {
    naslov: "Pitanja",
    lista: [
      ["Moram li nešto instalirati?", "Ne. Otvoriš stranicu na mobitelu ili računalu i prijaviš se kodom koji stigne na e-mail. Lozinke nema."],
      ["Što je u demu?", "Izmišljena vinarija s tankovima, bačvama, vinima i berbom, ista ona koju vidiš na vrhu ove stranice. Dobiješ svoju kopiju i radiš što želiš, nitko drugi to ne vidi."],
      ["Mogu li otvoriti i demo druge države?", "Možeš. Svaki primjer je zasebna kopija, pa ono što si radio u prvom ostaje netaknuto."],
      ["Tko vidi moje podatke?", "Samo ljudi koje ti pozoveš u svoju vinariju. Ne objavljujemo tko koristi Podrum: tvoju vinariju ne imenujemo nigdje bez tvog pristanka. Enolog i podrumar rade u istom podrumu, svaki sa svog mobitela."],
    ],
  },
  kontakt: { naslov: "Javi se", tekst: "Pitanje, popis tankova ili Excel pošalji na WhatsApp ili e-mail. Odgovara Marko." },
  podnozje: "Izrada i održavanje: MangAI · marko@mangai.hr",
  appJezik: "",
  demoNema: { naslov: "Ovaj demo još nije postavljen", tekst: (v) => `Primjer ${v} još nije upisan u bazu. Možeš otvoriti zajednički demo, radi jednako.`, zajednicki: "Otvori zajednički demo", natrag: "Natrag na naslovnicu" },
  plan: {
    prazno: "prazno", nepoznato: "nije upisano", puna: "puna", prazna: "prazna", od: "od", bacva: "Bačva",
    oblik: { inox: "inox tank", beton: "betonski tank", jaje: "betonsko jaje", bacva: "barrique bačva", drvo: "drvena posuda", neutral: "posuda" },
    status: { brett: "Sumnja na Brett", reparirana: "Reparirana", otpis: "Za otpis" },
    kratko: { brett: "Brett", reparirana: "rep.", otpis: "otpis" },
    mjerka: "Mjerka uz posudu pokazuje koliko je vina, u boji vina. Isprekidana mjerka: količina nije upisana.",
    znakovi: "Trokut s uskličnikom: sumnja na Brett. R: reparirana. Prekrižena: za otpis.",
  },
  kupnja: { mj: "Mjesečna pretplata, 49 €", god: "Godišnja pretplata, 499 €", koraci: ["E-mail", "Naziv vinarije", "Plaćanje karticom"], opis: "Upiši svoj e-mail i dobit ćeš kod za ulaz. Zatim upišeš naziv vinarije i platiš karticom preko Stripea." },
  login: PRIJAVA.hr,
};

const en: Tekst = {
  nav: { prijava: "Log in", drzava: "Country", jezik: "Language" },
  hero: {
    naslov: "Your whole cellar in one place.",
    podnaslov: "See what is in every tank, how many bottles are ageing and what is ready to sell. Log work from your phone, between two tanks.",
    demo: "Open this cellar in the demo",
    sitno: "Opens straight away, no sign-up and no card. You get your own copy.",
    plan: (v, m) => `${v}, ${m}. A made-up winery for the demo.`,
    dodirni: "Tap a vessel",
    cinjenice: ["€49 a month for the whole winery, with no limit on users", "We enter your tanks, wines and volumes from your Excel file or notebook", "Works on phone and computer, nothing to install"],
  },
  prijedlog: { pitanje: (d) => `Is your winery in ${d}?`, da: "Show that example", ne: "No", odakle: "Where is your winery?" },
  sazetak: { vino: "Wine", kolicina: "In the vessel", kapacitet: "Holds", slobodno: "Free", uDemu: "In the demo you can rack this vessel, bottle from it or add an analysis." },
  tijek: {
    naslov: "From tank to bottle in three entries",
    uvod: "Each entry takes a few taps. The app works out vessel and bottle stock itself, and anything can be undone.",
    k1: (x) => ["Racking", `${x.l} L of ${x.vino} from ${x.iz} into the empty ${x.u}. ${x.iz} is now empty, ${x.u} shows ${x.l} L.`],
    k2: (x) => ["Bottling", `You fill ${x.boca} bottles of 0.75 L from ${x.u}. The tank empties and packaging comes off stock by itself.`],
    k3: (x) => ["Bottle stock", `${x.boca} bottles are ageing, with their bottling date. Release them and they appear in sales.`],
    jos: "The same app keeps analyses with every wine, harvest by delivery, grape purchases, sales and a log that cannot be erased.",
    nadogradnje: "We keep improving the app. New features reach you as soon as they are released, with nothing to install and no extra charge.",
  },
  ciklus: { naslov: "A year of wine, from pruning to bottle", uvod: "Every vintage goes round the same circle, and while one is ageing the next is already growing. Podrum keeps the whole circle in one place. Tap a step to see what you record then.", krug: [["Pruning", "winter", "Vineyard work is set as a task per plot, with a deadline and a person. Plots are drawn on a satellite map, with area and vine count."], ["Plant protection", "spring and summer", "Every spraying with plot, product and dose. The app counts the withholding period and warns against picking early, and the record prints for inspections."], ["Ripening", "July and August", "Satellite imagery shows how green each plot is and flags one that falls behind. Grape samples draw the sugar and acid curve, with a forecast for the vineyard."], ["Harvest and grape purchases", "August to October", "Each delivery to the scale is one entry: plot, variety, kilograms and sugar. For bought grapes you keep the supplier, price, what is owed, payments and a purchase slip."], ["Fermentation", "autumn", "Temperature per tank with limits and a warning, additions with a dose the app converts to grams, analyses of must and young wine."], ["Racking and ageing", "winter onwards", "Racking and blending in a few taps. Every barrel has a card with oak, toast and a Brett warning. Cellar stocktake from your phone."], ["Bottling", "when the wine is ready", "Bottling takes litres out of the tank and bottles, corks, capsules, labels and cartons out of stock. You see packaging stock and what to order. Bottles age until the date you set."], ["Sales", "all year", "Bottles and bulk wine with prices, customers and monthly turnover. Library wines with tasting notes and QR e-labels."]], opet: "And in the vineyard it is time to prune again." },
  uvoz: {
    naslov: "Starting with your own data",
    usluga: ["We enter it for you", "Send your Excel file, notebook or photos of paper lists of tanks, wines and volumes. We enter them and you check. This is an onboarding service included in the subscription."],
    sam: ["Or set it up yourself", "A five-step guide: rooms, tanks, barrels, wines, volumes. Or load your own Excel sheet with vessels, wines and volumes: you see what will be added before saving. Export to Excel is there too."],
  },
  drzava: {
    naslov: (d) => `What is ready for ${d}`,
    puni: (v, m) => `The demo opens ${v} (${m}), with local varieties and names.`,
    zajednicki: (v) => `The demo opens the shared working example ${v}: the cellar plan, racking, bottling, analyses and sales all work the same.`,
    izjave: "The app prepares the figures for the Croatian harvest, stock and production declarations (AGRONET), and you add plots by clicking an ARKOD parcel.",
    pilot: "National records for this country are in preparation. Croatian forms are not shown here, and Excel export works for all data.",
    valuta: (z) => `You record wine sales and grape purchases in your own currency (${z}). Amounts are shown in the currency they were entered in, with no conversion.`,
  },
  cijena: {
    naslov: "Price", mj: "€49", god: "€499", mjPo: "per month", godPo: "per year",
    napomena: "Pay by card, no contract. Paying yearly saves you €89.",
    odvojeno: "The subscription is billed in euros in every country. It is separate from the currency you use for sales and purchases.",
    kreniMj: "Start monthly", kreniGod: "Start yearly", demo: "Try the demo first",
    kako: "Log in with your email, name your winery and pay by card through Stripe. Your winery opens straight away and you can cancel any time.",
  },
  pitanja: {
    naslov: "Questions",
    lista: [
      ["Do I need to install anything?", "No. Open the page on your phone or computer and log in with a code sent to your email. There is no password."],
      ["What is in the demo?", "A made-up winery with tanks, barrels, wines and a harvest, the same one shown at the top of this page. You get your own copy and nobody else sees it."],
      ["Can I open another country's demo too?", "Yes. Each example is a separate copy, so what you did in the first one stays untouched."],
      ["Who can see my data?", "Only the people you invite to your winery. We do not publish who uses Podrum: we never name your winery anywhere without your consent. Winemaker and cellar hand work in the same cellar, each from their own phone."],
    ],
  },
  kontakt: { naslov: "Get in touch", tekst: "Send a question, your tank list or an Excel file by WhatsApp or email. Marko answers." },
  podnozje: "Built and maintained by MangAI · marko@mangai.hr",
  appJezik: "The main screens are translated. Some forms are still in Croatian while we finish the translation.",
  demoNema: { naslov: "This demo is not set up yet", tekst: (v) => `The ${v} example is not in the database yet. You can open the shared demo, which works the same.`, zajednicki: "Open the shared demo", natrag: "Back to the home page" },
  plan: {
    prazno: "empty", nepoznato: "not entered", puna: "full", prazna: "empty", od: "of", bacva: "Barrel",
    oblik: { inox: "stainless tank", beton: "concrete tank", jaje: "concrete egg", bacva: "barrique barrel", drvo: "wooden vat", neutral: "vessel" },
    status: { brett: "Suspected Brett", reparirana: "Reconditioned", otpis: "To be written off" },
    kratko: { brett: "Brett", reparirana: "recond.", otpis: "write-off" },
    mjerka: "The gauge beside each vessel shows how much wine it holds, in the wine's colour. Dashed gauge: volume not entered.",
    znakovi: "Triangle with exclamation mark: suspected Brett. R: reconditioned. Crossed out: to be written off.",
  },
  kupnja: { mj: "Monthly subscription, €49", god: "Yearly subscription, €499", koraci: ["Email", "Winery name", "Card payment"], opis: "Enter your email and we will send you a login code. Then you name your winery and pay by card through Stripe." },
  login: PRIJAVA.en,
};

const sl: Tekst = {
  nav: { prijava: "Prijava", drzava: "Država", jezik: "Jezik" },
  hero: {
    naslov: "Vsa klet na enem mestu.",
    podnaslov: "Vidiš, kaj je v vsakem tanku, koliko steklenic zori in kaj je pripravljeno za prodajo. Vpisuješ s telefona, med dvema tankoma.",
    demo: "Odpri to klet v demu",
    sitno: "Odpre se takoj, brez prijave in brez kartice. Dobiš svojo kopijo.",
    plan: (v, m) => `${v}, ${m}. Izmišljena klet za demo.`,
    dodirni: "Dotakni se posode",
    cinjenice: ["49 € na mesec za vso klet, brez omejitve števila uporabnikov", "Tanke, vina in stanje vnesemo mi iz tvojega Excela ali zvezka", "Deluje na telefonu in računalniku, brez namestitve"],
  },
  prijedlog: { pitanje: (d) => `Je tvoja klet v državi ${d}?`, da: "Pokaži ta primer", ne: "Ne", odakle: "Od kod je tvoja klet?" },
  sazetak: { vino: "Vino", kolicina: "V posodi", kapacitet: "Prostornina", slobodno: "Prosto", uDemu: "V demu lahko to posodo pretočiš, napolniš v steklenice ali ji vpišeš analizo." },
  tijek: {
    naslov: "Od tanka do steklenice v treh vpisih",
    uvod: "Vsak vpis je nekaj dotikov. Stanje posod in steklenic aplikacija izračuna sama, vse pa se da razveljaviti.",
    k1: (x) => ["Pretok", `${x.l} L vina ${x.vino} iz ${x.iz} v prazen ${x.u}. ${x.iz} ostane prazen, ${x.u} kaže ${x.l} L.`],
    k2: (x) => ["Polnjenje", `Iz ${x.u} napolniš ${x.boca} steklenic po 0,75 L. Tank se izprazni, embalaža pa se sama odpiše z zaloge.`],
    k3: (x) => ["Stanje steklenic", `${x.boca} steklenic zori z datumom polnjenja. Ko jih sprostiš, se pokažejo v prodaji.`],
    jos: "V isti aplikaciji so tudi analize ob vsakem vinu, trgatev po dovozih, odkup grozdja, prodaja in dnevnik, ki se ne briše.",
    nadogradnje: "Aplikacijo nenehno nadgrajujemo. Nove možnosti dobiš takoj, ko izidejo, brez namestitve in brez doplačila.",
  },
  ciklus: { naslov: "Leto vina, od rezi do steklenice", uvod: "Vsak letnik gre skozi isti krog, in medtem ko eden zori, drugi že raste. Podrum spremlja ves krog na enem mestu. Dotakni se koraka in poglej, kaj takrat vpisuješ.", krug: [["Rez", "zima", "Delo v vinogradu zadaš kot nalogo po parceli, z rokom in osebo. Parcele so vrisane na satelitski karti, s površino in številom trt."], ["Varstvo", "pomlad in poletje", "Vsako škropljenje s parcelo, sredstvom in odmerkom. Aplikacija šteje karenco in opozori, da se ne trga pred iztekom, evidenco pa izpišeš za inšpekcijo."], ["Dozorevanje", "julij in avgust", "Satelitski posnetek pokaže, kako zelena je katera parcela, in sporoči, ko katera zaostaja. Vzorci grozdja rišejo krivuljo sladkorja in kislin, z napovedjo za vinograd."], ["Trgatev in odkup", "avgust do oktober", "Vsak dovoz na tehtnico je en vpis: parcela, sorta, kilogrami in sladkor. Za kupljeno grozdje vodiš dobavitelja, ceno, dolg, izplačila in odkupni list."], ["Vrenje", "jesen", "Temperatura po tanku z mejami in opozorilom, sredstva z odmerkom, ki ga aplikacija preračuna v grame, analize mošta in mladega vina."], ["Pretoki in zorenje", "zima in naprej", "Pretoki in zvrsti v nekaj dotikih. Vsak sod ima kartico s hrastom, ožganostjo in opozorilom na Brett. Inventura kleti s telefonom."], ["Polnjenje", "ko je vino pripravljeno", "Polnjenje odpiše litre iz tanka ter steklenice, zamaške, kapice, etikete in kartone z zaloge. Vidiš inventuro embalaže in kaj je treba naročiti. Steklenice zorijo do datuma, ki ga določiš."], ["Prodaja", "vse leto", "Steklenice in odprto vino s cenami, kupci in promet po mesecih. Arhivska vina s pokušinami in e-etikete s kodo QR."]], opet: "V vinogradu pa je spet čas za rez." },
  uvoz: {
    naslov: "Kako začneš s svojimi podatki",
    usluga: ["Vnesemo namesto tebe", "Pošlji Excel, zvezek ali fotografije seznamov tankov, vin in stanja. Vnesemo jih, ti pa preveriš. To je storitev ob uvedbi in je vključena v naročnino."],
    sam: ["Ali postaviš sam", "Vodnik v petih korakih: prostori, tanki, sodi, vina, stanje. Ali naloži svojo Excelovo tabelo s posodami, vini in stanjem: pred shranjevanjem vidiš, kaj bo dodano. Na voljo je tudi izvoz v Excel."],
  },
  drzava: {
    naslov: (d) => `Kaj je pripravljeno za državo ${d}`,
    puni: (v, m) => `Demo odpre ${v} (${m}), z lokalnimi sortami in imeni.`,
    zajednicki: (v) => `Demo odpre skupni delovni primer ${v}: načrt kleti, pretoki, polnjenje, analize in prodaja delujejo enako.`,
    izjave: "Aplikacija iz vpisov pripravi podatke za hrvaške izjave o trgatvi, zalogah in pridelavi (AGRONET), parcele pa dodaš s klikom na parcelo ARKOD.",
    pilot: "Nacionalne evidence za to državo so v pripravi. Hrvaški obrazci se tu ne prikazujejo, izvoz v Excel pa deluje za vse podatke.",
    valuta: (z) => `Prodajo vina in odkup grozdja vodiš v svoji valuti (${z}). Zneski so prikazani v valuti, v kateri so vpisani, brez preračunavanja.`,
  },
  cijena: {
    naslov: "Cena", mj: "49 €", god: "499 €", mjPo: "na mesec", godPo: "na leto",
    napomena: "Plačaš s kartico, brez pogodbe. Z letnim plačilom prihraniš 89 €.",
    odvojeno: "Naročnina se v vseh državah zaračuna v evrih. Ni povezana z valuto, v kateri vodiš prodajo in odkup.",
    kreniMj: "Začni mesečno", kreniGod: "Začni letno", demo: "Najprej preizkusi demo",
    kako: "Prijaviš se z e-pošto, vpišeš ime kleti in plačaš s kartico prek Stripa. Klet se odpre takoj, odpoveš pa lahko kadarkoli.",
  },
  pitanja: {
    naslov: "Vprašanja",
    lista: [
      ["Moram kaj namestiti?", "Ne. Stran odpreš na telefonu ali računalniku in se prijaviš s kodo, ki pride na e-pošto. Gesla ni."],
      ["Kaj je v demu?", "Izmišljena klet s tanki, sodi, vini in trgatvijo, ista, ki jo vidiš na vrhu te strani. Dobiš svojo kopijo in nihče drug je ne vidi."],
      ["Lahko odprem tudi demo druge države?", "Lahko. Vsak primer je ločena kopija, zato to, kar si delal v prvem, ostane nedotaknjeno."],
      ["Kdo vidi moje podatke?", "Samo ljudje, ki jih povabiš v svojo klet. Ne objavljamo, kdo uporablja Podrum: tvoje kleti nikjer ne imenujemo brez tvojega soglasja. Enolog in kletar delata v isti kleti, vsak s svojega telefona."],
    ],
  },
  kontakt: { naslov: "Oglasi se", tekst: "Vprašanje, seznam tankov ali Excel pošlji po WhatsAppu ali e-pošti. Odgovarja Marko." },
  podnozje: "Izdelava in vzdrževanje: MangAI · marko@mangai.hr",
  appJezik: "Glavni zasloni so prevedeni. Nekateri obrazci so še v hrvaščini, dokler prevoda ne dokončamo.",
  demoNema: { naslov: "Ta demo še ni postavljen", tekst: (v) => `Primer ${v} še ni vpisan v bazo. Odpreš lahko skupni demo, ki deluje enako.`, zajednicki: "Odpri skupni demo", natrag: "Nazaj na prvo stran" },
  plan: {
    prazno: "prazno", nepoznato: "ni vpisano", puna: "poln", prazna: "prazen", od: "od", bacva: "Sod",
    oblik: { inox: "inox tank", beton: "betonska posoda", jaje: "betonsko jajce", bacva: "sod barrique", drvo: "lesena posoda", neutral: "posoda" },
    status: { brett: "Sum na Brett", reparirana: "Obnovljen", otpis: "Za odpis" },
    kratko: { brett: "Brett", reparirana: "obn.", otpis: "odpis" },
    mjerka: "Merilo ob posodi kaže, koliko je vina, v barvi vina. Črtkano merilo: količina ni vpisana.",
    znakovi: "Trikotnik s klicajem: sum na Brett. R: obnovljen. Prečrtan: za odpis.",
  },
  kupnja: { mj: "Mesečna naročnina, 49 €", god: "Letna naročnina, 499 €", koraci: ["E-pošta", "Ime kleti", "Plačilo s kartico"], opis: "Vpiši svoj e-naslov in dobil boš kodo za vstop. Nato vpišeš ime kleti in plačaš s kartico prek Stripa." },
  login: PRIJAVA.sl,
};

const sr: Tekst = {
  nav: { prijava: "Prijava", drzava: "Država", jezik: "Jezik" },
  hero: {
    naslov: "Ceo podrum na jednom mestu.",
    podnaslov: "Vidiš šta je u svakom tanku, koliko flaša odležava i šta je spremno za prodaju. Upisuješ sa mobilnog, između dva tanka.",
    demo: "Otvori ovaj podrum u demu",
    sitno: "Otvara se odmah, bez prijave i bez kartice. Dobijaš svoju kopiju.",
    plan: (v, m) => `${v}, ${m}. Izmišljena vinarija za demo.`,
    dodirni: "Dodirni sud",
    cinjenice: ["49 € mesečno za celu vinariju, bez ograničenja broja korisnika", "Tankove, vina i stanje unesemo mi iz tvog Excela ili sveske", "Radi na mobilnom i računaru, bez instalacije"],
  },
  prijedlog: { pitanje: (d) => `Vinarija ti je u državi ${d}?`, da: "Prikaži taj primer", ne: "Ne", odakle: "Odakle je tvoja vinarija?" },
  sazetak: { vino: "Vino", kolicina: "U sudu", kapacitet: "Zapremina", slobodno: "Slobodno", uDemu: "U demu ovaj sud možeš da pretočiš, napuniš u flaše ili mu upišeš analizu." },
  tijek: {
    naslov: "Od tanka do flaše u tri upisa",
    uvod: "Svaki upis je nekoliko dodira. Stanje sudova i flaša aplikacija računa sama, a sve može da se poništi.",
    k1: (x) => ["Pretakanje", `${x.l} L vina ${x.vino} iz ${x.iz} u prazan ${x.u}. ${x.iz} ostaje prazan, ${x.u} pokazuje ${x.l} L.`],
    k2: (x) => ["Punjenje", `Iz ${x.u} napuniš ${x.boca} flaša od 0,75 L. Tank se isprazni, a ambalaža se sama skine sa zalihe.`],
    k3: (x) => ["Stanje flaša", `${x.boca} flaša odležava sa datumom punjenja. Kad ih pustiš, pojave se u prodaji.`],
    jos: "U istoj aplikaciji su i analize uz svako vino, berba po dovozima, otkup grožđa, prodaja i dnevnik koji se ne briše.",
    nadogradnje: "Aplikaciju stalno nadograđujemo. Nove mogućnosti dobijaš čim izađu, bez instalacije i bez doplate.",
  },
  ciklus: { naslov: "Godina vina, od rezidbe do flaše", uvod: "Svaka berba prođe isti krug, a dok jedna odležava, druga već raste. Podrum prati ceo krug na jednom mestu. Dodirni korak i vidi šta tada upisuješ.", krug: [["Rezidba", "zima", "Posao u vinogradu zadaš kao zadatak po parceli, sa rokom i osobom. Parcele su ucrtane na satelitskoj mapi, sa površinom i brojem čokota."], ["Zaštita", "proleće i leto", "Svako prskanje sa parcelom, sredstvom i dozom. Aplikacija broji karencu i upozorava da se ne bere pre isteka, a evidenciju odštampaš za inspekciju."], ["Sazrevanje", "jul i avgust", "Satelitski snimak pokazuje koliko je koja parcela zelena i javlja kad neka zaostaje. Uzorci grožđa crtaju krivu šećera i kiselina, uz prognozu za vinograd."], ["Berba i otkup", "avgust do oktobra", "Svaki dovoz na vagu je jedan upis: parcela, sorta, kilogrami i šećer. Za kupljeno grožđe vodiš dobavljača, cenu, dug, isplate i otkupni list."], ["Vrenje", "jesen", "Temperatura po tanku sa granicama i upozorenjem, sredstva sa dozom koju aplikacija preračuna u grame, analize šire i mladog vina."], ["Pretakanje i odležavanje", "zima i dalje", "Pretakanja i kupaže u nekoliko dodira. Svako bure ima karticu sa hrastom, paljenjem i upozorenjem na Brett. Inventar podruma sa mobilnog."], ["Punjenje", "kad je vino spremno", "Punjenje skida litre iz tanka, a flaše, čepove, kapice, etikete i kutije sa zalihe. Vidiš inventar ambalaže i šta treba da se naruči. Flaše odležavaju do datuma koji zadaš."], ["Prodaja", "cele godine", "Flaše i rinfuz sa cenama, kupci i promet po mesecima. Arhivska vina sa degustacijama i e-etikete sa QR kodom."]], opet: "A u vinogradu je opet vreme za rezidbu." },
  uvoz: {
    naslov: "Kako počinješ sa svojim podacima",
    usluga: ["Mi unesemo umesto tebe", "Pošalji Excel, svesku ili fotografije spiskova tankova, vina i stanja. Unesemo ih, a ti proveriš. To je usluga pri uvođenju i uključena je u pretplatu."],
    sam: ["Ili složiš sam", "Vodič u pet koraka: prostorije, tankovi, burad, vina, stanje. Ili učitaj svoju Excel tabelu sa sudovima, vinima i stanjem: pre čuvanja vidiš šta će se dodati. Izvoz u Excel takođe postoji."],
  },
  drzava: {
    naslov: (d) => `Šta je spremno za državu ${d}`,
    puni: (v, m) => `Demo otvara ${v} (${m}), sa lokalnim sortama i nazivima.`,
    zajednicki: (v) => `Demo otvara zajednički operativni primer ${v}: plan podruma, pretakanja, punjenje, analize i prodaja rade isto.`,
    izjave: "Aplikacija iz upisa priprema podatke za hrvatske izjave o berbi, zalihama i proizvodnji (AGRONET), a parcele dodaješ klikom na ARKOD parcelu.",
    pilot: "Nacionalne evidencije za ovu državu su u pripremi. Hrvatski obrasci se ovde ne prikazuju, a izvoz u Excel radi za sve podatke.",
    valuta: (z) => `Prodaju vina i otkup grožđa vodiš u svojoj valuti (${z}). Iznosi se prikazuju u valuti u kojoj su upisani, bez preračunavanja.`,
  },
  cijena: {
    naslov: "Cena", mj: "49 €", god: "499 €", mjPo: "mesečno", godPo: "godišnje",
    napomena: "Plaćaš karticom, bez ugovora. Godišnjim plaćanjem uštediš 89 €.",
    odvojeno: "Pretplata se naplaćuje u evrima u svim državama. Nema veze sa valutom u kojoj vodiš prodaju i otkup.",
    kreniMj: "Kreni mesečno", kreniGod: "Kreni godišnje", demo: "Prvo isprobaj demo",
    kako: "Prijaviš se e-mailom, upišeš naziv vinarije i platiš karticom preko Stripea. Vinarija se otvara odmah, a otkazati možeš kad želiš.",
  },
  pitanja: {
    naslov: "Pitanja",
    lista: [
      ["Da li moram nešto da instaliram?", "Ne. Otvoriš stranicu na mobilnom ili računaru i prijaviš se kodom koji stigne na e-mail. Lozinke nema."],
      ["Šta je u demu?", "Izmišljena vinarija sa tankovima, buradima, vinima i berbom, ista ona koju vidiš na vrhu ove stranice. Dobiješ svoju kopiju i niko drugi je ne vidi."],
      ["Mogu li da otvorim i demo druge države?", "Možeš. Svaki primer je zasebna kopija, pa ono što si radio u prvom ostaje netaknuto."],
      ["Ko vidi moje podatke?", "Samo ljudi koje ti pozoveš u svoju vinariju. Ne objavljujemo ko koristi Podrum: tvoju vinariju ne imenujemo nigde bez tvoje saglasnosti. Enolog i podrumar rade u istom podrumu, svako sa svog mobilnog."],
    ],
  },
  kontakt: { naslov: "Javi se", tekst: "Pitanje, spisak tankova ili Excel pošalji na WhatsApp ili e-mail. Odgovara Marko." },
  podnozje: "Izrada i održavanje: MangAI · marko@mangai.hr",
  appJezik: "Glavni ekrani su prevedeni. Neki obrasci su još na hrvatskom dok ne završimo prevod.",
  demoNema: { naslov: "Ovaj demo još nije postavljen", tekst: (v) => `Primer ${v} još nije upisan u bazu. Možeš da otvoriš zajednički demo, radi isto.`, zajednicki: "Otvori zajednički demo", natrag: "Nazad na naslovnu" },
  plan: {
    prazno: "prazno", nepoznato: "nije upisano", puna: "puno", prazna: "prazno", od: "od", bacva: "Bure",
    oblik: { inox: "inoks tank", beton: "betonski sud", jaje: "betonsko jaje", bacva: "barik bure", drvo: "drveni sud", neutral: "sud" },
    status: { brett: "Sumnja na Brett", reparirana: "Reparirano", otpis: "Za otpis" },
    kratko: { brett: "Brett", reparirana: "rep.", otpis: "otpis" },
    mjerka: "Merka uz sud pokazuje koliko je vina, u boji vina. Isprekidana merka: količina nije upisana.",
    znakovi: "Trougao sa uzvičnikom: sumnja na Brett. R: reparirano. Precrtano: za otpis.",
  },
  kupnja: { mj: "Mesečna pretplata, 49 €", god: "Godišnja pretplata, 499 €", koraci: ["E-mail", "Naziv vinarije", "Plaćanje karticom"], opis: "Upiši svoj e-mail i dobićeš kod za ulaz. Zatim upišeš naziv vinarije i platiš karticom preko Stripea." },
  login: PRIJAVA.sr,
};

const mk: Tekst = {
  nav: { prijava: "Најава", drzava: "Држава", jezik: "Јазик" },
  hero: {
    naslov: "Целата визба на едно место.",
    podnaslov: "Гледаш што има во секој танк, колку шишиња одлежуваат и што е подготвено за продажба. Внесуваш од мобилен, меѓу два танка.",
    demo: "Отвори ја оваа визба во демото",
    sitno: "Се отвора веднаш, без најава и без картичка. Добиваш своја копија.",
    plan: (v, m) => `${v}, ${m}. Измислена винарија за демото.`,
    dodirni: "Допри сад",
    cinjenice: ["49 € месечно за целата винарија, без ограничување на бројот корисници", "Танковите, вината и состојбата ги внесуваме ние од твојот Excel или тетратка", "Работи на мобилен и компјутер, без инсталација"],
  },
  prijedlog: { pitanje: (d) => `Винаријата ти е во ${d}?`, da: "Покажи го тој пример", ne: "Не", odakle: "Од каде е твојата винарија?" },
  sazetak: { vino: "Вино", kolicina: "Во садот", kapacitet: "Зафатнина", slobodno: "Слободно", uDemu: "Во демото овој сад можеш да го преточиш, да наполниш шишиња или да му внесеш анализа." },
  tijek: {
    naslov: "Од танк до шише во три внеса",
    uvod: "Секој внес е неколку допири. Состојбата на садовите и шишињата апликацијата ја пресметува сама, а сè може да се поништи.",
    k1: (x) => ["Претакање", `${x.l} L вино ${x.vino} од ${x.iz} во празниот ${x.u}. ${x.iz} останува празен, ${x.u} покажува ${x.l} L.`],
    k2: (x) => ["Полнење", `Од ${x.u} полниш ${x.boca} шишиња од 0,75 L. Танкот се празни, а амбалажата сама се симнува од залихата.`],
    k3: (x) => ["Состојба на шишиња", `${x.boca} шишиња одлежуваат со датум на полнење. Кога ќе ги пуштиш, се појавуваат во продажба.`],
    jos: "Во истата апликација се и анализите кај секое вино, бербата по испораки, откупот на грозје, продажбата и дневник што не се брише.",
    nadogradnje: "Апликацијата постојано ја надградуваме. Новите можности ги добиваш штом излезат, без инсталација и без доплата.",
  },
  ciklus: { naslov: "Година на виното, од резидба до шише", uvod: "Секоја берба го поминува истиот круг, а додека една одлежува, другата веќе расте. Podrum го следи целиот круг на едно место. Допри чекор и види што внесуваш тогаш.", krug: [["Резидба", "зима", "Работата во лозјето ја задаваш како задача по парцела, со рок и лице. Парцелите се вцртани на сателитска карта, со површина и број на пенушки."], ["Заштита", "пролет и лето", "Секое прскање со парцела, средство и доза. Апликацијата ја брои каренцата и предупредува да не се бере пред истекот, а евиденцијата ја печатиш за инспекција."], ["Зреење", "јули и август", "Сателитската снимка покажува колку е зелена секоја парцела и јавува кога некоја заостанува. Примероците грозје ја цртаат кривата на шеќер и киселини, со прогноза за лозјето."], ["Берба и откуп", "август до октомври", "Секој довоз на вага е еден внес: парцела, сорта, килограми и шеќер. За купено грозје водиш добавувач, цена, долг, исплати и откупен лист."], ["Вриење", "есен", "Температура по танк со граници и предупредување, средства со доза што апликацијата ја претвора во грами, анализи на шира и младо вино."], ["Претакање и одлежување", "зима и понатаму", "Претакања и купажи со неколку допири. Секое буре има картичка со даб, печење и предупредување за Brett. Попис на визбата од мобилен."], ["Полнење", "кога виното е подготвено", "Полнењето ги симнува литрите од танкот, а шишињата, тапите, капиците, етикетите и кутиите од залихата. Го гледаш пописот на амбалажа и што треба да се нарача. Шишињата одлежуваат до датумот што ќе го зададеш."], ["Продажба", "цела година", "Шишиња и рефус со цени, купувачи и промет по месеци. Архивски вина со дегустации и е-етикети со QR код."]], opet: "А во лозјето повторно е време за резидба." },
  uvoz: {
    naslov: "Како почнуваш со своите податоци",
    usluga: ["Ние внесуваме наместо тебе", "Испрати Excel, тетратка или фотографии од списоците со танкови, вина и состојба. Ги внесуваме, а ти проверуваш. Тоа е услуга при воведување и е вклучена во претплатата."],
    sam: ["Или ја поставуваш сам", "Водич во пет чекори: простории, танкови, буриња, вина, состојба. Или вчитај ја својата Excel табела со садови, вина и состојба: пред зачувување гледаш што ќе се додаде. Има и извоз во Excel."],
  },
  drzava: {
    naslov: (d) => `Што е подготвено за ${d}`,
    puni: (v, m) => `Демото ја отвора ${v} (${m}), со локални сорти и имиња.`,
    zajednicki: (v) => `Демото го отвора заедничкиот работен пример ${v}: планот на визбата, претакањата, полнењето, анализите и продажбата работат исто.`,
    izjave: "Апликацијата од внесовите ги подготвува податоците за хрватските изјави за берба, залихи и производство (AGRONET), а парцелите ги додаваш со клик на ARKOD парцела.",
    pilot: "Националните евиденции за оваа држава се во подготовка. Хрватските обрасци тука не се прикажуваат, а извозот во Excel работи за сите податоци.",
    valuta: (z) => `Продажбата на вино и откупот на грозје ги водиш во својата валута (${z}). Износите се прикажуваат во валутата во која се внесени, без пресметување.`,
  },
  cijena: {
    naslov: "Цена", mj: "49 €", god: "499 €", mjPo: "месечно", godPo: "годишно",
    napomena: "Плаќаш со картичка, без договор. Со годишно плаќање заштедуваш 89 €.",
    odvojeno: "Претплатата се наплаќа во евра во сите држави. Нема врска со валутата во која ги водиш продажбата и откупот.",
    kreniMj: "Почни месечно", kreniGod: "Почни годишно", demo: "Прво пробај го демото",
    kako: "Се најавуваш со е-пошта, го внесуваш името на винаријата и плаќаш со картичка преку Stripe. Винаријата се отвора веднаш, а можеш да откажеш кога сакаш.",
  },
  pitanja: {
    naslov: "Прашања",
    lista: [
      ["Дали треба нешто да инсталирам?", "Не. Ја отвораш страницата на мобилен или компјутер и се најавуваш со код што стигнува на е-пошта. Нема лозинка."],
      ["Што има во демото?", "Измислена винарија со танкови, буриња, вина и берба, истата што ја гледаш на врвот на оваа страница. Добиваш своја копија и никој друг не ја гледа."],
      ["Може ли да отворам и демо од друга држава?", "Може. Секој пример е посебна копија, па тоа што си го работел во првиот останува недопрено."],
      ["Кој ги гледа моите податоци?", "Само луѓето што ти ќе ги поканиш во својата винарија. Не објавуваме кој го користи Podrum: твојата винарија никаде не ја именуваме без твоја согласност. Енологот и визбарот работат во иста визба, секој од својот мобилен."],
    ],
  },
  kontakt: { naslov: "Јави се", tekst: "Прашање, список на танкови или Excel испрати на WhatsApp или е-пошта. Одговара Марко." },
  podnozje: "Изработка и одржување: MangAI · marko@mangai.hr",
  appJezik: "Главните екрани се преведени. Некои обрасци сè уште се на хрватски додека не го завршиме преводот.",
  demoNema: { naslov: "Ова демо сè уште не е поставено", tekst: (v) => `Примерот ${v} сè уште не е внесен во базата. Можеш да го отвориш заедничкото демо, работи исто.`, zajednicki: "Отвори го заедничкото демо", natrag: "Назад на почетната" },
  plan: {
    prazno: "празно", nepoznato: "не е внесено", puna: "полно", prazna: "празно", od: "од", bacva: "Буре",
    oblik: { inox: "инокс танк", beton: "бетонски сад", jaje: "бетонско јајце", bacva: "барик буре", drvo: "дрвен сад", neutral: "сад" },
    status: { brett: "Сомнеж за Brett", reparirana: "Репарирано", otpis: "За отпис" },
    kratko: { brett: "Brett", reparirana: "реп.", otpis: "отпис" },
    mjerka: "Мерката до садот покажува колку вино има, во бојата на виното. Испрекината мерка: количината не е внесена.",
    znakovi: "Триаголник со извичник: сомнеж за Brett. R: репарирано. Прецртано: за отпис.",
  },
  kupnja: { mj: "Месечна претплата, 49 €", god: "Годишна претплата, 499 €", koraci: ["Е-пошта", "Име на винаријата", "Плаќање со картичка"], opis: "Внеси ја својата е-пошта и ќе добиеш код за влез. Потоа го внесуваш името на винаријата и плаќаш со картичка преку Stripe." },
  login: PRIJAVA.mk,
};

const sq: Tekst = {
  nav: { prijava: "Hyr", drzava: "Shteti", jezik: "Gjuha" },
  hero: {
    naslov: "E gjithë kantina në një vend.",
    podnaslov: "Shikon çfarë ka në çdo rezervuar, sa shishe po vjetërohen dhe çfarë është gati për shitje. Regjistron nga telefoni, mes dy rezervuarëve.",
    demo: "Hape këtë kantinë në demo",
    sitno: "Hapet menjëherë, pa regjistrim dhe pa kartë. Merr kopjen tënde.",
    plan: (v, m) => `${v}, ${m}. Kantinë e trilluar për demon.`,
    dodirni: "Prek një enë",
    cinjenice: ["49 € në muaj për gjithë kantinën, pa kufi në numrin e përdoruesve", "Rezervuarët, verërat dhe gjendjen i fusim ne nga Excel-i ose fletorja jote", "Punon në telefon dhe kompjuter, pa instalim"],
  },
  prijedlog: { pitanje: (d) => `Kantina jote është në ${d}?`, da: "Shfaq atë shembull", ne: "Jo", odakle: "Ku ndodhet kantina jote?" },
  sazetak: { vino: "Vera", kolicina: "Në enë", kapacitet: "Vëllimi", slobodno: "E lirë", uDemu: "Në demo mund ta transferosh këtë enë, të mbushësh shishe prej saj ose t'i shtosh një analizë." },
  tijek: {
    naslov: "Nga rezervuari te shishja me tre regjistrime",
    uvod: "Çdo regjistrim kërkon disa prekje. Gjendjen e enëve dhe të shisheve e llogarit vetë aplikacioni, dhe gjithçka mund të zhbëhet.",
    k1: (x) => ["Transferimi", `${x.l} L ${x.vino} nga ${x.iz} në ${x.u} bosh. ${x.iz} mbetet bosh, ${x.u} tregon ${x.l} L.`],
    k2: (x) => ["Mbushja", `Nga ${x.u} mbush ${x.boca} shishe 0,75 L. Rezervuari zbrazet dhe ambalazhi hiqet vetë nga stoku.`],
    k3: (x) => ["Gjendja e shisheve", `${x.boca} shishe po vjetërohen, me datën e mbushjes. Kur i lëshon, shfaqen te shitja.`],
    jos: "Në të njëjtin aplikacion janë edhe analizat pranë çdo vere, vjelja sipas dorëzimeve, blerja e rrushit, shitja dhe një ditar që nuk fshihet.",
    nadogradnje: "Aplikacionin e përmirësojmë vazhdimisht. Veçoritë e reja i merr sapo dalin, pa instalim dhe pa pagesë shtesë.",
  },
  ciklus: { naslov: "Viti i verës, nga krasitja te shishja", uvod: "Çdo vjelje kalon të njëjtin rreth, dhe ndërsa njëra vjetërohet, tjetra tashmë po rritet. Podrum e ndjek gjithë rrethin në një vend. Prek një hap dhe shiko çfarë regjistron atëherë.", krug: [["Krasitja", "dimër", "Punën në vresht e cakton si detyrë për çdo parcelë, me afat dhe person. Parcelat janë vizatuar në hartë satelitore, me sipërfaqen dhe numrin e hardhive."], ["Mbrojtja", "pranverë dhe verë", "Çdo spërkatje me parcelën, preparatin dhe dozën. Aplikacioni numëron karencën dhe paralajmëron të mos vilet para kohe, ndërsa regjistrin e printon për inspektimin."], ["Pjekja", "korrik dhe gusht", "Pamja satelitore tregon sa e gjelbër është çdo parcelë dhe lajmëron kur njëra mbetet pas. Mostrat e rrushit vizatojnë lakoren e sheqerit dhe aciditetit, me parashikimin për vreshtin."], ["Vjelja dhe blerja e rrushit", "gusht deri tetor", "Çdo dorëzim në peshore është një regjistrim: parcela, varieteti, kilogramët dhe sheqeri. Për rrushin e blerë mban furnitorin, çmimin, borxhin, pagesat dhe fletën e blerjes."], ["Fermentimi", "vjeshtë", "Temperatura për çdo rezervuar me kufij dhe paralajmërim, shtesat me dozë që aplikacioni e kthen në gramë, analizat e mushtit dhe të verës së re."], ["Transferimi dhe vjetërimi", "dimër e më tej", "Transferime dhe përzierje me disa prekje. Çdo fuçi ka kartelë me lisin, pjekjen dhe paralajmërimin për Brett. Inventari i kantinës nga telefoni."], ["Mbushja", "kur vera është gati", "Mbushja heq litrat nga rezervuari, dhe shishet, tapat, kapsulat, etiketat e kartonët nga stoku. Sheh inventarin e ambalazhit dhe çfarë duhet porositur. Shishet vjetërohen deri në datën që cakton."], ["Shitja", "gjatë gjithë vitit", "Shishe dhe verë me shumicë me çmime, blerësit dhe qarkullimi sipas muajve. Verëra arkivi me degustime dhe e-etiketa me kod QR."]], opet: "Dhe në vresht është sërish koha për krasitje." },
  uvoz: {
    naslov: "Si fillon me të dhënat e tua",
    usluga: ["I fusim ne për ty", "Dërgo Excel-in, fletoren ose foto të listave të rezervuarëve, verërave dhe gjendjes. Ne i fusim dhe ti i kontrollon. Ky është shërbim gjatë fillimit dhe përfshihet në abonim."],
    sam: ["Ose e ndërton vetë", "Udhëzues me pesë hapa: dhomat, rezervuarët, fuçitë, verërat, gjendja. Ose ngarko tabelën tënde Excel me enët, verërat dhe gjendjen: para ruajtjes sheh çfarë do të shtohet. Ka edhe eksport në Excel."],
  },
  drzava: {
    naslov: (d) => `Çfarë është gati për ${d}`,
    puni: (v, m) => `Demoja hap ${v} (${m}), me varietete dhe emra vendas.`,
    zajednicki: (v) => `Demoja hap shembullin e përbashkët të punës ${v}: plani i kantinës, transferimet, mbushja, analizat dhe shitja punojnë njësoj.`,
    izjave: "Aplikacioni përgatit të dhënat për deklaratat kroate të vjeljes, stokut dhe prodhimit (AGRONET), dhe parcelat i shton duke klikuar një parcelë ARKOD.",
    pilot: "Regjistrat kombëtarë për këtë shtet janë në përgatitje. Formularët kroatë nuk shfaqen këtu, ndërsa eksporti në Excel punon për të gjitha të dhënat.",
    valuta: (z) => `Shitjen e verës dhe blerjen e rrushit i mban në monedhën tënde (${z}). Shumat shfaqen në monedhën në të cilën janë regjistruar, pa konvertim.`,
  },
  cijena: {
    naslov: "Çmimi", mj: "49 €", god: "499 €", mjPo: "në muaj", godPo: "në vit",
    napomena: "Paguan me kartë, pa kontratë. Me pagesë vjetore kursen 89 €.",
    odvojeno: "Abonimi faturohet në euro në çdo shtet. Nuk ka lidhje me monedhën në të cilën mban shitjen dhe blerjen.",
    kreniMj: "Fillo mujore", kreniGod: "Fillo vjetore", demo: "Provo fillimisht demon",
    kako: "Hyn me email, shkruan emrin e kantinës dhe paguan me kartë përmes Stripe. Kantina hapet menjëherë dhe mund ta anulosh kur të duash.",
  },
  pitanja: {
    naslov: "Pyetje",
    lista: [
      ["A duhet të instaloj diçka?", "Jo. Hap faqen në telefon ose kompjuter dhe hyn me një kod që të vjen me email. Nuk ka fjalëkalim."],
      ["Çfarë ka në demo?", "Një kantinë e trilluar me rezervuarë, fuçi, verëra dhe vjelje, e njëjta që sheh në krye të kësaj faqeje. Merr kopjen tënde dhe askush tjetër nuk e sheh."],
      ["A mund të hap edhe demon e një shteti tjetër?", "Po. Çdo shembull është kopje më vete, ndaj ajo që bëre në të parin mbetet e paprekur."],
      ["Kush i sheh të dhënat e mia?", "Vetëm njerëzit që i fton ti në kantinën tënde. Nuk publikojmë kush e përdor Podrum: kantinën tënde nuk e përmendim askund pa pëlqimin tënd. Enologu dhe punëtori i kantinës punojnë në të njëjtën kantinë, secili nga telefoni i vet."],
    ],
  },
  kontakt: { naslov: "Na shkruaj", tekst: "Dërgo një pyetje, listën e rezervuarëve ose Excel-in me WhatsApp ose email. Përgjigjet Marko." },
  podnozje: "Ndërtuar dhe mirëmbajtur nga MangAI · marko@mangai.hr",
  appJezik: "Ekranet kryesore janë të përkthyera. Disa formularë janë ende në kroatisht derisa ta përfundojmë përkthimin.",
  demoNema: { naslov: "Kjo demo ende nuk është ngritur", tekst: (v) => `Shembulli ${v} ende nuk është në bazën e të dhënave. Mund të hapësh demon e përbashkët, që punon njësoj.`, zajednicki: "Hap demon e përbashkët", natrag: "Kthehu te faqja kryesore" },
  plan: {
    prazno: "bosh", nepoznato: "nuk është regjistruar", puna: "plot", prazna: "bosh", od: "nga", bacva: "Fuçi",
    oblik: { inox: "rezervuar inoksi", beton: "rezervuar betoni", jaje: "vezë betoni", bacva: "fuçi barrique", drvo: "enë druri", neutral: "enë" },
    status: { brett: "Dyshim për Brett", reparirana: "E riparuar", otpis: "Për nxjerrje jashtë përdorimit" },
    kratko: { brett: "Brett", reparirana: "rip.", otpis: "jashtë" },
    mjerka: "Matësi pranë enës tregon sa verë ka, në ngjyrën e verës. Matës me vija: sasia nuk është regjistruar.",
    znakovi: "Trekëndësh me pikëçuditëse: dyshim për Brett. R: e riparuar. E kryqëzuar: për nxjerrje jashtë përdorimit.",
  },
  kupnja: { mj: "Abonim mujor, 49 €", god: "Abonim vjetor, 499 €", koraci: ["Email", "Emri i kantinës", "Pagesa me kartë"], opis: "Shkruaj email-in tënd dhe do të marrësh një kod hyrjeje. Pastaj shkruan emrin e kantinës dhe paguan me kartë përmes Stripe." },
  login: PRIJAVA.sq,
};

export const T: Record<Jezik, Tekst> = { hr, en, sl, sr, mk, sq };
