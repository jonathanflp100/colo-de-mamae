// Webhook da Lemon Squeezy (EUA e Europa): libera ou retira o acesso anual.
// Configure em Settings > Webhooks: URL desta função, eventos order_created e
// order_refunded, e um "Signing secret" copiado para LEMONSQUEEZY_SECRET.
// A Lemon Squeezy envia o cabeçalho X-Signature = HMAC-SHA256(corpo, segredo).
import { accessUntilFrom, grantAccess, hmacHex, json, safeEqual, type EntitlementStatus } from '../_shared/access.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const secret = Deno.env.get('LEMONSQUEEZY_SECRET');
  if (!secret) return json({ error: 'not_configured' }, 500);

  const raw = await req.text();
  const signature = req.headers.get('x-signature') || '';
  const expected = await hmacHex('SHA-256', secret, raw);
  if (!safeEqual(signature, expected)) return json({ error: 'invalid_signature' }, 401);

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const event = String(payload?.meta?.event_name || '');
  const attrs = payload?.data?.attributes || {};
  const orderStatus = String(attrs.status || '');

  let status: EntitlementStatus | null = null;
  if (event === 'order_created' && orderStatus === 'paid') status = 'active';
  if (event === 'order_refunded' || orderStatus === 'refunded') status = 'refunded';
  if (!status) return json({ ignored: true });

  const email = attrs.user_email;
  const orderId = payload?.data?.id;
  if (!email || !orderId) return json({ error: 'missing_email_or_order' }, 400);

  await grantAccess({
    email,
    source: 'lemonsqueezy',
    externalId: String(orderId),
    status,
    accessUntil: status === 'active' ? accessUntilFrom(attrs.created_at) : null,
    product: attrs.first_order_item?.product_name ?? null,
    raw: payload,
  });

  return json({ ok: true });
});
