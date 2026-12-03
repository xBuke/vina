"use client";
import { tr } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { kadaTekst } from "@/lib/format";

/** Traka ispod zaglavlja: nema veze, unosi čekaju slanje ili neki nisu mogli biti poslani. */
function razlog(g: string) {
  const m = g.match(/^@(nesigurno|promijenjeno):(.*)$/);
  if (!m) return g;
  return m[1] === "nesigurno"
    ? tr("Nije sigurno je li unos upisan: stanje posude {0} je drugačije nego kad je unos napravljen. Provjeri posudu pa unos obriši ili upiši ponovo.", m[2])
    : tr("Posudu {0} je u međuvremenu netko promijenio, pa unos nije poslan. Provjeri stanje i upiši ga ponovo.", m[2]);
}

export default function TrakaVeze() {
  const { veza } = useStore();
  const { bezVeze, ceka, neuspjeli, salje, posalji, odbaci } = veza;
  if (!bezVeze && !ceka && !neuspjeli.length) return null;
  return (
    <div data-veza className="border-b border-line">
      {(bezVeze || ceka > 0) && (
        <div className={bezVeze ? "bg-stone-800 text-white" : "bg-sky-50 text-sky-950"}>
          <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-2 text-[14.5px] flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="flex-1 min-w-[14rem]">
              {bezVeze ? <><b>{tr("Nema veze.")}</b>{" "}{tr("Pretakanja, sredstva, analize i bilješke spremaju se na uređaju i šalju se sami kad se veza vrati.")}</> : <b>{salje ? tr("Šaljem unose s uređaja…") : tr("Unosi s uređaja čekaju slanje.")}</b>}
              {ceka > 0 && <span className="whitespace-nowrap">{" "}{tr("Čeka: {0}.", ceka)}</span>}
            </p>
            <button onClick={posalji} disabled={salje} className={`rounded-lg px-3 h-9 font-semibold whitespace-nowrap ${bezVeze ? "bg-white/15" : "bg-sky-900 text-white"}`}>{salje ? tr("Šaljem…") : bezVeze ? tr("Pokušaj ponovo") : tr("Pošalji sada")}</button>
          </div>
        </div>
      )}
      {neuspjeli.length > 0 && (
        <div className="bg-red-50 text-red-950">
          <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-3 text-[14.5px]">
            <b className="block mb-1">{tr("Ovi unosi s uređaja nisu poslani:")}</b>
            <ul className="space-y-2">
              {neuspjeli.map((c) => (
                <li key={c.id} className="rounded-xl bg-white border border-red-200 px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex-1 min-w-[14rem]"><b className="block">{c.o.opis}</b><span className="block text-red-800">{razlog(c.greska || "")}</span><span className="block text-[13px] text-mute">{tr("upisano")}{" "}{kadaTekst(c.kada)}</span></span>
                  <button onClick={() => odbaci(c.id)} className="rounded-lg border border-red-300 px-3 h-9 font-semibold whitespace-nowrap">{tr("Obriši unos")}</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
