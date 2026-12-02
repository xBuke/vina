"use client";
import { useEffect, useState } from "react";

export type Dan = { datum: string; max: number; min: number; kisa: number; vjer: number; kod: number; vjetar: number };
export type Prognoza = { dani: Dan[]; sada?: { t: number; vlaga: number; kod: number } };

const cache = new Map<string, { t: number; p: Prognoza }>();

/** Prognoza za lokaciju (Open-Meteo), keširano 30 min. */
export function usePrognoza(lat?: number, lon?: number) {
  const [p, setP] = useState<Prognoza | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (lat == null || lon == null) return;
    const k = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const c = cache.get(k);
    if (c && Date.now() - c.t < 30 * 60e3) { setP(c.p); return; }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,wind_speed_10m_max&timezone=Europe%2FZagreb&forecast_days=7`;
    fetch(url).then((r) => r.json()).then((j) => {
      const d = j.daily;
      const pr: Prognoza = {
        dani: d.time.map((t: string, i: number) => ({ datum: t, max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], kisa: d.precipitation_sum[i], vjer: d.precipitation_probability_max?.[i] ?? 0, kod: d.weather_code[i], vjetar: d.wind_speed_10m_max[i] })),
        sada: j.current ? { t: j.current.temperature_2m, vlaga: j.current.relative_humidity_2m, kod: j.current.weather_code } : undefined,
      };
      cache.set(k, { t: Date.now(), p: pr });
      setP(pr);
    }).catch(() => setErr(true));
  }, [lat, lon]);
  return { p, err };
}

export function opisVremena(kod: number): [string, string] {
  if (kod === 0) return ["sunce", "Vedro"];
  if (kod <= 2) return ["sunce", "Pretežno sunčano"];
  if (kod === 3) return ["oblak", "Oblačno"];
  if (kod <= 48) return ["oblak", "Magla"];
  if (kod <= 67) return ["kisa", "Kiša"];
  if (kod <= 77) return ["oblak", "Snijeg"];
  if (kod <= 82) return ["kisa", "Pljuskovi"];
  return ["kisa", "Grmljavina"];
}

export const DANI = ["ned", "pon", "uto", "sri", "čet", "pet", "sub"];
