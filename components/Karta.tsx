"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Parcela } from "@/lib/types";

export type ArkodParcela = { geom: any; id: string; naziv: string; povrsinaHa: number; uporaba: number | null };
export type Mod = "pregled" | "arkod" | "crtanje";

const PALETA = ["#7d1631", "#d4a72c", "#2f7d5b", "#3b6ea8", "#b4532a", "#7b4fa0", "#c2417a", "#4a8f8f", "#8a6d3b", "#5b7f2a"];
const POZNATE: Record<string, string> = { "plavac mali": "#7d1631", pošip: "#d4a72c", syrah: "#4b2a6b", tribidrag: "#9c2f2f", grk: "#c9b04a", rukatac: "#b9a23f", merlot: "#5e1f3a", "cabernet sauvignon": "#3d1530", maraština: "#c9b04a" };
export function bojaSorte(s: string | null | undefined) {
  if (!s) return "#8f8a84";
  const k = s.trim().toLowerCase();
  if (POZNATE[k]) return POZNATE[k];
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETA[h % PALETA.length];
}

export default function Karta({ parcele, odabrana, mod, onParcela, onArkod, crtez, setCrtez, satelit = null, visina = "h-[420px] md:h-[560px]" }: {
  parcele: Parcela[]; odabrana?: string | null; mod: Mod; satelit?: { url: string; bbox: number[] } | null;
  onParcela: (id: string) => void; onArkod: (p: ArkodParcela | null, err?: string) => void;
  crtez: [number, number][]; setCrtez: (c: [number, number][]) => void; visina?: string;
}) {
  const div = useRef<HTMLDivElement>(null);
  const st = useRef<any>({});
  const cb = useRef({ onParcela, onArkod, mod, crtez, setCrtez, satelit });
  cb.current = { onParcela, onArkod, mod, crtez, setCrtez, satelit };

  // Inicijalizacija karte
  useEffect(() => {
    let alive = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!alive || !div.current || st.current.map) return;
      const map = L.map(div.current, { zoomControl: true, preferCanvas: false }).setView([43.6, 16.4], 8);
      const sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Satelit: Esri, Maxar, Earthstar Geographics" });
      const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" });
      const arkod = L.tileLayer.wms("https://servisi.apprrr.hr/NIPP/wms", { layers: "NIPP:hr.land_parcels", format: "image/png", transparent: true, attribution: "ARKOD © APPRRR", minZoom: 13, opacity: 0.85 } as any);
      sat.addTo(map);
      L.control.layers({ Satelit: sat, Karta: osm }, { "ARKOD parcele": arkod }, { position: "topright" }).addTo(map);
      L.control.scale({ imperial: false }).addTo(map);
      const sloj = L.layerGroup().addTo(map);
      const kandidat = L.layerGroup().addTo(map);
      const crt = L.layerGroup().addTo(map);
      const satS = L.layerGroup().addTo(map);
      st.current = { L, map, sloj, kandidat, crt, arkod, sat: satS, prvi: true };

      map.on("click", async (e: any) => {
        const c = cb.current;
        if (c.mod === "crtanje") { c.setCrtez([...c.crtez, [e.latlng.lng, e.latlng.lat]]); return; }
        if (c.mod !== "arkod") return;
        const b = map.getBounds(), s = map.getSize(), pt = map.latLngToContainerPoint(e.latlng);
        const u = `https://servisi.apprrr.hr/NIPP/wms?service=WMS&version=1.1.1&request=GetFeatureInfo&layers=NIPP:hr.land_parcels&query_layers=NIPP:hr.land_parcels&styles=&srs=EPSG:4326&bbox=${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}&width=${s.x}&height=${s.y}&x=${Math.round(pt.x)}&y=${Math.round(pt.y)}&info_format=application/json&feature_count=1`;
        try {
          const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
          const j = await (await fetch(u, { signal: ctl.signal })).json(); clearTimeout(t);
          const f = j.features?.[0];
          kandidat.clearLayers();
          if (!f) return c.onArkod(null, "Na tom mjestu nema ARKOD parcele.");
          L.geoJSON(f.geometry, { style: { color: "#ffd23f", weight: 3, dashArray: "6 4", fillOpacity: 0.25 } }).addTo(kandidat);
          c.onArkod({ geom: f.geometry, id: String(f.properties.id), naziv: f.properties.home_name || "", povrsinaHa: (f.properties.area || 0) / 10000, uporaba: f.properties.land_use_id ?? null });
        } catch { c.onArkod(null, "ARKOD servis se ne javlja. Pokušaj ponovo za koji trenutak."); }
      });
      draw();
    })();
    return () => { alive = false; st.current.map?.remove(); st.current = {}; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const draw = () => {
    const { L, map, sloj } = st.current;
    if (!L) return;
    sloj.clearLayers();
    const sa = parcele.filter((p) => p.geom);
    sa.forEach((p) => {
      const boja = bojaSorte(p.sorta);
      const on = p.id === odabrana;
      const ndvi = !!cb.current.satelit;
      const lyr = L.geoJSON(p.geom, { style: { color: on ? "#ffffff" : ndvi ? "#ffffff" : boja, weight: on ? 4 : ndvi ? 1.5 : 2, fillColor: boja, fillOpacity: ndvi ? 0 : on ? 0.55 : 0.35 } });
      lyr.bindTooltip(`<b>${p.oznaka}</b>${p.sorta ? "<br>" + p.sorta : ""}`, { sticky: true });
      lyr.on("click", (e: any) => { if (cb.current.mod === "pregled") { L.DomEvent.stopPropagation(e); cb.current.onParcela(p.id); } });
      lyr.addTo(sloj);
    });
    if (st.current.prvi && sa.length) {
      st.current.prvi = false;
      const g = L.geoJSON({ type: "FeatureCollection", features: sa.map((p) => ({ type: "Feature", geometry: p.geom, properties: {} })) });
      map.fitBounds(g.getBounds(), { padding: [30, 30], maxZoom: 17 });
    }
  };

  useEffect(() => { draw(); }, [parcele, odabrana, satelit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const { L, sat } = st.current;
    if (!L) return;
    sat.clearLayers();
    if (!satelit || satelit.bbox.length !== 4) return;
    const [x0, y0, x1, y1] = satelit.bbox;
    L.imageOverlay(satelit.url, [[y0, x0], [y1, x1]], { opacity: 0.9, interactive: false }).addTo(sat);
  }, [satelit]);

  useEffect(() => {
    const { L, map, arkod, kandidat } = st.current;
    if (!L) return;
    if (mod === "arkod") { if (!map.hasLayer(arkod)) arkod.addTo(map); } else kandidat.clearLayers();
    map.getContainer().style.cursor = mod === "pregled" ? "" : "crosshair";
  }, [mod]);

  useEffect(() => {
    const { L, crt } = st.current;
    if (!L) return;
    crt.clearLayers();
    if (!crtez.length) return;
    const ll = crtez.map(([x, y]) => [y, x]);
    (crtez.length >= 3 ? L.polygon(ll, { color: "#ffd23f", weight: 3, fillOpacity: 0.2 }) : L.polyline(ll, { color: "#ffd23f", weight: 3 })).addTo(crt);
    ll.forEach((p: any) => L.circleMarker(p, { radius: 5, color: "#fff", fillColor: "#ffd23f", fillOpacity: 1, weight: 2 }).addTo(crt));
  }, [crtez]);

  // fokus na odabranu
  useEffect(() => {
    const { L, map } = st.current;
    const p = parcele.find((x) => x.id === odabrana);
    if (!L || !p?.geom) return;
    map.fitBounds(L.geoJSON(p.geom).getBounds(), { padding: [60, 60], maxZoom: 18 });
  }, [odabrana]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={div} className={`w-full ${visina} rounded-2xl overflow-hidden border border-line bg-stone-200 z-0`} role="application" aria-label="Karta vinograda" />;
}

/** Idi na lokaciju (centar). */
export function useNoop() { return null; }
