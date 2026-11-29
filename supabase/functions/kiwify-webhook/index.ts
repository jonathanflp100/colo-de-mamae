// Webhook da Kiwify: libera ou retira o acesso anual pelo e-mail da compra.
// Configure na Kiwify: Apps > Webhooks > URL desta função, eventos de compra
// aprovada, reembolso e chargeback. Copie o "token" do webhook para o segredo
// KIWIFY_TOKEN. A Kiwify envia ?signature=HMAC-SHA1(corpo, token).
import { accessUntilFrom, grantAccess, hmacHex, json, safeEqual, type EntitlementStatus } from '../_shared/access.ts';

function statusFrom(payload: Record<string, any>): EntitlementStatus | null {
  const status = String(payload.order_status || '').toLowerCase();
  const event = String(payload.webhook_event_type || '').toLowerCase();
  if (status === 'paid' || event === 'order_approved') return 'active';
  if (status === 'refunded' || event === 'order_refunded') return 'refunded';
  if (status === 'chargedback' || event === 'chargeback') return 'chargeback';
  if (event === 'subscription_canceled') return 'canceled';
  return null; // aguardando pagamento, recusado etc.: nada a fazer
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = Deno.env.get('KIWIFY_TOKEN');
  if (!token) return json({ error: 'not_configured' }, 500);

  const raw = await req.text();
  const signature = new URL(req.url).searchParams.get('signature') || '';
  const expected = await hmacHex('SHA-1', token, raw);
  if (!safeEqual(signature, expected)) return json({ error: 'invalid_signature' }, 401);

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const status = statusFrom(payload);
  const email = payload?.Customer?.email || payload?.customer?.email;
  const orderId = payload?.order_id || payload?.order_ref;
  if (!status) return json({ ignored: true });
  if (!email || !orderId) return json({ error: 'missing_email_or_order' }, 400);

  await grantAccess({
    email,
    source: 'kiwify',
    externalId: String(orderId),
    status,
    accessUntil: status === 'active' ? accessUntilFrom(payload.approved_date || payload.created_at) : null,
    product: payload?.Product?.product_name ?? null,
    raw: payload,
  });

  return json({ ok: true });
});
