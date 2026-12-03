import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Stranica za plaćanje s imenom i bojama Podruma. Stripe račun dijele i drugi proizvodi (Spiso), pa se izgled
// zadaje po kupnji, a ne na računu. Traži STRIPE_SECRET_KEY u okolini; dok ga nema (ili ako Stripe odbije),
// vraća grešku i aplikacija koristi dosadašnji link za plaćanje. Otvaranje vinarije i dalje radi webhook (/api/stripe).
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vobddhxkfzytnpfqcwns.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_OrIIQAJaPzwragTVc_HOhw_zENTFSjD";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CIJENA = { mjesecno: "price_1UiZ2jQRP0vNEA56bwPyRbjl", godisnje: "price_1UiZ2kQRP0vNEA56jgU0x04u" } as const;
const STRANICA = "https://podrum.mangai.hr";
const JEZIK: Record<string, string> = { hr: "hr", sl: "sl", en: "en" };
const NAPOMENA: Record<string, [string, string]> = {
  hr: ["Pretplata se obnavlja svaki mjesec dok je ne otkažeš. Vinarija se otvara odmah nakon plaćanja.", "Pretplata se obnavlja svake godine dok je ne otkažeš. Vinarija se otvara odmah nakon plaćanja."],
  sl: ["Naročnina se obnavlja vsak mesec, dokler je ne prekličeš. Klet se odpre takoj po plačilu.", "Naročnina se obnavlja vsako leto, dokler je ne prekličeš. Klet se odpre takoj po plačilu."],
  en: ["The subscription renews every month until you cancel. Your winery opens right after payment.", "The subscription renews every year until you cancel. Your winery opens right after payment."],
  sr: ["Pretplata se obnavlja svakog meseca dok je ne otkažeš. Vinarija se otvara odmah nakon plaćanja.", "Pretplata se obnavlja svake godine dok je ne otkažeš. Vinarija se otvara odmah nakon plaćanja."],
  mk: ["Претплатата се обновува секој месец додека не ја откажеш. Винаријата се отвора веднаш по плаќањето.", "Претплатата се обновува секоја година додека не ја откажеш. Винаријата се отвора веднаш по плаќањето."],
  sq: ["Abonimi rinovohet çdo muaj derisa ta anulosh. Kantina hapet menjëherë pas pagesës.", "Abonimi rinovohet çdo vit derisa ta anulosh. Kantina hapet menjëherë pas pagesës."],
};

export async function POST(req: Request) {
  const kljuc = process.env.STRIPE_SECRET_KEY;
  if (!kljuc) return NextResponse.json({ error: "nije-postavljeno" }, { status: 501 });
  let t: any;
  try { t = await req.json(); } catch { return NextResponse.json({ error: "zahtjev" }, { status: 400 }); }
  const plan: "mjesecno" | "godisnje" | null = t?.plan === "mjesecno" || t?.plan === "godisnje" ? t.plan : null;
  const vinarija = String(t?.vinarija || ""), jezik = String(t?.jezik || "hr");
  const zeton = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!plan || !UUID.test(vinarija) || !zeton) return NextResponse.json({ error: "zahtjev" }, { status: 400 });

  // kupiti može samo prijavljeni član te vinarije
  const zagl = { apikey: SB_KEY, Authorization: `Bearer ${zeton}` };
  const tko = await fetch(`${SB_URL}/auth/v1/user`, { headers: zagl });
  if (!tko.ok) return NextResponse.json({ error: "prijava" }, { status: 401 });
  const korisnik = await tko.json();
  const clan = await fetch(`${SB_URL}/rest/v1/podrum_clanovi?select=vinarija_id&vinarija_id=eq.${vinarija}&user_id=eq.${korisnik.id}`, { headers: zagl });
  if (!clan.ok || !((await clan.json()) as unknown[]).length) return NextResponse.json({ error: "pristup" }, { status: 403 });

  const p = new URLSearchParams();
  const d = (k: string, v: string) => p.append(k, v);
  d("mode", "subscription");
  d("line_items[0][price]", CIJENA[plan]); d("line_items[0][quantity]", "1");
  d("success_url", `${STRANICA}/?placeno=1`); d("cancel_url", `${STRANICA}/`);
  d("client_reference_id", vinarija);
  if (korisnik.email) d("customer_email", korisnik.email);
  d("locale", JEZIK[jezik] || "auto");
  d("allow_promotion_codes", "true"); d("billing_address_collection", "required"); d("tax_id_collection[enabled]", "true");
  d("metadata[app]", "podrum"); d("metadata[plan]", plan);
  d("subscription_data[metadata][app]", "podrum"); d("subscription_data[metadata][plan]", plan);
  d("subscription_data[description]", plan === "godisnje" ? "Podrum, godišnja pretplata" : "Podrum, mjesečna pretplata");
  d("custom_text[submit][message]", (NAPOMENA[jezik] || NAPOMENA.en)[plan === "godisnje" ? 1 : 0]);
  d("branding_settings[display_name]", "Podrum by MangAI");
  d("branding_settings[icon][type]", "url"); d("branding_settings[icon][url]", `${STRANICA}/icon-512.png`);
  d("branding_settings[background_color]", "#f6f2ec"); d("branding_settings[button_color]", "#7d1631");
  d("branding_settings[border_style]", "rounded"); d("branding_settings[font_family]", "inter");

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${kljuc}`, "content-type": "application/x-www-form-urlencoded", "Stripe-Version": "2026-11-18.endive" },
    body: p.toString(),
  });
  const s = await r.json().catch(() => null);
  if (!r.ok || !s?.url) {
    console.error("stripe kupi", r.status, s?.error?.message);
    return NextResponse.json({ error: "stripe" }, { status: 502 });
  }
  return NextResponse.json({ url: s.url });
}
