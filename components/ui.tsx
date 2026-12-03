"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { ls, lsSet } from "@/lib/format";

export function Btn({ children, kind = "primary", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "ghost" | "danger" | "soft" }) {
  const k = {
    primary: "bg-wine text-white hover:bg-wine-dark disabled:bg-stone-300",
    ghost: "bg-white text-ink border border-line hover:bg-stone-50",
    soft: "bg-stone-100 text-ink hover:bg-stone-200",
    danger: "bg-white text-red-700 border border-red-200 hover:bg-red-50",
  }[kind];
  return (
    <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 min-h-12 font-semibold text-[16px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine disabled:cursor-not-allowed ${k} ${className}`}>
      {children}
    </button>
  );
}

export function Field({ label, help, children, htmlFor }: { label: string; help?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="mb-4">
      <label htmlFor={htmlFor} className="block font-semibold mb-1">{label}</label>
      {help && <p className="text-sm text-mute mb-1.5">{help}</p>}
      {children}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-stone-300 bg-white px-3 min-h-12 text-[17px] focus:outline-2 focus:outline-wine focus:border-wine";
export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={`${inputCls} ${p.className || ""}`} />;
}
export function NumInput({ value, onChange, unit, id, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; unit?: string; id?: string; placeholder?: string; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <input id={id} inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${unit ? "pr-16" : ""} tabular-nums`} />
      {unit && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-mute font-medium pointer-events-none">{unit}</span>}
    </div>
  );
}
export function Select({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={`${inputCls} ${p.className || ""}`}>{children}</select>;
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={`${inputCls} py-2 min-h-24 ${p.className || ""}`} />;
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="grid gap-2 mb-4" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }} role="radiogroup">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-h-12 rounded-xl border px-2 font-semibold ${value === v ? "border-wine bg-wine/10 text-wine" : "border-stone-300 bg-white"}`}>{tr(l)}</button>
      ))}
    </div>
  );
}

export function Dot({ c, size = 14 }: { c: string; size?: number }) {
  return <span className="inline-block rounded-full shrink-0 border border-black/15" style={{ background: c, width: size, height: size }} />;
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    ref.current?.scrollTo(0, 0);
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end md:items-stretch md:justify-end">
      <div className="absolute inset-0 bg-black/35" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true"
        className={`relative w-full ${wide ? "md:w-[560px]" : "md:w-[480px]"} max-h-[92dvh] md:max-h-none md:h-full overflow-y-auto bg-white rounded-t-3xl md:rounded-none shadow-2xl pb-[max(24px,env(safe-area-inset-bottom))]`}>
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur flex items-center gap-3 px-5 pt-4 pb-3 border-b border-line">
          <div className="flex-1 min-w-0 text-xl font-bold leading-tight">{title}</div>
          <button onClick={onClose} aria-label={tr("Zatvori")} className="w-11 h-11 rounded-full bg-stone-100 text-2xl leading-none hover:bg-stone-200">×</button>
        </div>
        <div className="px-5 pt-4">{children}</div>
      </div>
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" | "error" | "ok" }) {
  const t = { info: "bg-stone-100 text-ink", warn: "bg-amber-50 text-amber-900 border border-amber-200", error: "bg-red-50 text-red-800 border border-red-200", ok: "bg-green-50 text-green-900 border border-green-200" }[tone];
  return <div className={`rounded-xl px-4 py-3 text-[15px] mb-4 ${t}`}>{children}</div>;
}

export function Summary({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-wine/5 border border-wine/20 px-4 py-3 mb-4 text-[16px] leading-snug">{children}</div>;
}

export function Strelica({ open, size = 18 }: { open: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={`shrink-0 transition-transform ${open ? "rotate-90" : ""}`}>
      <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Otvoreno/zatvoreno koje se pamti na ovom uređaju. */
export function useOtvoreno(key: string | undefined, def: boolean): [boolean, (v: boolean) => void] {
  const [o, setO] = useState(() => (key ? ls(key, def ? "1" : "0") === "1" : def));
  return [o, (v: boolean) => { setO(v); if (key) lsSet(key, v ? "1" : "0"); }];
}

/** Sklopivi blok: naslov s brojkama, a sadržaj se otvara dodirom. */
export function Harmonika({ naslov, meta, desno, ispod, children, open, onToggle, className = "", headClass = "px-4 py-3" }: {
  naslov: React.ReactNode; meta?: React.ReactNode; desno?: React.ReactNode; ispod?: React.ReactNode; children: React.ReactNode;
  open: boolean; onToggle: () => void; className?: string; headClass?: string;
}) {
  return (
    <section className={className}>
      <button onClick={onToggle} aria-expanded={open} className={`w-full text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-wine ${headClass}`}>
        <div className="flex items-center gap-2">
          <Strelica open={open} />
          <span className="font-bold text-[17px] leading-tight min-w-0">{naslov}</span>
          {meta && <span className="text-mute text-sm whitespace-nowrap">{meta}</span>}
          {desno && <span className="ml-auto pl-2 tabular whitespace-nowrap">{desno}</span>}
        </div>
        {ispod && <div className="mt-2 ml-[26px]">{ispod}</div>}
      </button>
      {open && children}
    </section>
  );
}
