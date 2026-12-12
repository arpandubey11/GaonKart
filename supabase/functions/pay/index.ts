// Creates and checks Cashfree payment links. Keys come only from Supabase secrets.
const env = (k: string) => Deno.env.get(k) ?? "";
const CF = env("CASHFREE_ENV") === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization" };
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function db(fn: string, args: unknown) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error("Database error");
  return t ? JSON.parse(t) : null;
}
async function cf(path: string, body?: unknown) {
  const r = await fetch(CF + path, { method: body ? "POST" : "GET", headers: { "x-api-version": "2023-08-01", "x-client-id": env("CASHFREE_APP_ID"), "x-client-secret": env("CASHFREE_SECRET"), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message ?? "Payment gateway error");
  return d;
}
async function check(link: string) {
  const d = await cf("/links/" + encodeURIComponent(link));
  if (d.link_status === "PAID") await db("mark_paid", { p_link: link, p_amount: d.link_amount_paid });
  return d;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const b = await req.json().catch(() => ({}));
    // Cashfree webhook: we never trust its content, we ask Cashfree again.
    const hook = b?.data?.link_id ?? b?.data?.order?.order_tags?.link_id;
    if (hook) { await check(String(hook)); return out({ ok: true }); }

    let order;
    if (b.token) order = (await db("track", { p_tokens: [b.token] }))[0];
    else if (b.rider) {
      const r = await db("partner", { p_id: b.rider, p_pw: b.pw });
      if (r.role === "rider") order = r.orders.find((o: any) => o.no === b.no && o.rider === String(b.rider).toUpperCase() && o.status === "Out for delivery");
    }
    if (!order) return out({ message: "Order not found" }, 404);
    if (order.paid) return out({ paid: true });
    if (["Cancelled", "Rejected"].includes(order.status)) return out({ message: "This order is closed" }, 400);

    if (order.cf_link) {
      const d = await check(order.cf_link);
      if (d.link_status === "PAID") return out({ paid: true });
      if (d.link_status === "ACTIVE") return out({ paid: false, url: d.link_url, qr: d.link_qrcode });
    }
    const link = `gk_${order.no}_${crypto.randomUUID().slice(0, 8)}`;
    const back = typeof b.back === "string" && b.back.startsWith("https://") && b.back.length <= 250 ? b.back : undefined;
    const d = await cf("/links", {
      link_id: link, link_amount: order.total, link_currency: "INR", link_purpose: `GaonKart order ${order.no}`,
      customer_details: { customer_phone: order.phone, customer_name: order.cust_name },
      link_meta: { notify_url: `${env("SUPABASE_URL")}/functions/v1/pay`, ...(back ? { return_url: back } : {}) },
    });
    await db("set_link", { p_no: order.no, p_link: link });
    return out({ paid: false, url: d.link_url, qr: d.link_qrcode });
  } catch (e) {
    return out({ message: (e as Error).message }, 400);
  }
});
