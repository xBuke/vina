import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vobddhxkfzytnpfqcwns.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_OrIIQAJaPzwragTVc_HOhw_zENTFSjD";
const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const SH = "https://sh.dataspace.copernicus.eu/api/v1";
const CRS84 = "http://www.opengis.net/def/crs/OGC/1.3/CRS84";

let tok: { v: string; exp: number } | null = null;
async function shToken() {
  if (tok && tok.exp > Date.now() + 30_000) return tok.v;
  const id = process.env.COPERNICUS_CLIENT_ID, secret = process.env.COPERNICUS_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Copernicus ključevi nisu postavljeni.");
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  });
  if (!r.ok) throw new Error(`Copernicus prijava nije uspjela (${r.status}).`);
  const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 300) * 1000 };
  return tok.v;
}

/** Samo prijavljeni korisnici aplikacije smiju trošiti kvotu. */
async function prijavljen(req: Request) {
  const a = req.headers.get("authorization");
  if (!a?.startsWith("Bearer ")) return false;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: a } });
  return r.ok;
}

// Pikseli s oblakom, sjenom, snijegom i sl. se preskaču (Sentinel-2 SCL klasifikacija).
const EVAL_STAT = `//VERSION=3
function setup(){return{input:[{bands:["B04","B08","SCL","dataMask"]}],output:[{id:"ndvi",bands:1,sampleType:"FLOAT32"},{id:"dataMask",bands:1}]}}
function evaluatePixel(s){var n=(s.B08-s.B04)/(s.B08+s.B04);var ok=s.dataMask==1&&(s.SCL==4||s.SCL==5||s.SCL==7)&&isFinite(n);return{ndvi:[n],dataMask:[ok?1:0]}}`;

const EVAL_SLIKA = `//VERSION=3
function setup(){return{input:["B04","B08","SCL","dataMask"],output:{bands:4}}}
var viz=new ColorRampVisualizer([[-0.1,0x8c2d04],[0.1,0xd7301f],[0.2,0xfc8d59],[0.3,0xfdcc8a],[0.4,0xffffbf],[0.5,0xd9ef8b],[0.6,0x91cf60],[0.7,0x1a9850],[0.85,0x006837]]);
function evaluatePixel(s){var n=(s.B08-s.B04)/(s.B08+s.B04);var ok=s.dataMask==1&&(s.SCL==4||s.SCL==5||s.SCL==7);var c=viz.process(n);return[c[0],c[1],c[2],ok?1:0]}`;

type Geo = { id: string; geom: any };

/** Očisti oblik: makni uzastopne iste točke i rupe/prstene koji su se urušili. Sentinel Hub odbija neispravne poligone. */
function ocisti(geom: any) {
  const prsten = (r: number[][]) => {
    const o: number[][] = [];
    r.forEach((c) => { const z = o[o.length - 1]; if (!z || z[0] !== c[0] || z[1] !== c[1]) o.push([c[0], c[1]]); });
    if (o.length && (o[0][0] !== o[o.length - 1][0] || o[0][1] !== o[o.length - 1][1])) o.push(o[0]);
    let a = 0; for (let i = 0; i < o.length - 1; i++) a += o[i][0] * o[i + 1][1] - o[i + 1][0] * o[i][1];
    return o.length >= 4 && Math.abs(a) > 1e-10 ? o : null;
  };
  const poli = (p: number[][][]) => { const v = p.map(prsten); if (!v[0]) return null; return [v[0], ...v.slice(1).filter(Boolean)] as number[][][]; };
  if (geom.type === "Polygon") { const p = poli(geom.coordinates); return p ? { type: "Polygon", coordinates: p } : null; }
  const ps = (geom.coordinates as number[][][][]).map(poli).filter(Boolean);
  return ps.length ? { type: "MultiPolygon", coordinates: ps } : null;
}

function provjeri(geoms: Geo[]) {
  if (!Array.isArray(geoms) || !geoms.length || geoms.length > 80) return "Pošalji između 1 i 80 tabli.";
  for (const g of geoms) {
    if (!g?.geom || !["Polygon", "MultiPolygon"].includes(g.geom.type)) return "Neispravan oblik table.";
    if (JSON.stringify(g.geom).length > 200_000) return "Oblik table je prevelik.";
  }
  return null;
}

async function uParalelno<T, R>(xs: T[], n: number, f: (x: T) => Promise<R>) {
  const out: R[] = new Array(xs.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => {
    while (i < xs.length) { const k = i++; out[k] = await f(xs[k]); }
  }));
  return out;
}

async function statistika(t: string, g: Geo, from: string, to: string) {
  const body = {
    input: {
      bounds: { geometry: g.geom, properties: { crs: CRS84 } },
      data: [{ type: "sentinel-2-l2a", dataFilter: { maxCloudCoverage: 80 } }],
    },
    aggregation: {
      timeRange: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
      aggregationInterval: { of: "P5D", lastIntervalBehavior: "SHORTEN" },
      evalscript: EVAL_STAT,
      resx: 0.00012, resy: 0.00009,
    },
    calculations: { default: {} },
  };
  const r = await fetch(`${SH}/statistics`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) { console.error("ndvi stat", r.status, (await r.text()).slice(0, 300)); return { id: g.id, greska: `${r.status}`, tocke: [] }; }
  const j = await r.json();
  const greske = (j.data || []).filter((d: any) => d.error);
  if (greske.length) console.error("ndvi stat interval", greske.length, JSON.stringify(greske[0].error).slice(0, 300));
  // sampleCount broji cijeli pravokutnik oko table, a noDataCount i piksele izvan nje.
  // Zato se čistoća snimke mjeri prema najboljoj snimci iste table, ne prema pravokutniku.
  const red = (j.data || []).map((d: any) => {
    const s = d.outputs?.ndvi?.bands?.B0?.stats;
    const valjano = s ? (s.sampleCount || 0) - (s.noDataCount || 0) : 0;
    return { d, s, valjano };
  });
  const najvise = Math.max(0, ...red.map((x: any) => x.valjano));
  const tocke = red.flatMap(({ d, s, valjano }: any) => {
    if (!s || !najvise || valjano < najvise * 0.6 || s.mean == null || !isFinite(s.mean)) return [];
    return [{ d: String(d.interval.from).slice(0, 10), v: Math.round(s.mean * 1000) / 1000, sd: Math.round((s.stDev || 0) * 1000) / 1000 }];
  });
  return { id: g.id, tocke };
}

function obuhvat(geoms: Geo[]) {
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90;
  const walk = (c: any) => { if (typeof c[0] === "number") { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); } else c.forEach(walk); };
  geoms.forEach((g) => walk(g.geom.coordinates));
  return [x0, y0, x1, y1];
}

export async function POST(req: Request) {
  if (!(await prijavljen(req))) return NextResponse.json({ error: "Prijavi se ponovo." }, { status: 401 });
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Neispravan zahtjev." }, { status: 400 }); }
  const err = provjeri(b.geoms);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const geoms: Geo[] = (b.geoms as Geo[]).map((g) => ({ id: g.id, geom: ocisti(g.geom) })).filter((g) => g.geom);
  if (!geoms.length) return NextResponse.json({ error: "Oblik table nije ispravan. Nacrtaj je ponovo ili odaberi s ARKOD-a." }, { status: 400 });
  const danas = new Date().toISOString().slice(0, 10);
  try {
    const t = await shToken();
    if (b.vrsta === "slika") {
      const [x0, y0, x1, y1] = obuhvat(geoms);
      if ((x1 - x0) * (y1 - y0) > 0.25) return NextResponse.json({ error: "Table su preraštrkane za jednu sliku." }, { status: 400 });
      const mx = (x1 - x0) * 111320 * Math.cos(((y0 + y1) / 2) * Math.PI / 180), my = (y1 - y0) * 110540;
      const sc = Math.min(1, 1600 / Math.max(mx / 5, my / 5, 1));
      const w = Math.max(16, Math.round((mx / 5) * sc)), h = Math.max(16, Math.round((my / 5) * sc));
      const from = new Date(Date.now() - (Number(b.dana) || 45) * 864e5).toISOString().slice(0, 10);
      const multi = { type: "MultiPolygon", coordinates: geoms.flatMap((g) => g.geom.type === "Polygon" ? [g.geom.coordinates] : g.geom.coordinates) };
      const body = {
        input: { bounds: { bbox: [x0, y0, x1, y1], geometry: multi, properties: { crs: CRS84 } }, data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange: { from: `${from}T00:00:00Z`, to: `${danas}T23:59:59Z` }, mosaickingOrder: "leastCC", maxCloudCoverage: 60 } }] },
        output: { width: w, height: h, responses: [{ identifier: "default", format: { type: "image/png" } }] },
        evalscript: EVAL_SLIKA,
      };
      const r = await fetch(`${SH}/process`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "content-type": "application/json", Accept: "image/png" }, body: JSON.stringify(body) });
      if (!r.ok) return NextResponse.json({ error: `Satelitska slika nije dostupna (${r.status}).`, detalj: (await r.text()).slice(0, 300) }, { status: 502 });
      return new NextResponse(await r.arrayBuffer(), { headers: { "content-type": "image/png", "x-bbox": [x0, y0, x1, y1].join(","), "cache-control": "private, max-age=3600" } });
    }
    const from = /^\d{4}-\d{2}-\d{2}$/.test(b.od) ? b.od : new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
    const to = /^\d{4}-\d{2}-\d{2}$/.test(b.do) ? b.do : danas;
    const rez = await uParalelno(geoms, 4, (g) => statistika(t, g, from, to));
    return NextResponse.json({ od: from, do: to, table: rez });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Greška kod satelitskih podataka." }, { status: 502 });
  }
}
