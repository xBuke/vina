import { PRAVNO_OBJAVLJENO, TVRTKA } from "@/lib/tvrtka";

export function PravnaStranica({ naslov, children }: { naslov: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-paper text-ink">
      <div className="max-w-[46rem] mx-auto px-5 py-8 md:py-12">
        <a href="/" className="inline-flex items-center gap-2 font-bold text-lg mb-6"><img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg" />Podrum</a>
        {!PRAVNO_OBJAVLJENO && <p className="rounded-xl border border-amber-300 bg-amber-50 text-amber-950 px-4 py-3 mb-6"><b>Nacrt.</b> Ovaj tekst još nije pravno pregledan i ne vrijedi kao konačan.</p>}
        <h1 className="text-[32px] md:text-[40px] font-bold leading-tight tracking-tight mb-2">{naslov}</h1>
        <p className="text-mute mb-8">{TVRTKA.vrijediOd ? `Vrijedi od ${TVRTKA.vrijediOd}.` : "Datum stupanja na snagu upisuje se pri objavi."}</p>
        <div className="space-y-6 text-[16.5px] leading-relaxed [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:underline">{children}</div>
        <p className="text-mute text-sm mt-10 pt-6 border-t border-line"><a className="underline" href="/uvjeti">Uvjeti korištenja</a> · <a className="underline" href="/privatnost">Pravila privatnosti</a> · <a className="underline" href="/">Naslovnica</a></p>
      </div>
    </main>
  );
}

export function Prodavatelj() {
  return (
    <p>
      {TVRTKA.naziv}, vl. {TVRTKA.vlasnik}, {TVRTKA.adresa}{TVRTKA.oib ? `, OIB ${TVRTKA.oib}` : ""}{TVRTKA.mbo ? `, MBO ${TVRTKA.mbo}` : ""}. E-mail: <a href={`mailto:${TVRTKA.email}`}>{TVRTKA.email}</a>, telefon: {TVRTKA.telefon}.
    </p>
  );
}
