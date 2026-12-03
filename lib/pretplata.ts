export const LINK_MJESECNO = "https://buy.stripe.com/00w8wR2Kq5HB9TJfjF3ZK04";
export const LINK_GODISNJE = "https://buy.stripe.com/cNidRb4Sy1rl8PFc7t3ZK05";
export const PORTAL = "https://billing.stripe.com/p/login/fZuaEZ1Gmb1V1nd9Zl3ZK00";

export type StanjePretplate = { je_demo?: boolean; pretplata?: string | null; pretplata_do?: string | null };

/** Isto pravilo kao podrum_placeno u bazi (3 dana milosti nakon isteka razdoblja). */
export function placeno(v: StanjePretplate | null | undefined) {
  if (!v) return false;
  if (v.je_demo || v.pretplata === "besplatno") return true;
  if (v.pretplata !== "aktivna") return false;
  return !v.pretplata_do || new Date(v.pretplata_do).getTime() > Date.now() - 3 * 864e5;
}

/** Jezici koje Stripeova stranica za plaćanje ima; za ostale Stripe sam bira prema pregledniku. */
const STRIPE_JEZIK: Record<string, string> = { hr: "hr", sl: "sl", en: "en" };
export function linkZaPlacanje(osnova: string, vinarija: string, email: string) {
  const u = new URL(osnova);
  u.searchParams.set("client_reference_id", vinarija);
  if (email) u.searchParams.set("prefilled_email", email);
  let j = "hr";
  try { j = localStorage.getItem("podrum-jezik") || "hr"; } catch { /* */ }
  u.searchParams.set("locale", STRIPE_JEZIK[j] || "auto");
  return u.toString();
}

export function portal(email: string) {
  return email ? `${PORTAL}?prefilled_email=${encodeURIComponent(email)}` : PORTAL;
}

/**
 * Adresa stranice za plaćanje. Prvo traži stranicu s izgledom Podruma (/api/kupi); ako ona nije dostupna,
 * vraća dosadašnji link za plaćanje, pa kupnja radi u oba slučaja.
 */
export async function adresaPlacanja(plan: "mjesecno" | "godisnje", vinarija: string, email: string, zeton: string | null | undefined): Promise<string> {
  const rezerva = linkZaPlacanje(plan === "godisnje" ? LINK_GODISNJE : LINK_MJESECNO, vinarija, email);
  if (!zeton) return rezerva;
  let jezik = "hr";
  try { jezik = localStorage.getItem("podrum-jezik") || "hr"; } catch { /* */ }
  try {
    const nadzor = new AbortController(); const t = setTimeout(() => nadzor.abort(), 8000);
    const r = await fetch("/api/kupi", { method: "POST", signal: nadzor.signal, headers: { "content-type": "application/json", Authorization: `Bearer ${zeton}` }, body: JSON.stringify({ plan, vinarija, jezik }) });
    clearTimeout(t);
    const j = r.ok ? await r.json() : null;
    return j?.url && /^https:\/\/checkout\.stripe\.com\//.test(j.url) ? j.url : rezerva;
  } catch { return rezerva; }
}
