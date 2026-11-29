// Webhook da Hotmart (versão 2.0.0): libera ou retira o acesso anual.
// Configure na Hotmart: Ferramentas > Webhook > URL desta função, eventos
// Compra aprovada, Compra completa, Reembolso, Chargeback e Cancelamento.
// Copie o "Hottok" da sua conta para o segredo HOTMART_HOTTOK.
import { accessUntilFrom, grantAccess, json, safeEqual, type EntitlementStatus } from '../_shared/access.ts';

function statusFrom(event: string): EntitlementStatus | null {
  switch (event) {
    case 'PURCHASE_APPROVED':
    case 'PURCHASE_COMPLETE':
      return 'active';
    case 'PURCHASE_REFUNDED':
      return 'refunded';
    case 'PURCHASE_CHARGEBACK':
      return 'chargeback';
    case 'PURCHASE_CANCELED':
    case 'SUBSCRIPTION_CANCELLATION':
      return 'canceled';
    default:
      return null;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const hottok = Deno.env.get('HOTMART_HOTTOK');
  if (!hottok) return json({ error: 'not_configured' }, 500);
  const received = req.headers.get('x-hotmart-hottok') || '';
  if (!safeEqual(received, hottok)) return json({ error: 'invalid_token' }, 401);

  let payload: Record<string, any>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const status = statusFrom(String(payload.event || ''));
  const email = payload?.data?.buyer?.email;
  const transaction = payload?.data?.purchase?.transaction;
  if (!status) return json({ ignored: true });
  if (!email || !transaction) return json({ error: 'missing_email_or_transaction' }, 400);

  await grantAccess({
    email,
    source: 'hotmart',
    externalId: String(transaction),
    status,
    accessUntil: status === 'active' ? accessUntilFrom(payload?.data?.purchase?.approved_date) : null,
    product: payload?.data?.product?.name ?? null,
    raw: payload,
  });

  return json({ ok: true });
});
