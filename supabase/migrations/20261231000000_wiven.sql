-- Colo de Mãe · aceita compras vindas da Wiven
-- Rode este arquivo uma vez no SQL Editor do Supabase (depois do schema principal).
alter table public.entitlements drop constraint if exists entitlements_source_check;
alter table public.entitlements
  add constraint entitlements_source_check
  check (source in ('kiwify', 'hotmart', 'lemonsqueezy', 'wiven', 'manual'));
