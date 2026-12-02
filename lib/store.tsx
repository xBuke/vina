"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sb } from "./supabase";
import type { Data, OpInput, Posuda, Vino } from "./types";

type Toast = { text: string; opId?: string; error?: boolean } | null;

type Ctx = {
  data: Data;
  userId: string;
  reload: () => Promise<void>;
  op: (o: OpInput) => Promise<string | null>;
  undo: (opId: string) => Promise<boolean>;
  toast: Toast;
  setToast: (t: Toast) => void;
  vino: (id: string | null | undefined) => Vino | undefined;
  posuda: (id: string | null | undefined) => Posuda | undefined;
  open: (o: Panel) => void;
  panel: Panel;
  close: () => void;
};
export type Panel =
  | null
  | { kind: "posuda"; id: string; action?: string }
  | { kind: "vino"; id: string }
  | { kind: "grupa"; vino: string }
  | { kind: "nova-posuda" }
  | { kind: "berba"; id?: string }
  | { kind: "unos" }
  | { kind: "prodaja-boca"; vino: string; format?: number }
  | { kind: "arhiva"; id: string }
  | { kind: "arhiva-nova"; vino?: string; format?: number };

const C = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(C);
  if (!c) throw new Error("no store");
  return c;
};

async function all<T>(q: any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q().range(from, from + 999);
    if (error) throw error;
    out.push(...(data as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function loadData(vid: string): Promise<Data> {
  const t = (name: string, order = "id", asc = true) => () => sb.from(name).select("*").eq("vinarija_id", vid).order(order, { ascending: asc });
  const [v, clanovi, prostorije, vina, posude, operacije, stavke, analize, dodaci, sredstva, kupci, boce, prodaje, parcele, berba, promjene, arhiva, arhivaKretanja] =
    await Promise.all([
      sb.from("podrum_vinarije").select("id,naziv,kod,je_demo,kopija_od,demo_token").eq("id", vid).single(),
      all(t("podrum_clanovi", "created_at")),
      all(t("podrum_prostorije", "redoslijed")),
      all(t("podrum_vina", "naziv")),
      all(t("podrum_posude", "redoslijed")),
      all(t("podrum_operacije", "kada", false)),
      all(t("podrum_stavke")),
      all(t("podrum_analize", "datum", false)),
      all(t("podrum_dodaci")),
      all(t("podrum_sredstva", "naziv")),
      all(t("podrum_kupci", "naziv")),
      all(t("podrum_boce")),
      all(t("podrum_prodaje", "datum", false)),
      all(t("podrum_parcele", "oznaka")),
      all(t("podrum_berba", "datum", false)),
      sb.from("podrum_promjene").select("*").eq("vinarija_id", vid).order("kada", { ascending: false }).limit(500),
      all(t("podrum_arhiva", "naziv")),
      all(t("podrum_arhiva_kretanja")),
    ]);
  if (v.error) throw v.error;
  return {
    vinarija: v.data as any, clanovi, prostorije, vina, posude, operacije, stavke, analize, dodaci, sredstva, kupci, boce, prodaje, parcele, berba,
    promjene: (promjene as any).data || [],
    arhiva, arhivaKretanja,
  } as Data;
}

export function Store({ vid, userId, initial, children }: { vid: string; userId: string; initial: Data; children: React.ReactNode }) {
  const [data, setData] = useState<Data>(initial);
  const [toast, setToast] = useState<Toast>(null);
  const [panel, setPanel] = useState<Panel>(null);

  const reload = useCallback(async () => {
    try {
      setData(await loadData(vid));
    } catch (e: any) {
      setToast({ text: "Ne mogu osvježiti podatke. Provjeri internet.", error: true });
    }
  }, [vid]);

  useEffect(() => {
    const f = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", f);
    const t = setInterval(reload, 60000);
    return () => {
      document.removeEventListener("visibilitychange", f);
      clearInterval(t);
    };
  }, [reload]);

  const op = useCallback(
    async (o: OpInput) => {
      const { data: id, error } = await sb.rpc("podrum_operacija", {
        p_vinarija: vid,
        p_vrsta: o.vrsta,
        p_opis: o.opis,
        p_datum: o.datum || null,
        p_vino: o.vino || null,
        p_stavke: o.stavke || [],
        p_dodaci: o.dodaci || [],
        p_analiza: o.analiza || null,
        p_boce: o.boce || [],
        p_prodaja: o.prodaja || null,
        p_arhiva: o.arhiva || [],
      });
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return null;
      }
      await reload();
      setToast({ text: "Spremljeno: " + o.opis, opId: id as string });
      return id as string;
    },
    [vid, reload]
  );

  const undo = useCallback(
    async (opId: string) => {
      const { error } = await sb.rpc("podrum_ponisti", { p_operacija: opId });
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return false;
      }
      await reload();
      setToast({ text: "Poništeno. Stanje je vraćeno kako je bilo." });
      return true;
    },
    [reload]
  );

  const maps = useMemo(() => {
    const v = new Map(data.vina.map((x) => [x.id, x]));
    const p = new Map(data.posude.map((x) => [x.id, x]));
    return { v, p };
  }, [data]);

  const value: Ctx = {
    data, userId, reload, op, undo, toast, setToast,
    vino: (id) => (id ? maps.v.get(id) : undefined),
    posuda: (id) => (id ? maps.p.get(id) : undefined),
    panel, open: setPanel, close: () => setPanel(null),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function cleanErr(m: string) {
  if (/fetch|network/i.test(m)) return "Nema veze s internetom. Pokušaj ponovo.";
  return m.replace(/^.*?ERROR:\s*/, "");
}

// helpers on data
export function bocaZaliha(data: Data) {
  const m = new Map<string, number>();
  data.boce.forEach((b) => m.set(b.vino_id, (m.get(b.vino_id) || 0) + b.kolicina));
  return m;
}
/** Zaliha boca po vinu i formatu: ključ "vinoId|format". */
export function bocaZalihaFmt(data: Data) {
  const m = new Map<string, number>();
  data.boce.forEach((b) => { const k = `${b.vino_id}|${Number(b.format || 0.75)}`; m.set(k, (m.get(k) || 0) + b.kolicina); });
  return m;
}
export function arhivaStanje(data: Data) {
  const m = new Map<string, number>();
  data.arhivaKretanja.forEach((k) => m.set(k.arhiva_id, (m.get(k.arhiva_id) || 0) + k.kolicina));
  return m;
}
export function aktivneOp(data: Data) {
  return new Set(data.operacije.filter((o) => !o.ponistena_s && o.vrsta !== "ponistenje").map((o) => o.id));
}
