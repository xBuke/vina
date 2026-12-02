"use client";
import { useCallback, useEffect, useState } from "react";
import { sb } from "./supabase";
import type { Parcela } from "./types";

export type NdviTocka = { d: string; v: number; sd: number };
export type NdviTabla = { id: string; tocke: NdviTocka[]; greska?: string };

const TTL = 12 * 3600e3;

function kljuc(p: Parcela) {
  const s = JSON.stringify(p.geom);
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return `ndvi:${p.id}:${h.toString(36)}`;
}

export function ndviIzSpremnika(p: Parcela): NdviTocka[] | null {
  if (!p.geom) return null;
  try {
    const x = JSON.parse(localStorage.getItem(kljuc(p)) || "null");
    return x?.tocke || null;
  } catch { return null; }
}

async function auth(): Promise<Record<string, string>> {
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

export async function dohvatiNdvi(parcele: Parcela[], sila = false): Promise<Map<string, NdviTocka[]>> {
  const out = new Map<string, NdviTocka[]>();
  const treba: Parcela[] = [];
  parcele.filter((p) => p.geom).forEach((p) => {
    try {
      const x = JSON.parse(localStorage.getItem(kljuc(p)) || "null");
      if (!sila && x && Date.now() - x.t < TTL) { out.set(p.id, x.tocke); return; }
    } catch { /* */ }
    treba.push(p);
  });
  for (let i = 0; i < treba.length; i += 25) {
    const dio = treba.slice(i, i + 25);
    const r = await fetch("/api/ndvi", { method: "POST", headers: { "content-type": "application/json", ...(await auth()) }, body: JSON.stringify({ geoms: dio.map((p) => ({ id: p.id, geom: p.geom })) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Satelitski podaci trenutno nisu dostupni.");
    (j.table as NdviTabla[]).forEach((t) => {
      const p = dio.find((x) => x.id === t.id);
      if (!p) return;
      out.set(t.id, t.tocke);
      if (!t.greska) try { localStorage.setItem(kljuc(p), JSON.stringify({ t: Date.now(), tocke: t.tocke })); } catch { /* */ }
    });
  }
  return out;
}

export function useNdvi(parcele: Parcela[], auto = true) {
  const [podaci, setPodaci] = useState<Map<string, NdviTocka[]>>(() => {
    const m = new Map<string, NdviTocka[]>();
    if (typeof window !== "undefined") parcele.forEach((p) => { const t = ndviIzSpremnika(p); if (t) m.set(p.id, t); });
    return m;
  });
  const [ucitava, setUcitava] = useState(false);
  const [greska, setGreska] = useState<string | null>(null);
  const sGeom = parcele.filter((p) => p.geom);
  const potpis = sGeom.map((p) => p.id).join(",");
  const ucitaj = useCallback(async (sila = false) => {
    if (!sGeom.length) return;
    setUcitava(true); setGreska(null);
    try { setPodaci(await dohvatiNdvi(sGeom, sila)); } catch (e: any) { setGreska(e.message); }
    setUcitava(false);
  }, [potpis]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (auto) ucitaj(); }, [ucitaj, auto]);
  return { podaci, ucitava, greska, ucitaj };
}

export async function ndviSlika(parcele: Parcela[], dana = 45): Promise<{ url: string; bbox: number[] }> {
  const sGeom = parcele.filter((p) => p.geom);
  const r = await fetch("/api/ndvi", { method: "POST", headers: { "content-type": "application/json", ...(await auth()) }, body: JSON.stringify({ vrsta: "slika", dana, geoms: sGeom.map((p) => ({ id: p.id, geom: p.geom })) }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "Satelitska slika nije dostupna."); }
  const bbox = (r.headers.get("x-bbox") || "").split(",").map(Number);
  return { url: URL.createObjectURL(await r.blob()), bbox };
}

/** Boja za NDVI vrijednost (ista ljestvica kao na karti). */
export function ndviBoja(v: number | null | undefined) {
  if (v == null) return "#c9c4be";
  const L: [number, string][] = [[0.1, "#d7301f"], [0.2, "#fc8d59"], [0.3, "#fdcc8a"], [0.4, "#e8e27a"], [0.5, "#b5d96b"], [0.6, "#91cf60"], [0.7, "#1a9850"], [9, "#006837"]];
  return L.find(([g]) => v < g)![1];
}

export function ndviOpis(v: number | null | undefined) {
  if (v == null) return "nema snimke";
  if (v < 0.2) return "golo tlo / bez lista";
  if (v < 0.35) return "slabo zeleno";
  if (v < 0.5) return "umjereno";
  if (v < 0.65) return "dobro";
  return "bujno";
}

export const zadnja = (t: NdviTocka[] | undefined) => (t && t.length ? t[t.length - 1] : undefined);

/** Table koje u zadnjoj snimci značajno zaostaju za ostalima (isti dan snimke). */
export function zaostaju(parcele: Parcela[], podaci: Map<string, NdviTocka[]>) {
  const zad = parcele.map((p) => ({ p, z: zadnja(podaci.get(p.id)) })).filter((x) => x.z) as { p: Parcela; z: NdviTocka }[];
  if (zad.length < 3) return [];
  const maxD = zad.reduce((m, x) => (x.z.d > m ? x.z.d : m), "");
  const granica = new Date(new Date(maxD).getTime() - 10 * 864e5).toISOString().slice(0, 10);
  zad.splice(0, zad.length, ...zad.filter((x) => x.z.d >= granica));
  if (zad.length < 3) return [];
  const vr = zad.map((x) => x.z.v).sort((a, b) => a - b);
  const med = vr[Math.floor(vr.length / 2)];
  if (med < 0.25) return []; // zima / mirovanje: razlike ne znače puno
  return zad.filter((x) => x.z.v < med - 0.12).map((x) => ({ parcela: x.p, v: x.z.v, prosjek: med, d: x.z.d }));
}
