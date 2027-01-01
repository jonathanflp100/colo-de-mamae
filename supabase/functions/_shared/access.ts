// Funções compartilhadas pelos webhooks de pagamento (Deno / Supabase Edge Functions).
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

export type EntitlementStatus = 'active' | 'refunded' | 'canceled' | 'chargeback';

const ACCESS_DAYS = Number(Deno.env.get('ACCESS_DAYS') || '365');

/** Cliente com a chave service_role (só existe no servidor, nunca no app). */
function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausente');
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Data de fim do acesso: data da compra + ACCESS_DAYS (padrão 365 dias). */
export function accessUntilFrom(purchaseDate?: string | number | null): string {
  const base = purchaseDate ? new Date(purchaseDate) : new Date();
  const start = Number.isNaN(base.getTime()) ? new Date() : base;
  return new Date(start.getTime() + ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

/** Grava a compra e atualiza o acesso da mãe com esse e-mail (se já tiver conta). */
export async function grantAccess(params: {
  email: string;
  source: 'kiwify' | 'hotmart' | 'lemonsqueezy' | 'wiven';
  externalId: string;
  status: EntitlementStatus;
  accessUntil: string | null;
  product?: string | null;
  raw?: unknown;
}) {
  const client = adminClient();
  let accessUntil = params.accessUntil;

  // Renovação antecipada: se ela ainda tem dias de acesso, o novo ano começa
  // quando o atual termina (ninguém perde dias por renovar antes).
  // Reenvio do mesmo webhook não soma de novo: só vale para compra nova.
  if (params.status === 'active' && accessUntil) {
    const email = params.email.trim().toLowerCase();
    const { data: same } = await client
      .from('entitlements')
      .select('access_until')
      .eq('source', params.source)
      .eq('external_id', params.externalId)
      .maybeSingle();
    if (same?.access_until) {
      accessUntil = same.access_until;
    } else {
      const { data: current } = await client
        .from('entitlements')
        .select('access_until')
        .eq('email', email)
        .eq('status', 'active')
        .order('access_until', { ascending: false })
        .limit(1)
        .maybeSingle();
      const currentUntil = current?.access_until ? new Date(current.access_until).getTime() : 0;
      const purchaseStart = new Date(accessUntil).getTime() - ACCESS_DAYS * 86400000;
      if (currentUntil > purchaseStart) {
        accessUntil = new Date(currentUntil + ACCESS_DAYS * 86400000).toISOString();
      }
    }
  }

  const { error } = await client.rpc('grant_access', {
    p_email: params.email,
    p_source: params.source,
    p_external_id: params.externalId,
    p_status: params.status,
    p_access_until: accessUntil,
    p_product: params.product ?? null,
    p_raw: params.raw ?? null,
  });
  if (error) throw error;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Comparação em tempo constante (evita ataques de tempo na verificação). */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** HMAC em hexadecimal (SHA-1 para Kiwify, SHA-256 para Lemon Squeezy). */
export async function hmacHex(algorithm: 'SHA-1' | 'SHA-256', secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
