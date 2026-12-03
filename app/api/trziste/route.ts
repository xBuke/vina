import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
/** Država iz koje dolazi zahtjev, kako je vidi poslužitelj. Služi samo kao prijedlog tržišta na naslovnici. */
export function GET(req: Request) {
  const c = req.headers.get("x-vercel-ip-country") || "";
  return NextResponse.json({ c: /^[A-Z]{2}$/.test(c) ? c : "" }, { headers: { "cache-control": "no-store" } });
}
