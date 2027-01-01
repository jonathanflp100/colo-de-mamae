// Webhook da Wiven: libera ou retira o acesso anual pelo e-mail da compra.
//
// Como configurar:
// 1. Crie um segredo longo (ex.: uma senha de 32 letras) e salve no Supabase:
//      npx supabase secrets set WIVEN_TOKEN=seu-segredo
// 2. Na Wiven, em Integrações > Webhook, cadastre a URL:
//      https://SEU-PROJETO.supabase.co/functions/v1/wiven-webhook?token=seu-segredo
//    com os eventos de venda aprovada, reembolso, chargeback e cancelamento.
//
// A Wiven não publica a documentação do webhook, então esta função lê os
// formatos mais comuns das plataformas brasileiras (evento/status, dados do
// cliente, id da venda). Tudo que chega fica salvo em entitlements.raw e
// os eventos não reconhecidos aparecem em Edge Functions > Logs, para ajustar.
import { accessUntilFrom, grantAccess, json, safeEqual, type EntitlementStatus } from '../_shared/access.ts';

type Obj = Record<string, any>;

/** Procura o primeiro valor cujo nome de campo combina, em qualquer nível do JSON. */
function findDeep(obj: unknown, test: (key: string, value: unknown) => boolean, depth = 0): unknown {
  if (!obj || typeof obj !== 'object' || depth > 5) return undefined;
  for (const [key, value] of Object.entries(obj as Obj)) {
    if (test(key.toLowerCase(), value)) return value;
  }
  for (const value of Object.values(obj as Obj)) {
    const found = findDeep(value, test, depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailFrom(p: Obj): string | null {
  const preferred = [p.customer, p.buyer, p.client, p.comprador, p.cliente, p.data?.customer, p.data?.buyer, p.data?.client, p.data];
  for (const source of preferred) {
    const v = findDeep(source, (k, val) => k.includes('email') && typeof val === 'string' && EMAIL_RE.test(val));
    if (typeof v === 'string') return v.trim().toLowerCase();
  }
  const any = findDeep(p, (k, val) => k.includes('email') && typeof val === 'string' && EMAIL_RE.test(val));
  return typeof any === 'string' ? any.trim().toLowerCase() : null;
}

function textOf(p: Obj): string {
  const fields = [
    p.event, p.event_type, p.type, p.evento, p.status, p.payment_status, p.order_status, p.sale_status,
    p.data?.event, p.data?.status, p.data?.payment_status, p.data?.order_status,
    p.order?.status, p.sale?.status, p.transaction?.status, p.payment?.status,
  ];
  return fields.filter((v) => typeof v === 'string').join(' ').toLowerCase();
}

function statusFrom(p: Obj): EntitlementStatus | null {
  const t = textOf(p);
  if (!t) return null;
  if (/chargeback|contesta/.test(t)) return 'chargeback';
  if (/refund|reembols|estorn/.test(t)) return 'refunded';
  if (/unpaid|not_paid|nao_pago|não pago|refus|recus|declin|fail|falh|expir|pending|pendent|aguard|waiting|generated|gerad/.test(t)) return null;
  if (/cancel/.test(t)) return 'canceled';
  if (/\b(approved|aprovad[ao]|paid|pago|completed?|confirmed?|succeeded|success|sucesso|conclu[ií]d[ao])\b/.test(t)) return 'active';
  return null; // aguardando pagamento, pix gerado, recusado etc.: nada a fazer
}

function orderIdFrom(p: Obj): string | null {
  const keys = ['transaction_id', 'order_id', 'sale_id', 'purchase_id', 'payment_id', 'order_code', 'code', 'id'];
  const sources = [p, p.data, p.order, p.sale, p.transaction, p.payment, p.purchase];
  for (const k of keys) {
    for (const s of sources) {
      const v = s && typeof s === 'object' ? (s as Obj)[k] : undefined;
      if (typeof v === 'string' || typeof v === 'number') return String(v);
    }
  }
  return null;
}

function dateFrom(p: Obj): string | null {
  for (const name of ['paid_at', 'approved_at', 'approved_date', 'data_aprovacao', 'confirmed_at', 'created_at']) {
    const v = findDeep(p, (k, val) => k === name && typeof val === 'string');
    if (typeof v === 'string') return v;
  }
  return null;
}

function productFrom(p: Obj): string | null {
  const v = p.product?.name ?? p.data?.product?.name ?? p.produto?.nome ?? p.offer?.name ?? null;
  return typeof v === 'string' ? v : null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = Deno.env.get('WIVEN_TOKEN');
  if (!token) return json({ error: 'not_configured' }, 500);

  const url = new URL(req.url);
  const sent =
    url.searchParams.get('token') ||
    req.headers.get('x-webhook-token') ||
    req.headers.get('x-wiven-token') ||
    (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sent || !safeEqual(sent, token)) return json({ error: 'unauthorized' }, 401);

  let payload: Obj;
  try {
    payload = JSON.parse(await req.text());
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const status = statusFrom(payload);
  const email = emailFrom(payload);
  const orderId = orderIdFrom(payload);

  if (!status) {
    console.log('wiven: evento ignorado', JSON.stringify({ text: textOf(payload), keys: Object.keys(payload) }));
    return json({ ignored: true });
  }
  if (!email || !orderId) {
    console.log('wiven: faltou e-mail ou id', JSON.stringify(payload).slice(0, 2000));
    return json({ error: 'missing_email_or_order' }, 400);
  }

  await grantAccess({
    email,
    source: 'wiven',
    externalId: orderId,
    status,
    accessUntil: status === 'active' ? accessUntilFrom(dateFrom(payload)) : null,
    product: productFrom(payload),
    raw: payload,
  });

  return json({ ok: true, status });
});
