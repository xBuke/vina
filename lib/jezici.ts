// Tekstovi naslovne stranice i prijave na šest jezika regije.
// Aplikacija iza prijave je zasad na hrvatskom.

export type Jezik = "hr" | "en" | "sl" | "sr" | "mk" | "sq";

export const JEZICI: { kod: Jezik; naziv: string }[] = [
  { kod: "hr", naziv: "Hrvatski" },
  { kod: "en", naziv: "English" },
  { kod: "sl", naziv: "Slovenščina" },
  { kod: "sr", naziv: "Srpski" },
  { kod: "mk", naziv: "Македонски" },
  { kod: "sq", naziv: "Shqip" },
];

export function pocetniJezik(): Jezik {
  try {
    const s = localStorage.getItem("podrum-jezik") as Jezik | null;
    if (s && JEZICI.some((j) => j.kod === s)) return s;
    const n = (navigator.language || "hr").toLowerCase();
    if (n.startsWith("sl")) return "sl";
    if (n.startsWith("sr") || n.startsWith("bs") || n.startsWith("cnr")) return "sr";
    if (n.startsWith("mk")) return "mk";
    if (n.startsWith("sq")) return "sq";
    if (n.startsWith("hr")) return "hr";
    return "en";
  } catch {
    return "hr";
  }
}

export function spremiJezik(j: Jezik) {
  try { localStorage.setItem("podrum-jezik", j); } catch {}
  try { document.documentElement.lang = j; } catch {}
}

type Tekst = {
  nav: { demo: string; prijava: string };
  hero: { naslov: string; podnaslov: string; demo: string; prijava: string; sitno: string };
  slika: { tankovi: string; bacve: string; slobodno: string };
  kako: { naslov: string; koraci: [string, string][] };
  sto: { naslov: string; stavke: [string, string][] };
  zaKoga: { naslov: string; tekst: string };
  obrasci: { naslov: string; tekst: string };
  cijena: { naslov: string; mj: string; god: string; mjPo: string; godPo: string; napomena: string; demo: string };
  pitanja: { naslov: string; lista: [string, string][] };
  podnozje: string;
  login: {
    demoNaslov: string; demoOpis: string; naslov: string; opis: string; email: string; posalji: string; saljem: string;
    krivEmail: string; pricekaj: string; neMogu: string; poslano: (m: string) => string;
    kodNaslov: string; kodPolje: string; kratakKod: string; krivKod: string; udji: string; provjeravam: string;
    drugiEmail: string; noviKod: string; poveznica: string; natrag: string; podslogan: string;
  };
};

export const T: Record<Jezik, Tekst> = {
  hr: {
    nav: { demo: "Isprobaj demo", prijava: "Prijava" },
    hero: {
      naslov: "Cijeli podrum na jednom ekranu",
      podnaslov: "Tankovi, bačve, vina, berba i prodaja. Upisuješ s mobitela u nekoliko dodira, a stanje svake posude aplikacija računa sama.",
      demo: "Isprobaj demo besplatno",
      prijava: "Već imam račun",
      sitno: "Bez instalacije i bez kartice. Radi na mobitelu i računalu.",
    },
    slika: { tankovi: "u tankovima", bacve: "u bačvama", slobodno: "slobodno" },
    kako: {
      naslov: "Kako radi",
      koraci: [
        ["Složiš svoj podrum", "Prostorije, tankovi i bačve, s litražom i materijalom. Imaš li sve u Excelu ili na papiru, pošalji nam i uvest ćemo umjesto tebe."],
        ["Upisuješ ono što radiš", "Pretakanje, dolijevanje, sumporenje, analize, punjenje i prodaju. Svaki unos traje nekoliko dodira, i u podrumu, s mobitela."],
        ["Stanje se računa samo", "Koliko je litara u kojoj posudi, koliko boca na zalihi i kroz što je svako vino prošlo, od grožđa do boce."],
      ],
    },
    sto: {
      naslov: "Što dobiješ",
      stavke: [
        ["Plan podruma", "Svaka posuda nacrtana prema litraži, s razinom i bojom vina. Klik otvara sve podatke."],
        ["Kartica bačve", "Proizvođač, paljenje, hrast i godina. Upozorenje ako točiš vino u bačvu sa sumnjom na Brett."],
        ["Analize", "Vlastita mjerenja i nalazi iz laboratorija, uz svako vino."],
        ["Berba po danima", "Svaki dovoz s parcelom, kilogramima i šećerom, vlastito ili kupljeno grožđe."],
        ["Punjenje i prodaja", "Boce i rinfuza s cijenama. Zaliha boca se mijenja sama."],
        ["Dnevnik koji se ne briše", "Tko je što upisao i kada. Enolog i podrumar rade u istom podrumu, svaki sa svog mobitela."],
      ],
    },
    zaKoga: {
      naslov: "Za male i srednje vinarije",
      tekst: "Za obiteljske vinarije i podrume s nekoliko desetaka posuda koji danas vode bilježnicu i Excel. Ne trebaš biti informatičar: ako znaš poslati poruku na mobitelu, znaš i ovo.",
    },
    obrasci: {
      naslov: "Evidencije za tvoju državu",
      tekst: "U Hrvatskoj aplikacija iz unosa sprema podatke za izjavu o berbi. Za Sloveniju, Srbiju, BiH, Crnu Goru, Sjevernu Makedoniju i Albaniju evidencije slažemo zajedno s prvim vinarijama iz te države.",
    },
    cijena: {
      naslov: "Cijena",
      mj: "49 €", god: "499 €", mjPo: "mjesečno", godPo: "godišnje",
      napomena: "Plaćaš karticom, bez ugovora. Godišnje plaćanje ti uštedi 89 €.",
      demo: "Prvo isprobaj demo",
    },
    pitanja: {
      naslov: "Pitanja",
      lista: [
        ["Moram li nešto instalirati?", "Ne. Otvoriš stranicu na mobitelu ili računalu i prijaviš se kodom koji stigne na e-mail. Lozinke nema."],
        ["Što je u demou?", "Izmišljena vinarija s tankovima, bačvama, vinima i berbom. Dobiješ svoju kopiju i možeš raditi što želiš, nitko drugi to ne vidi."],
        ["Mogu li prenijeti postojeće tablice?", "Možeš. Pošalji nam Excel ili fotografiju popisa i uvest ćemo ga, a ti samo provjeriš."],
        ["Tko vidi moje podatke?", "Samo ljudi koje ti pozoveš u svoju vinariju."],
      ],
    },
    podnozje: "Izrada i održavanje: MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Otvori demo podruma",
      demoOpis: "Upiši svoj e-mail i dobit ćeš kod za ulaz. Dobivaš vlastitu kopiju demo podruma: slobodno pretači, puni boce i prodaj, nitko drugi to ne vidi.",
      naslov: "Prijava",
      opis: "Upiši svoj e-mail. Poslat ćemo ti kod za ulaz, bez lozinke. Ako prvi put ulaziš, profil se napravi sam.",
      email: "E-mail", posalji: "Pošalji mi kod", saljem: "Šaljem…",
      krivEmail: "Upiši ispravnu e-mail adresu.", pricekaj: "Pričekaj minutu pa pokušaj ponovo.", neMogu: "Ne mogu poslati kod: ",
      poslano: (m) => `Poslali smo kod na ${m}. Provjeri i neželjenu poštu (spam).`,
      kodNaslov: "Upiši kod", kodPolje: "Kod iz e-maila", kratakKod: "Kod ima barem 6 brojeva.",
      krivKod: "Kod nije ispravan ili je istekao. Zatraži novi.", udji: "Uđi", provjeravam: "Provjeravam…",
      drugiEmail: "Drugi e-mail", noviKod: "Pošalji novi kod",
      poveznica: "Ako u mailu umjesto koda vidiš poveznicu, samo klikni na nju na ovom uređaju.",
      natrag: "Natrag", podslogan: "Tankovi, bačve, berba i prodaja na jednom mjestu.",
    },
  },

  en: {
    nav: { demo: "Try the demo", prijava: "Log in" },
    hero: {
      naslov: "Your whole cellar on one screen",
      podnaslov: "Tanks, barrels, wines, harvest and sales. You log work from your phone in a few taps, and the app works out what is in every vessel.",
      demo: "Try the demo for free",
      prijava: "I have an account",
      sitno: "Nothing to install, no card needed. Works on phone and computer.",
    },
    slika: { tankovi: "in tanks", bacve: "in barrels", slobodno: "free" },
    kako: {
      naslov: "How it works",
      koraci: [
        ["Set up your cellar", "Rooms, tanks and barrels, with volume and material. If it is all in Excel or on paper, send it to us and we will import it for you."],
        ["Log what you do", "Racking, topping up, sulphiting, analyses, bottling and sales. Each entry takes a few taps, even down in the cellar on your phone."],
        ["The totals work themselves out", "How many litres are in each vessel, how many bottles are in stock, and everything each wine has been through, from grape to bottle."],
      ],
    },
    sto: {
      naslov: "What you get",
      stavke: [
        ["Cellar plan", "Every vessel drawn to its volume, showing its fill level and wine colour. Tap one to see everything about it."],
        ["Barrel card", "Cooper, toast, oak and year. A warning if you move wine into a barrel flagged for Brett."],
        ["Analyses", "Your own measurements and lab reports, kept with each wine."],
        ["Harvest day by day", "Every delivery with its plot, weight and sugar, own grapes or bought in."],
        ["Bottling and sales", "Bottles and bulk wine with prices. Bottle stock updates itself."],
        ["A log nobody can erase", "Who entered what, and when. Winemaker and cellar hand work in the same cellar, each from their own phone."],
      ],
    },
    zaKoga: {
      naslov: "Made for small and mid-sized wineries",
      tekst: "For family wineries and cellars with a few dozen vessels that run on notebooks and Excel today. You do not need to be good with computers: if you can send a text message, you can use this.",
    },
    obrasci: {
      naslov: "Records for your country",
      tekst: "In Croatia the app already prepares the data for the harvest declaration. For Slovenia, Serbia, Bosnia and Herzegovina, Montenegro, North Macedonia and Albania we build the national records together with the first wineries from each country.",
    },
    cijena: {
      naslov: "Price",
      mj: "€49", god: "€499", mjPo: "per month", godPo: "per year",
      napomena: "Pay by card, no contract. Paying yearly saves you €89.",
      demo: "Try the demo first",
    },
    pitanja: {
      naslov: "Questions",
      lista: [
        ["Do I need to install anything?", "No. Open the page on your phone or computer and log in with a code sent to your email. There is no password."],
        ["What is in the demo?", "A made-up winery with tanks, barrels, wines and a harvest. You get your own copy and can do anything with it. Nobody else sees it."],
        ["Can I bring my existing spreadsheets?", "Yes. Send us your Excel file or a photo of your list and we will import it. You only check it."],
        ["Who can see my data?", "Only the people you invite to your winery."],
      ],
    },
    podnozje: "Built and maintained by MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Open the demo cellar",
      demoOpis: "Enter your email and we will send you a login code. You get your own copy of the demo cellar: rack, bottle and sell as you like. Nobody else sees it.",
      naslov: "Log in",
      opis: "Enter your email and we will send you a login code. No password. If this is your first time, your profile is created automatically.",
      email: "Email", posalji: "Send me a code", saljem: "Sending…",
      krivEmail: "Please enter a valid email address.", pricekaj: "Please wait a minute and try again.", neMogu: "Could not send the code: ",
      poslano: (m) => `We sent a code to ${m}. Check your spam folder too.`,
      kodNaslov: "Enter the code", kodPolje: "Code from the email", kratakKod: "The code has at least 6 digits.",
      krivKod: "The code is wrong or has expired. Ask for a new one.", udji: "Log in", provjeravam: "Checking…",
      drugiEmail: "Use another email", noviKod: "Send a new code",
      poveznica: "If the email shows a link instead of a code, just tap it on this device.",
      natrag: "Back", podslogan: "Tanks, barrels, harvest and sales in one place.",
    },
  },

  sl: {
    nav: { demo: "Preizkusi demo", prijava: "Prijava" },
    hero: {
      naslov: "Vsa klet na enem zaslonu",
      podnaslov: "Tanki, sodi, vina, trgatev in prodaja. Vpisuješ s telefona v nekaj dotikih, stanje vsake posode pa aplikacija izračuna sama.",
      demo: "Brezplačno preizkusi demo",
      prijava: "Že imam račun",
      sitno: "Brez namestitve in brez kartice. Deluje na telefonu in računalniku.",
    },
    slika: { tankovi: "v tankih", bacve: "v sodih", slobodno: "prosto" },
    kako: {
      naslov: "Kako deluje",
      koraci: [
        ["Postaviš svojo klet", "Prostori, tanki in sodi, s prostornino in materialom. Če imaš vse v Excelu ali na papirju, nam pošlji in uvozili bomo namesto tebe."],
        ["Vpisuješ, kar delaš", "Pretakanje, dolivanje, žveplanje, analize, polnjenje in prodajo. Vsak vpis je nekaj dotikov, tudi v kleti s telefona."],
        ["Stanje se izračuna samo", "Koliko litrov je v kateri posodi, koliko steklenic je na zalogi in skozi kaj je šlo vsako vino, od grozdja do steklenice."],
      ],
    },
    sto: {
      naslov: "Kaj dobiš",
      stavke: [
        ["Načrt kleti", "Vsaka posoda narisana glede na prostornino, z nivojem in barvo vina. Klik odpre vse podatke."],
        ["Kartica soda", "Proizvajalec, žganje, hrast in letnik. Opozorilo, če vino pretakaš v sod s sumom na Brett."],
        ["Analize", "Lastne meritve in izvidi iz laboratorija, ob vsakem vinu."],
        ["Trgatev po dnevih", "Vsak dovoz s parcelo, kilogrami in sladkorjem, lastno ali kupljeno grozdje."],
        ["Polnjenje in prodaja", "Steklenice in odprto vino s cenami. Zaloga steklenic se spreminja sama."],
        ["Dnevnik, ki se ne briše", "Kdo je kaj vpisal in kdaj. Enolog in kletar delata v isti kleti, vsak s svojega telefona."],
      ],
    },
    zaKoga: {
      naslov: "Za male in srednje vinarje",
      tekst: "Za družinske vinarje in kleti z nekaj deset posodami, ki danes vodijo zvezek in Excel. Ni ti treba biti računalničar: če znaš poslati sporočilo s telefona, znaš tudi to.",
    },
    obrasci: {
      naslov: "Evidence za tvojo državo",
      tekst: "Na Hrvaškem aplikacija iz vpisov že pripravi podatke za prijavo pridelka. Za Slovenijo evidence po novem zakonu o vinu pripravljamo skupaj s prvimi slovenskimi vinarji.",
    },
    cijena: {
      naslov: "Cena",
      mj: "49 €", god: "499 €", mjPo: "na mesec", godPo: "na leto",
      napomena: "Plačaš s kartico, brez pogodbe. Z letnim plačilom prihraniš 89 €.",
      demo: "Najprej preizkusi demo",
    },
    pitanja: {
      naslov: "Vprašanja",
      lista: [
        ["Moram kaj namestiti?", "Ne. Stran odpreš na telefonu ali računalniku in se prijaviš s kodo, ki pride na e-pošto. Gesla ni."],
        ["Kaj je v demu?", "Izmišljena vinska klet s tanki, sodi, vini in trgatvijo. Dobiš svojo kopijo in lahko delaš, kar želiš. Nihče drug tega ne vidi."],
        ["Lahko prenesem obstoječe tabele?", "Lahko. Pošlji nam Excel ali fotografijo seznama in ga bomo uvozili, ti samo preveriš."],
        ["Kdo vidi moje podatke?", "Samo ljudje, ki jih povabiš v svojo klet."],
      ],
    },
    podnozje: "Izdelava in vzdrževanje: MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Odpri demo klet",
      demoOpis: "Vpiši svoj e-naslov in dobil boš kodo za vstop. Dobiš svojo kopijo demo kleti: pretakaj, polni steklenice in prodajaj, nihče drug tega ne vidi.",
      naslov: "Prijava",
      opis: "Vpiši svoj e-naslov. Poslali ti bomo kodo za vstop, brez gesla. Če vstopaš prvič, se profil ustvari sam.",
      email: "E-naslov", posalji: "Pošlji mi kodo", saljem: "Pošiljam…",
      krivEmail: "Vpiši veljaven e-naslov.", pricekaj: "Počakaj minuto in poskusi znova.", neMogu: "Kode ne morem poslati: ",
      poslano: (m) => `Kodo smo poslali na ${m}. Preveri tudi nezaželeno pošto.`,
      kodNaslov: "Vpiši kodo", kodPolje: "Koda iz e-pošte", kratakKod: "Koda ima vsaj 6 številk.",
      krivKod: "Koda ni pravilna ali je potekla. Zahtevaj novo.", udji: "Vstopi", provjeravam: "Preverjam…",
      drugiEmail: "Drug e-naslov", noviKod: "Pošlji novo kodo",
      poveznica: "Če v e-pošti namesto kode vidiš povezavo, jo samo klikni na tej napravi.",
      natrag: "Nazaj", podslogan: "Tanki, sodi, trgatev in prodaja na enem mestu.",
    },
  },

  sr: {
    nav: { demo: "Isprobaj demo", prijava: "Prijava" },
    hero: {
      naslov: "Ceo podrum na jednom ekranu",
      podnaslov: "Tankovi, burad, vina, berba i prodaja. Upisuješ sa mobilnog u nekoliko dodira, a stanje svakog suda aplikacija računa sama.",
      demo: "Besplatno isprobaj demo",
      prijava: "Već imam nalog",
      sitno: "Bez instalacije i bez kartice. Radi na mobilnom i računaru.",
    },
    slika: { tankovi: "u tankovima", bacve: "u buradima", slobodno: "slobodno" },
    kako: {
      naslov: "Kako radi",
      koraci: [
        ["Složiš svoj podrum", "Prostorije, tankovi i burad, sa zapreminom i materijalom. Ako imaš sve u Excelu ili na papiru, pošalji nam i uvešćemo umesto tebe."],
        ["Upisuješ ono što radiš", "Pretakanje, dolivanje, sumporisanje, analize, punjenje i prodaju. Svaki unos je nekoliko dodira, i u podrumu, sa mobilnog."],
        ["Stanje se računa samo", "Koliko je litara u kom sudu, koliko flaša na zalihi i kroz šta je svako vino prošlo, od grožđa do flaše."],
      ],
    },
    sto: {
      naslov: "Šta dobijaš",
      stavke: [
        ["Plan podruma", "Svaki sud nacrtan prema zapremini, sa nivoom i bojom vina. Klik otvara sve podatke."],
        ["Kartica bureta", "Proizvođač, paljenje, hrast i godina. Upozorenje ako točiš vino u bure sa sumnjom na Brett."],
        ["Analize", "Sopstvena merenja i nalazi iz laboratorije, uz svako vino."],
        ["Berba po danima", "Svaki dovoz sa parcelom, kilogramima i šećerom, sopstveno ili kupljeno grožđe."],
        ["Punjenje i prodaja", "Flaše i rinfuz sa cenama. Zaliha flaša se menja sama."],
        ["Dnevnik koji se ne briše", "Ko je šta upisao i kada. Enolog i podrumar rade u istom podrumu, svako sa svog mobilnog."],
      ],
    },
    zaKoga: {
      naslov: "Za male i srednje vinarije",
      tekst: "Za porodične vinarije i podrume sa nekoliko desetina sudova koji danas vode svesku i Excel. Ne moraš da budeš informatičar: ako znaš da pošalješ poruku sa mobilnog, znaš i ovo.",
    },
    obrasci: {
      naslov: "Evidencije za tvoju državu",
      tekst: "U Hrvatskoj aplikacija iz unosa već priprema podatke za izjavu o berbi. Za Srbiju, BiH i Crnu Goru evidencije pravimo zajedno sa prvim vinarijama iz te države.",
    },
    cijena: {
      naslov: "Cena",
      mj: "49 €", god: "499 €", mjPo: "mesečno", godPo: "godišnje",
      napomena: "Plaćaš karticom, bez ugovora. Godišnjim plaćanjem uštediš 89 €.",
      demo: "Prvo isprobaj demo",
    },
    pitanja: {
      naslov: "Pitanja",
      lista: [
        ["Da li moram nešto da instaliram?", "Ne. Otvoriš stranicu na mobilnom ili računaru i prijaviš se kodom koji stigne na e-mail. Lozinke nema."],
        ["Šta je u demou?", "Izmišljena vinarija sa tankovima, buradima, vinima i berbom. Dobiješ svoju kopiju i možeš da radiš šta želiš, niko drugi to ne vidi."],
        ["Mogu li da prenesem postojeće tabele?", "Možeš. Pošalji nam Excel ili fotografiju spiska i uvešćemo ga, a ti samo proveriš."],
        ["Ko vidi moje podatke?", "Samo ljudi koje ti pozoveš u svoju vinariju."],
      ],
    },
    podnozje: "Izrada i održavanje: MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Otvori demo podruma",
      demoOpis: "Upiši svoj e-mail i dobićeš kod za ulaz. Dobijaš sopstvenu kopiju demo podruma: slobodno pretači, puni flaše i prodaj, niko drugi to ne vidi.",
      naslov: "Prijava",
      opis: "Upiši svoj e-mail. Poslaćemo ti kod za ulaz, bez lozinke. Ako ulaziš prvi put, profil se napravi sam.",
      email: "E-mail", posalji: "Pošalji mi kod", saljem: "Šaljem…",
      krivEmail: "Upiši ispravnu e-mail adresu.", pricekaj: "Sačekaj minut pa pokušaj ponovo.", neMogu: "Ne mogu da pošaljem kod: ",
      poslano: (m) => `Poslali smo kod na ${m}. Proveri i neželjenu poštu (spam).`,
      kodNaslov: "Upiši kod", kodPolje: "Kod iz e-maila", kratakKod: "Kod ima bar 6 brojeva.",
      krivKod: "Kod nije ispravan ili je istekao. Zatraži novi.", udji: "Uđi", provjeravam: "Proveravam…",
      drugiEmail: "Drugi e-mail", noviKod: "Pošalji novi kod",
      poveznica: "Ako u mejlu umesto koda vidiš link, samo klikni na njega na ovom uređaju.",
      natrag: "Nazad", podslogan: "Tankovi, burad, berba i prodaja na jednom mestu.",
    },
  },

  mk: {
    nav: { demo: "Пробај демо", prijava: "Најава" },
    hero: {
      naslov: "Целата визба на еден екран",
      podnaslov: "Танкови, буриња, вина, берба и продажба. Внесуваш од мобилен со неколку допири, а состојбата на секој сад апликацијата ја пресметува сама.",
      demo: "Пробај го демото бесплатно",
      prijava: "Веќе имам профил",
      sitno: "Без инсталација и без картичка. Работи на мобилен и компјутер.",
    },
    slika: { tankovi: "во танкови", bacve: "во буриња", slobodno: "слободно" },
    kako: {
      naslov: "Како работи",
      koraci: [
        ["Ја поставуваш својата визба", "Простории, танкови и буриња, со зафатнина и материјал. Ако сè е во Excel или на хартија, испрати ни и ние ќе го внесеме наместо тебе."],
        ["Внесуваш што работиш", "Претакање, дополнување, сулфурирање, анализи, полнење и продажба. Секој внес е неколку допири, и во визбата, од мобилен."],
        ["Состојбата се пресметува сама", "Колку литри има во секој сад, колку шишиња на залиха и низ што поминало секое вино, од грозје до шише."],
      ],
    },
    sto: {
      naslov: "Што добиваш",
      stavke: [
        ["План на визбата", "Секој сад нацртан според зафатнината, со нивото и бојата на виното. Клик ги отвора сите податоци."],
        ["Картичка за буре", "Производител, печење, даб и година. Предупредување ако претураш вино во буре со сомнеж за Brett."],
        ["Анализи", "Сопствени мерења и наоди од лабораторија, кај секое вино."],
        ["Берба по денови", "Секоја испорака со парцела, килограми и шеќер, сопствено или купено грозје."],
        ["Полнење и продажба", "Шишиња и рефус со цени. Залихата шишиња се менува сама."],
        ["Дневник што не се брише", "Кој што внел и кога. Енологот и визбарот работат во иста визба, секој од својот мобилен."],
      ],
    },
    zaKoga: {
      naslov: "За мали и средни винарии",
      tekst: "За семејни винарии и визби со неколку десетини садови што денес водат тетратка и Excel. Не мора да си информатичар: ако знаеш да испратиш порака од мобилен, ќе знаеш и ова.",
    },
    obrasci: {
      naslov: "Евиденции за твојата држава",
      tekst: "Во Хрватска апликацијата веќе ги подготвува податоците за изјавата за берба. За Северна Македонија евиденциите ги правиме заедно со првите македонски винарии.",
    },
    cijena: {
      naslov: "Цена",
      mj: "49 €", god: "499 €", mjPo: "месечно", godPo: "годишно",
      napomena: "Плаќаш со картичка, без договор. Со годишно плаќање заштедуваш 89 €.",
      demo: "Прво пробај го демото",
    },
    pitanja: {
      naslov: "Прашања",
      lista: [
        ["Дали треба нешто да инсталирам?", "Не. Ја отвораш страницата на мобилен или компјутер и се најавуваш со код што стигнува на е-пошта. Нема лозинка."],
        ["Што има во демото?", "Измислена винарија со танкови, буриња, вина и берба. Добиваш своја копија и правиш што сакаш, никој друг не ја гледа."],
        ["Може ли да ги пренесам постојните табели?", "Може. Испрати ни Excel или фотографија од списокот и ние ќе го внесеме, ти само провери."],
        ["Кој ги гледа моите податоци?", "Само луѓето што ти ќе ги поканиш во својата винарија."],
      ],
    },
    podnozje: "Изработка и одржување: MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Отвори ја демо визбата",
      demoOpis: "Внеси ја својата е-пошта и ќе добиеш код за влез. Добиваш своја копија од демо визбата: слободно претурај, полни шишиња и продавај, никој друг не гледа.",
      naslov: "Најава",
      opis: "Внеси ја својата е-пошта. Ќе ти испратиме код за влез, без лозинка. Ако влегуваш прв пат, профилот се прави сам.",
      email: "Е-пошта", posalji: "Испрати ми код", saljem: "Испраќам…",
      krivEmail: "Внеси точна е-адреса.", pricekaj: "Почекај една минута и обиди се повторно.", neMogu: "Не можам да испратам код: ",
      poslano: (m) => `Испративме код на ${m}. Провери и во несакана пошта (spam).`,
      kodNaslov: "Внеси го кодот", kodPolje: "Код од е-поштата", kratakKod: "Кодот има најмалку 6 бројки.",
      krivKod: "Кодот не е точен или е истечен. Побарај нов.", udji: "Влези", provjeravam: "Проверувам…",
      drugiEmail: "Друга е-пошта", noviKod: "Испрати нов код",
      poveznica: "Ако во пораката наместо код гледаш линк, само кликни на него на овој уред.",
      natrag: "Назад", podslogan: "Танкови, буриња, берба и продажба на едно место.",
    },
  },

  sq: {
    nav: { demo: "Provo demon", prijava: "Hyr" },
    hero: {
      naslov: "E gjithë kantina në një ekran",
      podnaslov: "Rezervuarë, fuçi, verëra, vjelja dhe shitja. Regjistron nga telefoni me disa prekje, dhe aplikacioni llogarit vetë sa ka në çdo enë.",
      demo: "Provo demon falas",
      prijava: "Kam tashmë llogari",
      sitno: "Pa instalim dhe pa kartë. Punon në telefon dhe kompjuter.",
    },
    slika: { tankovi: "në rezervuarë", bacve: "në fuçi", slobodno: "bosh" },
    kako: {
      naslov: "Si funksionon",
      koraci: [
        ["Ndërton kantinën tënde", "Dhomat, rezervuarët dhe fuçitë, me vëllimin dhe materialin. Nëse i ke në Excel ose në letër, na i dërgo dhe i fusim ne për ty."],
        ["Regjistron atë që bën", "Transferimet, plotësimet, sulfitimin, analizat, mbushjen në shishe dhe shitjet. Çdo regjistrim kërkon disa prekje, edhe në kantinë nga telefoni."],
        ["Gjendja llogaritet vetë", "Sa litra ka në çdo enë, sa shishe ka në stok dhe nga çfarë ka kaluar çdo verë, nga rrushi te shishja."],
      ],
    },
    sto: {
      naslov: "Çfarë merr",
      stavke: [
        ["Plani i kantinës", "Çdo enë e vizatuar sipas vëllimit, me nivelin dhe ngjyrën e verës. Një klik hap të gjitha të dhënat."],
        ["Kartela e fuçisë", "Prodhuesi, pjekja, lisi dhe viti. Paralajmërim nëse hedh verë në një fuçi të dyshuar për Brett."],
        ["Analizat", "Matjet e tua dhe rezultatet e laboratorit, pranë çdo vere."],
        ["Vjelja dita-ditës", "Çdo dorëzim me parcelën, kilogramët dhe sheqerin, rrush i yti ose i blerë."],
        ["Mbushja dhe shitja", "Shishe dhe verë me shumicë me çmime. Stoku i shisheve ndryshon vetë."],
        ["Ditar që nuk fshihet", "Kush regjistroi çfarë dhe kur. Enologu dhe punëtori i kantinës punojnë në të njëjtën kantinë, secili nga telefoni i vet."],
      ],
    },
    zaKoga: {
      naslov: "Për kantina të vogla dhe të mesme",
      tekst: "Për kantina familjare me disa dhjetëra enë që sot mbajnë fletore dhe Excel. Nuk duhet të jesh informatikan: nëse di të dërgosh një mesazh nga telefoni, di edhe këtë.",
    },
    obrasci: {
      naslov: "Regjistrat për vendin tënd",
      tekst: "Në Kroaci aplikacioni përgatit tashmë të dhënat për deklaratën e vjeljes. Për Shqipërinë regjistrat kombëtarë i ndërtojmë së bashku me kantinat e para shqiptare.",
    },
    cijena: {
      naslov: "Çmimi",
      mj: "49 €", god: "499 €", mjPo: "në muaj", godPo: "në vit",
      napomena: "Paguan me kartë, pa kontratë. Me pagesë vjetore kursen 89 €.",
      demo: "Provo fillimisht demon",
    },
    pitanja: {
      naslov: "Pyetje",
      lista: [
        ["A duhet të instaloj diçka?", "Jo. Hap faqen në telefon ose kompjuter dhe hyn me një kod që të vjen me email. Nuk ka fjalëkalim."],
        ["Çfarë ka në demo?", "Një kantinë e trilluar me rezervuarë, fuçi, verëra dhe vjelje. Merr kopjen tënde dhe bën çfarë të duash, askush tjetër nuk e sheh."],
        ["A mund të sjell tabelat që kam?", "Po. Na dërgo Excel-in ose një foto të listës dhe e fusim ne, ti vetëm e kontrollon."],
        ["Kush i sheh të dhënat e mia?", "Vetëm njerëzit që fton ti në kantinën tënde."],
      ],
    },
    podnozje: "Krijuar dhe mirëmbajtur nga MangAI · marko@mangai.hr",
    login: {
      demoNaslov: "Hap kantinën demo",
      demoOpis: "Shkruaj email-in tënd dhe do të marrësh një kod hyrjeje. Merr kopjen tënde të kantinës demo: transfero, mbush shishe dhe shit, askush tjetër nuk e sheh.",
      naslov: "Hyrje",
      opis: "Shkruaj email-in tënd. Do të të dërgojmë një kod hyrjeje, pa fjalëkalim. Nëse hyn për herë të parë, profili krijohet vetë.",
      email: "Email", posalji: "Më dërgo kodin", saljem: "Po dërgoj…",
      krivEmail: "Shkruaj një adresë email të saktë.", pricekaj: "Prit një minutë dhe provo përsëri.", neMogu: "Nuk mund ta dërgoj kodin: ",
      poslano: (m) => `Të dërguam kodin në ${m}. Kontrollo edhe dosjen spam.`,
      kodNaslov: "Shkruaj kodin", kodPolje: "Kodi nga email-i", kratakKod: "Kodi ka të paktën 6 shifra.",
      krivKod: "Kodi nuk është i saktë ose ka skaduar. Kërko një të ri.", udji: "Hyr", provjeravam: "Po kontrolloj…",
      drugiEmail: "Email tjetër", noviKod: "Dërgo kod të ri",
      poveznica: "Nëse në email sheh një lidhje në vend të kodit, thjesht kliko mbi të në këtë pajisje.",
      natrag: "Kthehu", podslogan: "Rezervuarë, fuçi, vjelja dhe shitja në një vend.",
    },
  },
};
