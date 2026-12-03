"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useStore } from "@/lib/store";

export default function UndoBtn({ opId, className = "" }: { opId: string; className?: string }) {
  const { undo } = useStore();
  const [ask, setAsk] = useState(false);
  if (!ask) return <button onClick={() => setAsk(true)} className={`underline text-wine font-semibold min-h-9 ${className}`}>{tr("Poništi")}</button>;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="text-ink">{tr("Sigurno?")}</span>
      <button onClick={() => { setAsk(false); undo(opId); }} className="rounded-lg bg-wine text-white px-3 min-h-9 font-semibold">{tr("Da, poništi")}</button>
      <button onClick={() => setAsk(false)} className="rounded-lg bg-stone-100 px-3 min-h-9 font-semibold">{tr("Ne")}</button>
    </span>
  );
}
