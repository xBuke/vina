import { NextResponse } from "next/server";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vobddhxkfzytnpfqcwns.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_OrIIQAJaPzwragTVc_HOhw_zENTFSjD";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Provjera Stripe potpisa (t=…,v1=…) bez Stripe biblioteke. */
function potpisOk(tijelo: string, zaglavlje: string | null, tajna: string) {
  if (!zaglavlje) return false;
  const dijelovi = Object.fromEntries(zaglavlje.split(",").map((x) => x.split("=") as [string, string]).filter((x) => x.length === 2));
  const t = dijelovi.t;
  const potpisi = zaglavlje.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  if (!t || !potpisi.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const ocekivano = crypto.createHmac("sha256", tajna).update(`${t}.${tijelo}`).digest("hex");
  return potpisi.some((p) => p.length === ocekivano.length && crypto.timingSafeEqual(Buffer.from(p), Buffer.from(ocekivano)));
}

async function upisi(a: { vinarija?: string | null; customer?: string | null; subscription?: string | null; status?: string | null; do?: number | null; plan?: string | null }) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/podrum_stripe_dogadaj`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      p_tajna: process.env.PODRUM_STRIPE_TAJNA,
      p_vinarija: a.vinarija && UUID.test(a.vinarija) ? a.vinarija : null,
      p_customer: a.customer || null,
      p_subscription: a.subscription || null,
      p_status: a.status ?? null,
      p_do: a.do ? new Date(a.do * 1000).toISOString() : null,
      p_plan: a.plan || null,
    }),
  });
  if (!r.ok) throw new Error(`rpc ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const planIz = (x: any) => x?.metadata?.plan || (x?.items?.data?.[0]?.price?.recurring?.interval === "year" ? "godisnje" : x?.items?.data?.[0]?.price?.recurring?.interval === "month" ? "mjesecno" : null);

export async function POST(req: Request) {
  const tajna = process.env.STRIPE_WEBHOOK_SECRET;
  const tijelo = await req.text();
  if (!tajna || !potpisOk(tijelo, req.headers.get("stripe-signature"), tajna)) return NextResponse.json({ error: "potpis" }, { status: 400 });
  const e = JSON.parse(tijelo);
  const o = e.data?.object || {};
  // samo Podrum (isti Stripe račun ima i druge proizvode)
  const jePodrum = (x: any) => x?.metadata?.app === "podrum" || JSON.stringify(x?.lines || x?.items || {}).includes("podrum_pretplata");
  try {
    if (e.type === "checkout.session.completed") {
      if (o.mode !== "subscription" || !o.client_reference_id) return NextResponse.json({ ok: true, preskoceno: true });
      if (o.metadata?.app && o.metadata.app !== "podrum") return NextResponse.json({ ok: true, preskoceno: true });
      // privremeni kraj razdoblja; točan stiže s invoice.paid / customer.subscription.*
      const dana = o.metadata?.plan === "godisnje" ? 367 : 32;
      const r = await upisi({ vinarija: o.client_reference_id, customer: o.customer, subscription: o.subscription, status: o.payment_status === "paid" || o.status === "complete" ? "active" : null, plan: o.metadata?.plan, do: Math.floor(Date.now() / 1000) + dana * 86400 });
      return NextResponse.json({ ok: true, r });
    }
    if (e.type.startsWith("customer.subscription.")) {
      if (!jePodrum(o)) return NextResponse.json({ ok: true, preskoceno: true });
      const kraj = o.current_period_end || o.items?.data?.[0]?.current_period_end || null;
      // past_due/incomplete: Stripe još pokušava naplatu, pa stanje ostaje do isteka razdoblja (+3 dana)
      const status = e.type === "customer.subscription.deleted" ? "canceled" : ["past_due", "incomplete"].includes(o.status) ? null : o.status;
      const r = await upisi({ customer: o.customer, subscription: o.id, status, do: kraj, plan: planIz(o) });
      return NextResponse.json({ ok: true, r });
    }
    if (e.type === "invoice.paid") {
      if (!jePodrum(o)) return NextResponse.json({ ok: true, preskoceno: true });
      const sub = o.subscription || o.parent?.subscription_details?.subscription || o.lines?.data?.[0]?.subscription || null;
      const kraj = Math.max(0, ...(o.lines?.data || []).map((l: any) => l.period?.end || 0)) || null;
      const r = await upisi({ customer: o.customer, subscription: sub, status: "active", do: kraj });
      return NextResponse.json({ ok: true, r });
    }
    return NextResponse.json({ ok: true, preskoceno: true });
  } catch (err: any) {
    console.error("stripe webhook", e.type, err?.message);
    return NextResponse.json({ error: "upis" }, { status: 500 });
  }
}
