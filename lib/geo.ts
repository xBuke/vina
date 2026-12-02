/** Mali GeoJSON pomoćnici (WGS84, lon/lat). */
type Pos = [number, number];

function rings(g: any): Pos[][] {
  if (!g) return [];
  if (g.type === "Feature") return rings(g.geometry);
  if (g.type === "FeatureCollection") return g.features.flatMap((f: any) => rings(f));
  if (g.type === "Polygon") return g.coordinates as Pos[][];
  if (g.type === "MultiPolygon") return (g.coordinates as Pos[][][]).flat();
  return [];
}

/** Površina u hektarima (sferna aproksimacija, dovoljno točno za parcele). */
export function povrsinaHa(g: any): number {
  const R = 6378137;
  const rad = (d: number) => (d * Math.PI) / 180;
  let total = 0;
  const polys = !g ? [] : g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : g.type === "Feature" ? [g.geometry?.coordinates] : [];
  for (const poly of polys) {
    (poly as Pos[][]).forEach((ring, i) => {
      let a = 0;
      for (let k = 0; k < ring.length - 1; k++) {
        const [x1, y1] = ring[k], [x2, y2] = ring[k + 1];
        a += rad(x2 - x1) * (2 + Math.sin(rad(y1)) + Math.sin(rad(y2)));
      }
      a = Math.abs((a * R * R) / 2);
      total += i === 0 ? a : -a;
    });
  }
  return total / 10000;
}

export function sredina(g: any): Pos | null {
  const r = rings(g)[0];
  if (!r || !r.length) return null;
  let x = 0, y = 0;
  r.forEach(([a, b]) => { x += a; y += b; });
  return [x / r.length, y / r.length];
}

export function sredinaSvih(geoms: any[]): Pos | null {
  const c = geoms.map(sredina).filter(Boolean) as Pos[];
  if (!c.length) return null;
  return [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length];
}

/** Pretvori bilo koji GeoJSON u jednu geometriju (Polygon/MultiPolygon). */
export function uGeometriju(gj: any): any | null {
  const polys = rings(gj).length ? null : null;
  void polys;
  if (!gj) return null;
  if (gj.type === "Polygon" || gj.type === "MultiPolygon") return gj;
  if (gj.type === "Feature") return uGeometriju(gj.geometry);
  if (gj.type === "FeatureCollection") {
    const gs = gj.features.map((f: any) => uGeometriju(f)).filter(Boolean);
    if (gs.length === 1) return gs[0];
    if (!gs.length) return null;
    return { type: "MultiPolygon", coordinates: gs.flatMap((g: any) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates)) };
  }
  return null;
}

/** Svi poligoni iz GeoJSON-a kao zasebne geometrije (za uvoz više parcela). */
export function poligoni(gj: any): { geom: any; props: Record<string, any> }[] {
  if (!gj) return [];
  if (gj.type === "FeatureCollection") return gj.features.flatMap((f: any) => poligoni(f));
  if (gj.type === "Feature") { const g = uGeometriju(gj.geometry); return g ? [{ geom: g, props: gj.properties || {} }] : []; }
  const g = uGeometriju(gj);
  return g ? [{ geom: g, props: {} }] : [];
}

/** Vrlo jednostavan KML → GeoJSON (Placemark s Polygonom). */
export function kmlUGeoJSON(text: string) {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const features: any[] = [];
  doc.querySelectorAll("Placemark").forEach((pm) => {
    const name = pm.querySelector("name")?.textContent?.trim() || "";
    const polys: Pos[][][] = [];
    pm.querySelectorAll("Polygon").forEach((pg) => {
      const rs: Pos[][] = [];
      pg.querySelectorAll("outerBoundaryIs coordinates, innerBoundaryIs coordinates").forEach((c) => {
        const ring = (c.textContent || "").trim().split(/\s+/).map((t) => t.split(",").map(Number)).filter((a) => a.length >= 2 && !isNaN(a[0])).map((a) => [a[0], a[1]] as Pos);
        if (ring.length >= 4) rs.push(ring);
      });
      if (rs.length) polys.push(rs);
    });
    if (!polys.length) return;
    features.push({ type: "Feature", properties: { name }, geometry: polys.length === 1 ? { type: "Polygon", coordinates: polys[0] } : { type: "MultiPolygon", coordinates: polys } });
  });
  return { type: "FeatureCollection", features };
}
