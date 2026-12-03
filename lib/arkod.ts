import proj4 from "proj4";

// HTRS96/TM (EPSG:3765), službena projekcija za Hrvatsku. ARKOD u njoj vraća koordinate na milimetar,
// a u EPSG:4326 ih zaokruži na 4 decimale (~10 m), pa se oblik table iskrivi.
const HTRS = "+proj=tmerc +lat_0=0 +lon_0=16.5 +k=0.9999 +x_0=500000 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs";
const WGS = "EPSG:4326";

export type ArkodRezultat = { geom: any; id: string; naziv: string; povrsinaHa: number; uporaba: number | null };

const r7 = (x: number) => Math.round(x * 1e7) / 1e7;

function uWgs(geom: any): any {
  const t = (c: any): any => (typeof c[0] === "number" ? (([x, y]) => [r7(x), r7(y)])(proj4(HTRS, WGS, [c[0], c[1]])) : c.map(t));
  return { type: geom.type, coordinates: t(geom.coordinates) };
}

/** ARKOD parcela na točki (lon, lat). */
export async function arkodNaTocki(lon: number, lat: number, signal?: AbortSignal): Promise<ArkodRezultat | null> {
  const [x, y] = proj4(WGS, HTRS, [lon, lat]);
  const d = 25; // 50 × 50 m prozor, 101 px → ~0,5 m po pikselu
  const u = `https://servisi.apprrr.hr/NIPP/wms?service=WMS&version=1.1.1&request=GetFeatureInfo&layers=NIPP:hr.land_parcels&query_layers=NIPP:hr.land_parcels&styles=&srs=EPSG:3765&bbox=${x - d},${y - d},${x + d},${y + d}&width=101&height=101&x=50&y=50&info_format=application/json&feature_count=1`;
  const j = await (await fetch(u, { signal })).json();
  const f = j.features?.[0];
  if (!f?.geometry) return null;
  return { geom: uWgs(f.geometry), id: String(f.properties.id), naziv: f.properties.home_name || "", povrsinaHa: (f.properties.area || 0) / 10000, uporaba: f.properties.land_use_id ?? null };
}

/** Je li geometrija spremljena sa zaokruženim koordinatama (stari ARKOD uvoz)? */
export function grubaGeometrija(geom: any) {
  if (!geom) return false;
  let ukupno = 0, grubo = 0;
  const walk = (c: any) => { if (typeof c[0] === "number") { ukupno++; if (Math.abs(c[0] * 1e4 - Math.round(c[0] * 1e4)) < 1e-6 && Math.abs(c[1] * 1e4 - Math.round(c[1] * 1e4)) < 1e-6) grubo++; } else c.forEach(walk); };
  walk(geom.coordinates);
  return ukupno > 4 && grubo / ukupno > 0.9;
}
