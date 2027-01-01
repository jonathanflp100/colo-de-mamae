-- =====================================================================
-- Colo de Mãe · Esquema do banco (Supabase / Postgres)
-- Rode este arquivo inteiro no SQL Editor do Supabase (ou via CLI:
-- `supabase db push`). Ele cria tabelas, regras de segurança (RLS),
-- gatilhos e funções que o app usa.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

create table if not exists public.turmas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^\d{4}-\d{2}$'),
  label text not null,
  month date not null,
  merged_into uuid references public.turmas(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nickname text not null check (char_length(nickname) between 3 and 20),
  role text not null default 'mae' check (role in ('mae', 'ajudante')),
  phase text not null default 'gestante' check (phase in ('gestante', 'mae')),
  due_date date,
  last_period_date date,
  baby_birth_date date,
  baby_name text check (baby_name is null or char_length(baby_name) <= 60),
  turma_id uuid references public.turmas(id) on delete set null,
  family_id uuid references public.families(id) on delete set null,
  locale text not null default 'pt' check (locale in ('pt', 'es', 'en')),
  access_until timestamptz,
  is_admin boolean not null default false,
  banned_community boolean not null default false,
  warnings_count integer not null default 0,
  accepted_terms_at timestamptz,
  health_consent_at timestamptz,
  is_adult_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_nickname_unique on public.profiles (lower(nickname));
create index if not exists profiles_turma_idx on public.profiles (turma_id);
create index if not exists profiles_email_idx on public.profiles (lower(email));

-- Compras vindas da Kiwify, Hotmart e Lemon Squeezy (só o servidor mexe aqui)
create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null check (source in ('kiwify', 'hotmart', 'lemonsqueezy', 'wiven', 'manual')),
  external_id text not null,
  product text,
  status text not null check (status in ('active', 'refunded', 'canceled', 'chargeback')),
  access_until timestamptz,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);
create index if not exists entitlements_email_idx on public.entitlements (lower(email));

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  turma_id uuid not null references public.turmas(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  author_nickname text not null,
  body text not null check (char_length(body) between 1 and 1000),
  topic text not null default 'duvida' check (topic in ('duvida', 'desabafo', 'conquista', 'dica')),
  comment_count integer not null default 0,
  is_question_of_day boolean not null default false,
  question_date date,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_turma_created_idx on public.posts (turma_id, created_at desc);
create unique index if not exists posts_qod_unique on public.posts (turma_id, question_date) where is_question_of_day;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  author_nickname text not null,
  body text not null check (char_length(body) between 1 and 600),
  helpful_count integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id);

create table if not exists public.helpful_votes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.night_messages (
  id uuid primary key default gen_random_uuid(),
  room text not null check (room in ('pt', 'es', 'en')),
  author_id uuid references public.profiles(id) on delete cascade,
  author_nickname text not null,
  body text not null check (char_length(body) between 1 and 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists night_messages_room_idx on public.night_messages (room, created_at desc);

create table if not exists public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (user_a <> user_b)
);
create unique index if not exists dm_threads_pair_unique
  on public.dm_threads (least(user_a, user_b), greatest(user_a, user_b));

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  read_at timestamptz,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists dm_messages_thread_idx on public.dm_messages (thread_id, created_at);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('post', 'comment', 'night_message', 'dm_message', 'user')),
  target_id uuid not null,
  reason text not null check (char_length(reason) <= 500),
  status text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  action text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read boolean not null default false,
  link_post_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.risk_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_nickname text,
  text text not null,
  matched_word text not null,
  status text not null default 'pendente' check (status in ('pendente', 'acompanhado')),
  created_at timestamptz not null default now()
);

create table if not exists public.scheduled_questions (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  question text not null check (char_length(question) between 3 and 500),
  turma_id uuid references public.turmas(id) on delete cascade, -- null = todas as turmas
  created_at timestamptz not null default now()
);

-- Registros do bebê (compartilhados pela família)
create table if not exists public.feedings (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  side text not null check (side in ('esquerdo', 'direito', 'mamadeira')),
  started_at timestamptz not null,
  ended_at timestamptz,
  amount_ml integer check (amount_ml is null or amount_ml between 0 and 1000),
  created_by uuid references public.profiles(id) on delete set null
);
create index if not exists feedings_family_idx on public.feedings (family_id, started_at desc);

create table if not exists public.diapers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null check (kind in ('xixi', 'coco', 'ambos')),
  color text check (color is null or color in ('amarelo', 'verde', 'marrom', 'preto', 'branco_cinza', 'com_sangue')),
  at timestamptz not null,
  created_by uuid references public.profiles(id) on delete set null
);
create index if not exists diapers_family_idx on public.diapers (family_id, at desc);

create table if not exists public.sleeps (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null
);
create index if not exists sleeps_family_idx on public.sleeps (family_id, started_at desc);

-- Dados pessoais da mãe
create table if not exists public.contractions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  kind text not null default 'consulta' check (kind in ('consulta', 'exame', 'vacina', 'ultrassom', 'outro')),
  date_time timestamptz not null,
  notes text,
  done boolean not null default false
);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  list text not null check (list in ('mala', 'enxoval')),
  item_key text not null,
  label text,
  category text,
  done boolean not null default false,
  unique (user_id, list, item_key)
);

create table if not exists public.birth_plans (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('gestacao', 'bebe')),
  title text not null,
  date date not null,
  note text
);

create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES AUXILIARES (usadas pelas regras de segurança)
-- ---------------------------------------------------------------------

-- Verdadeiro para o servidor (webhooks com a chave service_role), para quem
-- roda SQL no painel e para gravações internas marcadas com app.system.
-- Usa session_user (e não current_user), porque dentro de funções
-- "security definer" o current_user vira o dono da função.
create or replace function public.is_service() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or session_user in ('postgres', 'supabase_admin')
      or coalesce(current_setting('app.system', true), '') = 'on';
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.my_turma() returns uuid
language sql stable security definer set search_path = public as $$
  select turma_id from public.profiles where id = auth.uid();
$$;

create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.profiles where id = auth.uid();
$$;

-- Acesso pago válido. A ajudante (parceiro) herda o acesso da família.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (
        p.is_admin
        or p.access_until > now()
        or (p.role = 'ajudante' and exists (
              select 1 from public.profiles m
              where m.family_id = p.family_id and m.role = 'mae' and m.access_until > now()))
      )
  );
$$;

-- Pode participar da comunidade: tem acesso, é mãe e não foi banida.
create or replace function public.can_post() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_access() and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'mae' and not p.banned_community
  );
$$;

-- Lê a comunidade: acesso válido e conta de mãe (parceiro/ajudante não entra)
create or replace function public.community_member() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_access() and exists (
    select 1 from public.profiles p where p.id = auth.uid() and (p.role = 'mae' or p.is_admin)
  );
$$;

create or replace function public.i_blocked(p_other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where blocker_id = auth.uid() and blocked_id = p_other);
$$;

-- Maior data de acesso entre as compras ativas de um e-mail
create or replace function public.entitlement_until(p_email text) returns timestamptz
language sql stable security definer set search_path = public as $$
  select max(access_until) from public.entitlements
  where lower(email) = lower(p_email) and status = 'active';
$$;

-- ---------------------------------------------------------------------
-- 3. FILTRO DE CONTEÚDO NO SERVIDOR (segunda camada, igual ao app)
-- ---------------------------------------------------------------------

create or replace function public.content_block_reason(p_text text) returns text
language plpgsql immutable as $$
declare
  t text := lower(coalesce(p_text, ''));
  digits text := regexp_replace(coalesce(p_text, ''), '\D', '', 'g');
begin
  if t ~ '(https?://|www\.|\.(com|br|net|org|io|me)\M|bit\.ly|wa\.me|t\.co/)' then
    return 'links';
  end if;
  if t ~ '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then
    return 'email';
  end if;
  if t ~ '@[a-z0-9_.-]{3,}' then
    return 'rede_social';
  end if;
  if t ~ '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' or t ~ '\mpix\M\s*[:=-]?\s*[a-z0-9._%+-]*\d' then
    return 'pix';
  end if;
  if t ~ '\m(whatsapp|whats|zap|telegram|insta|instagram)\M\s*[:=-]?\s*(\+?\d|@)' then
    return 'contato';
  end if;
  if char_length(digits) between 8 and 15 and t ~ '\d[\d\s().-]{6,}\d' then
    return 'telefone';
  end if;
  return null;
end;
$$;

create or replace function public.trg_check_content() returns trigger
language plpgsql as $$
declare
  reason text;
begin
  if public.is_service() then
    return new;
  end if;
  reason := public.content_block_reason(new.body);
  if reason is not null then
    raise exception 'CONTEUDO_BLOQUEADO:%', reason
      using hint = 'Para proteger a comunidade, não é permitido compartilhar links, telefones, e-mails, Pix ou redes sociais.';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. GATILHOS
-- ---------------------------------------------------------------------

-- 4.1 Perfil: protege campos sensíveis e cria a família
create or replace function public.trg_profiles_protect() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  auth_email text;
  fam uuid;
begin
  if public.is_service() then
    return new;
  end if;

  select email into auth_email from auth.users where id = auth.uid();

  if tg_op = 'INSERT' then
    if new.id is distinct from auth.uid() then
      raise exception 'Perfil inválido';
    end if;
    new.email := auth_email;
    new.is_admin := false;
    new.banned_community := false;
    new.warnings_count := 0;
    new.role := 'mae';
    new.created_at := now();
    new.access_until := public.entitlement_until(auth_email);
    insert into public.families default values returning id into fam;
    new.family_id := fam;
    return new;
  end if;

  -- UPDATE
  new.id := old.id;
  new.email := old.email;
  new.is_admin := old.is_admin;
  new.role := old.role;
  new.family_id := old.family_id;
  new.created_at := old.created_at;
  if not public.is_admin() then
    new.access_until := old.access_until;
    new.banned_community := old.banned_community;
    new.warnings_count := old.warnings_count;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before insert or update on public.profiles
  for each row execute function public.trg_profiles_protect();

-- Ao apagar a última pessoa da família, apaga a família (e os registros do bebê)
create or replace function public.trg_profiles_cleanup_family() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.family_id is not null
     and not exists (select 1 from public.profiles where family_id = old.family_id) then
    delete from public.families where id = old.family_id;
  end if;
  return old;
end;
$$;

drop trigger if exists profiles_cleanup_family on public.profiles;
create trigger profiles_cleanup_family after delete on public.profiles
  for each row execute function public.trg_profiles_cleanup_family();

-- 4.2 Autor: apelido vem sempre do perfil (ninguém se passa por outra)
create or replace function public.trg_set_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_service() and new.author_id is null then
    return new;
  end if;
  new.author_id := auth.uid();
  select nickname into new.author_nickname from public.profiles where id = auth.uid();
  new.hidden := false;
  if tg_table_name = 'posts' then
    new.is_question_of_day := false;
    new.question_date := null;
    new.comment_count := 0;
    -- Limite: 1 post a cada 2 minutos
    if exists (select 1 from public.posts where author_id = auth.uid() and created_at > now() - interval '2 minutes') then
      raise exception 'LIMITE_POSTS' using hint = 'Aguarde 2 minutos para publicar de novo.';
    end if;
  elsif tg_table_name = 'comments' then
    new.helpful_count := 0;
  end if;
  return new;
end;
$$;

-- 4.3 Contadores de respostas e de "útil"
create or replace function public.trg_comment_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

create or replace function public.trg_helpful_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set helpful_count = helpful_count + 1 where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments set helpful_count = greatest(helpful_count - 1, 0) where id = old.comment_id;
  end if;
  return null;
end;
$$;

-- 4.4 Notificações automáticas
create or replace function public.trg_notify_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  post_author uuid;
begin
  select author_id into post_author from public.posts where id = new.post_id;
  if post_author is not null and post_author <> coalesce(new.author_id, '00000000-0000-0000-0000-000000000000'::uuid) then
    insert into public.notifications (user_id, title, body, link_post_id)
    values (post_author, 'Nova resposta', new.author_nickname || ' respondeu sua pergunta.', new.post_id);
  end if;
  return null;
end;
$$;

-- 4.5 Mensagens privadas: regras, limites e notificação
create or replace function public.trg_dm_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  th public.dm_threads;
  other uuid;
  my_created timestamptz;
begin
  if public.is_service() then
    return new;
  end if;
  select * into th from public.dm_threads where id = new.thread_id;
  if th.id is null or auth.uid() not in (th.user_a, th.user_b) then
    raise exception 'Conversa inválida';
  end if;
  other := case when th.user_a = auth.uid() then th.user_b else th.user_a end;
  if exists (select 1 from public.blocks
             where (blocker_id = auth.uid() and blocked_id = other)
                or (blocker_id = other and blocked_id = auth.uid())) then
    raise exception 'BLOQUEADO' using hint = 'Não é possível enviar mensagens para esta mãe.';
  end if;
  if not public.can_post() then
    raise exception 'SEM_PERMISSAO';
  end if;
  select created_at into my_created from public.profiles where id = auth.uid();
  if my_created > now() - interval '7 days'
     and (select count(*) from public.dm_messages
          where sender_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'LIMITE_MENSAGENS' using hint = 'Contas novas podem enviar até 20 mensagens por dia.';
  end if;
  new.sender_id := auth.uid();
  new.read_at := null;
  new.hidden := false;
  return new;
end;
$$;

create or replace function public.trg_dm_after() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  th public.dm_threads;
  other uuid;
  nick text;
begin
  select * into th from public.dm_threads where id = new.thread_id;
  update public.dm_threads set last_message_at = new.created_at where id = th.id;
  other := case when th.user_a = new.sender_id then th.user_b else th.user_a end;
  select nickname into nick from public.profiles where id = new.sender_id;
  insert into public.notifications (user_id, title, body)
  values (other, 'Nova mensagem', coalesce(nick, 'Uma mãe') || ' te enviou uma mensagem.');
  return null;
end;
$$;

-- Só o campo read_at pode ser alterado, e só por quem recebeu
create or replace function public.trg_dm_update() returns trigger
language plpgsql as $$
begin
  if public.is_service() or public.is_admin() then
    return new;
  end if;
  if old.sender_id = auth.uid() then
    raise exception 'Não permitido';
  end if;
  new.body := old.body;
  new.sender_id := old.sender_id;
  new.thread_id := old.thread_id;
  new.created_at := old.created_at;
  new.hidden := old.hidden;
  return new;
end;
$$;

-- 4.6 Registros do bebê: sempre na família de quem registra
create or replace function public.trg_family_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_service() then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    -- nunca muda de família; created_by pode virar nulo quando uma conta é apagada
    new.family_id := old.family_id;
    if new.created_by is not null then
      new.created_by := old.created_by;
    end if;
    return new;
  end if;
  new.family_id := public.my_family();
  new.created_by := auth.uid();
  return new;
end;
$$;

-- 4.7 Dados pessoais: sempre do próprio usuário
create or replace function public.trg_own_row() returns trigger
language plpgsql as $$
begin
  if public.is_service() then
    return new;
  end if;
  new.user_id := auth.uid();
  return new;
end;
$$;

-- Ligando os gatilhos
do $$
declare
  t text;
begin
  foreach t in array array['posts', 'comments', 'night_messages'] loop
    execute format('drop trigger if exists %1$s_author on public.%1$s', t);
    execute format('create trigger %1$s_author before insert on public.%1$s for each row execute function public.trg_set_author()', t);
  end loop;

  foreach t in array array['posts', 'comments', 'night_messages', 'dm_messages'] loop
    execute format('drop trigger if exists %1$s_content on public.%1$s', t);
    execute format('create trigger %1$s_content before insert or update of body on public.%1$s for each row execute function public.trg_check_content()', t);
  end loop;

  foreach t in array array['feedings', 'diapers', 'sleeps'] loop
    execute format('drop trigger if exists %1$s_family on public.%1$s', t);
    execute format('create trigger %1$s_family before insert or update on public.%1$s for each row execute function public.trg_family_row()', t);
  end loop;

  foreach t in array array['contractions', 'appointments', 'checklist_items', 'birth_plans', 'milestones', 'letters', 'risk_alerts'] loop
    execute format('drop trigger if exists %1$s_owner on public.%1$s', t);
    execute format('create trigger %1$s_owner before insert or update on public.%1$s for each row execute function public.trg_own_row()', t);
  end loop;
end $$;

drop trigger if exists comments_count on public.comments;
create trigger comments_count after insert or delete on public.comments
  for each row execute function public.trg_comment_count();

drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments
  for each row execute function public.trg_notify_comment();

drop trigger if exists helpful_count on public.helpful_votes;
create trigger helpful_count after insert or delete on public.helpful_votes
  for each row execute function public.trg_helpful_count();

drop trigger if exists dm_before on public.dm_messages;
create trigger dm_before before insert on public.dm_messages
  for each row execute function public.trg_dm_before();

drop trigger if exists dm_after on public.dm_messages;
create trigger dm_after after insert on public.dm_messages
  for each row execute function public.trg_dm_after();

drop trigger if exists dm_update on public.dm_messages;
create trigger dm_update before update on public.dm_messages
  for each row execute function public.trg_dm_update();

-- ---------------------------------------------------------------------
-- 5. REGRAS DE SEGURANÇA (RLS)
-- ---------------------------------------------------------------------

alter table public.turmas enable row level security;
alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.entitlements enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.helpful_votes enable row level security;
alter table public.night_messages enable row level security;
alter table public.dm_threads enable row level security;
alter table public.dm_messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.risk_alerts enable row level security;
alter table public.scheduled_questions enable row level security;
alter table public.feedings enable row level security;
alter table public.diapers enable row level security;
alter table public.sleeps enable row level security;
alter table public.contractions enable row level security;
alter table public.appointments enable row level security;
alter table public.checklist_items enable row level security;
alter table public.birth_plans enable row level security;
alter table public.milestones enable row level security;
alter table public.letters enable row level security;

-- Turmas: todas podem ler; criação só pela função get_or_create_turma
drop policy if exists turmas_read on public.turmas;
create policy turmas_read on public.turmas for select to authenticated using (true);
drop policy if exists turmas_admin on public.turmas;
create policy turmas_admin on public.turmas for update to authenticated using (public.is_admin());

-- Família: só a própria
drop policy if exists families_read on public.families;
create policy families_read on public.families for select to authenticated
  using (id = public.my_family());

-- Perfis: cada uma vê e edita só o seu; admin vê e edita todos
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin());

-- Compras: só admin consulta (o servidor grava)
drop policy if exists entitlements_admin on public.entitlements;
create policy entitlements_admin on public.entitlements for select to authenticated
  using (public.is_admin());

-- Posts da turma
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (
  public.is_admin()
  or (public.community_member() and turma_id = public.my_turma() and not hidden
      and (author_id is null or not public.i_blocked(author_id)))
);
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
  with check (public.can_post() and turma_id = public.my_turma());
drop policy if exists posts_admin_update on public.posts;
create policy posts_admin_update on public.posts for update to authenticated using (public.is_admin());
drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- Comentários
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated using (
  public.is_admin()
  or (not hidden and exists (select 1 from public.posts p where p.id = post_id)
      and (author_id is null or not public.i_blocked(author_id)))
);
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
  with check (public.can_post() and exists (select 1 from public.posts p where p.id = post_id));
drop policy if exists comments_admin_update on public.comments;
create policy comments_admin_update on public.comments for update to authenticated using (public.is_admin());
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- Votos "isso me ajudou" (feitos pela função toggle_helpful)
drop policy if exists helpful_read on public.helpful_votes;
create policy helpful_read on public.helpful_votes for select to authenticated using (user_id = auth.uid());

-- Sala da madrugada
drop policy if exists night_read on public.night_messages;
create policy night_read on public.night_messages for select to authenticated using (
  public.is_admin()
  or (public.community_member() and not hidden and (author_id is null or not public.i_blocked(author_id)))
);
drop policy if exists night_insert on public.night_messages;
create policy night_insert on public.night_messages for insert to authenticated with check (public.can_post());
drop policy if exists night_admin_update on public.night_messages;
create policy night_admin_update on public.night_messages for update to authenticated using (public.is_admin());

-- Mensagens privadas (conversas criadas pela função get_or_create_dm_thread)
drop policy if exists dm_threads_read on public.dm_threads;
create policy dm_threads_read on public.dm_threads for select to authenticated
  using (auth.uid() in (user_a, user_b) or public.is_admin());

drop policy if exists dm_messages_read on public.dm_messages;
create policy dm_messages_read on public.dm_messages for select to authenticated using (
  public.is_admin()
  or exists (select 1 from public.dm_threads t where t.id = thread_id and auth.uid() in (t.user_a, t.user_b))
);
drop policy if exists dm_messages_insert on public.dm_messages;
create policy dm_messages_insert on public.dm_messages for insert to authenticated with check (
  exists (select 1 from public.dm_threads t where t.id = thread_id and auth.uid() in (t.user_a, t.user_b))
);
drop policy if exists dm_messages_update on public.dm_messages;
create policy dm_messages_update on public.dm_messages for update to authenticated using (
  public.is_admin()
  or exists (select 1 from public.dm_threads t where t.id = thread_id and auth.uid() in (t.user_a, t.user_b))
);

-- Bloqueios
drop policy if exists blocks_own on public.blocks;
create policy blocks_own on public.blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid() and blocked_id <> auth.uid());

-- Denúncias: qualquer mãe denuncia; só admin lê
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'aberta');
drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports for select to authenticated using (public.is_admin());
drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update on public.reports for update to authenticated using (public.is_admin());

-- Notificações: só as próprias
drop policy if exists notifications_own on public.notifications;
create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.uid());

-- Alertas de risco: a mãe registra, só admin lê
drop policy if exists risk_insert on public.risk_alerts;
create policy risk_insert on public.risk_alerts for insert to authenticated with check (true);
drop policy if exists risk_admin on public.risk_alerts;
create policy risk_admin on public.risk_alerts for select to authenticated using (public.is_admin());
drop policy if exists risk_admin_update on public.risk_alerts;
create policy risk_admin_update on public.risk_alerts for update to authenticated using (public.is_admin());

-- Perguntas agendadas: só admin
drop policy if exists sq_admin on public.scheduled_questions;
create policy sq_admin on public.scheduled_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Registros do bebê: só a família, com acesso válido
do $$
declare
  t text;
begin
  foreach t in array array['feedings', 'diapers', 'sleeps'] loop
    execute format('drop policy if exists %1$s_family on public.%1$s', t);
    execute format(
      'create policy %1$s_family on public.%1$s for all to authenticated
         using (family_id = public.my_family() and public.has_access())
         with check (public.has_access())', t);
  end loop;

  foreach t in array array['contractions', 'appointments', 'checklist_items', 'birth_plans', 'milestones', 'letters'] loop
    execute format('drop policy if exists %1$s_own on public.%1$s', t);
    execute format(
      'create policy %1$s_own on public.%1$s for all to authenticated
         using (user_id = auth.uid())
         with check (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 6. FUNÇÕES CHAMADAS PELO APP (RPC)
-- ---------------------------------------------------------------------

create or replace function public.is_nickname_available(p_nickname text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.profiles
    where lower(nickname) = lower(trim(p_nickname)) and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  );
$$;

create or replace function public.turma_member_count(p_turma uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.profiles where turma_id = p_turma and role = 'mae';
$$;

create or replace function public.get_or_create_turma(p_slug text, p_label text, p_month date)
returns public.turmas
language plpgsql security definer set search_path = public as $$
declare
  t public.turmas;
begin
  if auth.uid() is null then
    raise exception 'Não autenticado';
  end if;
  if p_slug !~ '^\d{4}-\d{2}$' or p_month < date '2020-01-01' or p_month > (current_date + interval '1 year')::date then
    raise exception 'Turma inválida';
  end if;
  insert into public.turmas (slug, label, month)
  values (p_slug, left(p_label, 60), date_trunc('month', p_month)::date)
  on conflict (slug) do nothing;
  select * into t from public.turmas where slug = p_slug;
  return t;
end;
$$;

-- Parceiro(a) entra na família com o código de convite
create or replace function public.join_family(p_code text) returns public.families
language plpgsql security definer set search_path = public as $$
declare
  f public.families;
begin
  select * into f from public.families where invite_code = upper(trim(p_code));
  if f.id is null then
    raise exception 'CODIGO_INVALIDO' using hint = 'Código de convite não encontrado.';
  end if;
  perform set_config('app.system', 'on', true);
  update public.profiles set family_id = f.id, role = 'ajudante' where id = auth.uid();
  perform set_config('app.system', 'off', true);
  return f;
end;
$$;

-- Dados públicos de outra mãe (só da mesma turma)
create or replace function public.get_public_profile(p_user uuid)
returns table (id uuid, nickname text, phase text, turma_label text, created_at timestamptz, same_turma boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.nickname, p.phase, t.label, p.created_at, p.turma_id = public.my_turma()
  from public.profiles p left join public.turmas t on t.id = p.turma_id
  where p.id = p_user and public.community_member();
$$;

create or replace function public.is_blocked_between(p_other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
    where (blocker_id = auth.uid() and blocked_id = p_other)
       or (blocker_id = p_other and blocked_id = auth.uid()));
$$;

create or replace function public.toggle_helpful(p_comment uuid)
returns table (helpful_count integer, user_voted boolean)
language plpgsql security definer set search_path = public as $$
declare
  voted boolean;
begin
  if not public.can_post() then
    raise exception 'SEM_PERMISSAO';
  end if;
  -- confere se a mãe enxerga o comentário (mesma turma)
  if not exists (select 1 from public.comments c join public.posts p on p.id = c.post_id
                 where c.id = p_comment and p.turma_id = public.my_turma() and not c.hidden) then
    raise exception 'Comentário não encontrado';
  end if;
  if exists (select 1 from public.helpful_votes where comment_id = p_comment and user_id = auth.uid()) then
    delete from public.helpful_votes where comment_id = p_comment and user_id = auth.uid();
    voted := false;
  else
    insert into public.helpful_votes (comment_id, user_id) values (p_comment, auth.uid());
    voted := true;
  end if;
  return query select c.helpful_count, voted from public.comments c where c.id = p_comment;
end;
$$;

create or replace function public.get_or_create_dm_thread(p_other uuid) returns public.dm_threads
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles;
  other public.profiles;
  th public.dm_threads;
begin
  select * into me from public.profiles where id = auth.uid();
  select * into other from public.profiles where id = p_other;
  if other.id is null or me.id = other.id then
    raise exception 'Mãe não encontrada';
  end if;
  if not public.can_post() or other.banned_community or other.role <> 'mae' then
    raise exception 'SEM_PERMISSAO';
  end if;
  if me.turma_id is distinct from other.turma_id then
    raise exception 'TURMA_DIFERENTE' using hint = 'Mensagens privadas só entre mães da mesma turma.';
  end if;
  if me.created_at > now() - interval '3 days' or other.created_at > now() - interval '3 days' then
    raise exception 'CONTA_NOVA' using hint = 'As duas contas precisam ter pelo menos 3 dias.';
  end if;
  if public.is_blocked_between(p_other) then
    raise exception 'BLOQUEADO';
  end if;
  select * into th from public.dm_threads
   where least(user_a, user_b) = least(me.id, other.id) and greatest(user_a, user_b) = greatest(me.id, other.id);
  if th.id is null then
    insert into public.dm_threads (user_a, user_b) values (me.id, other.id) returning * into th;
  end if;
  return th;
end;
$$;

create or replace function public.get_my_dm_threads()
returns table (id uuid, user_a uuid, user_b uuid, created_at timestamptz, last_message_at timestamptz,
               other_user_id uuid, other_user_nickname text, last_message_preview text, unread_count integer)
language sql stable security definer set search_path = public as $$
  select t.id, t.user_a, t.user_b, t.created_at, t.last_message_at,
         o.id, o.nickname,
         (select left(m.body, 80) from public.dm_messages m where m.thread_id = t.id and not m.hidden order by m.created_at desc limit 1),
         (select count(*)::int from public.dm_messages m where m.thread_id = t.id and m.sender_id <> auth.uid() and m.read_at is null)
  from public.dm_threads t
  join public.profiles o on o.id = case when t.user_a = auth.uid() then t.user_b else t.user_a end
  where auth.uid() in (t.user_a, t.user_b)
    and not public.is_blocked_between(o.id)
  order by t.last_message_at desc;
$$;

-- Pergunta do dia: usa a pergunta agendada para hoje (horário de Brasília)
create or replace function public.get_question_of_day(p_turma uuid) returns public.posts
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  q public.scheduled_questions;
  p public.posts;
begin
  if not public.community_member() or (p_turma is distinct from public.my_turma() and not public.is_admin()) then
    return null;
  end if;
  select * into p from public.posts
   where turma_id = p_turma and is_question_of_day and question_date = today and not hidden;
  if p.id is not null then
    return p;
  end if;
  select * into q from public.scheduled_questions
   where date = today and (turma_id is null or turma_id = p_turma)
   order by turma_id nulls last limit 1;
  if q.id is not null then
    perform set_config('app.system', 'on', true);
    insert into public.posts (turma_id, author_id, author_nickname, body, topic, is_question_of_day, question_date)
    values (p_turma, null, 'Equipe Colo de Mãe', q.question, 'duvida', true, today)
    on conflict do nothing;
    perform set_config('app.system', 'off', true);
    select * into p from public.posts
     where turma_id = p_turma and is_question_of_day and question_date = today;
    return p;
  end if;
  select * into p from public.posts
   where turma_id = p_turma and is_question_of_day and not hidden
   order by question_date desc nulls last limit 1;
  return p;
end;
$$;

-- Excluir conta e todos os dados (LGPD)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'Não autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- ---------- Funções do painel admin ----------

create or replace function public.admin_summary_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Apenas admin';
  end if;
  select jsonb_build_object(
    'totalActiveMothers', (select count(*) from public.profiles where role = 'mae' and access_until > now()),
    'newMothersLast7Days', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'activeMothersToday', (select count(distinct author_id) from (
        select author_id from public.posts where created_at > now() - interval '1 day'
        union all select author_id from public.comments where created_at > now() - interval '1 day'
        union all select author_id from public.night_messages where created_at > now() - interval '1 day') a),
    'postsAndCommentsToday', (select count(*) from public.posts where created_at > now() - interval '1 day')
                           + (select count(*) from public.comments where created_at > now() - interval '1 day'),
    'openReportsCount', (select count(*) from public.reports where status = 'aberta'),
    'mostActiveTurmas', coalesce((select jsonb_agg(x) from (
        select t.id, t.label, count(p.id)::int as count
        from public.turmas t join public.posts p on p.turma_id = t.id and p.created_at > now() - interval '7 days'
        group by t.id, t.label order by count(p.id) desc limit 5) x), '[]'::jsonb),
    'chart30Days', (select jsonb_agg(jsonb_build_object(
        'date', to_char(d, 'DD/MM'),
        'mothers', (select count(*) from public.profiles where created_at::date <= d and role = 'mae'),
        'posts', (select count(*) from public.posts where created_at::date = d)) order by d)
      from generate_series(current_date - 29, current_date, interval '1 day') d)
  ) into result;
  return result;
end;
$$;

create or replace function public.admin_reports()
returns table (id uuid, reporter_id uuid, target_type text, target_id uuid, reason text, status text, created_at timestamptz,
               target_content text, reporter_nickname text, author_id uuid, author_nickname text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas admin';
  end if;
  return query
  select r.id, r.reporter_id, r.target_type, r.target_id, r.reason, r.status, r.created_at,
         coalesce(po.body, co.body, nm.body, dm.body, pu.nickname),
         rp.nickname,
         coalesce(po.author_id, co.author_id, nm.author_id, dm.sender_id, pu.id),
         coalesce(po.author_nickname, co.author_nickname, nm.author_nickname, ds.nickname, pu.nickname)
  from public.reports r
  left join public.profiles rp on rp.id = r.reporter_id
  left join public.posts po on r.target_type = 'post' and po.id = r.target_id
  left join public.comments co on r.target_type = 'comment' and co.id = r.target_id
  left join public.night_messages nm on r.target_type = 'night_message' and nm.id = r.target_id
  left join public.dm_messages dm on r.target_type = 'dm_message' and dm.id = r.target_id
  left join public.profiles ds on ds.id = dm.sender_id
  left join public.profiles pu on r.target_type = 'user' and pu.id = r.target_id
  order by (r.status = 'aberta') desc, r.created_at desc;
end;
$$;

create or replace function public.admin_resolve_report(p_report uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.reports;
  author uuid;
begin
  if not public.is_admin() then
    raise exception 'Apenas admin';
  end if;
  select * into r from public.reports where id = p_report;
  if r.id is null then
    raise exception 'Denúncia não encontrada';
  end if;

  select coalesce(
    (select author_id from public.posts where r.target_type = 'post' and id = r.target_id),
    (select author_id from public.comments where r.target_type = 'comment' and id = r.target_id),
    (select author_id from public.night_messages where r.target_type = 'night_message' and id = r.target_id),
    (select sender_id from public.dm_messages where r.target_type = 'dm_message' and id = r.target_id),
    case when r.target_type = 'user' then r.target_id end
  ) into author;

  if p_action in ('ocultar', 'banir') then
    update public.posts set hidden = true where r.target_type = 'post' and id = r.target_id;
    update public.comments set hidden = true where r.target_type = 'comment' and id = r.target_id;
    update public.night_messages set hidden = true where r.target_type = 'night_message' and id = r.target_id;
    update public.dm_messages set hidden = true where r.target_type = 'dm_message' and id = r.target_id;
  end if;
  if p_action = 'advertir' and author is not null then
    update public.profiles set warnings_count = warnings_count + 1 where id = author;
    insert into public.notifications (user_id, title, body)
    values (author, 'Aviso da moderação', 'Um conteúdo seu foi denunciado. Releia as regras da comunidade, por favor.');
  end if;
  if p_action = 'banir' and author is not null then
    update public.profiles set banned_community = true where id = author;
  end if;

  update public.reports set status = 'resolvida', action = p_action, resolved_at = now() where id = p_report;
end;
$$;

create or replace function public.admin_turmas()
returns table (id uuid, slug text, label text, month date, merged_into uuid, mothers_count integer, posts_count integer, posts_this_week integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas admin';
  end if;
  return query
  select t.id, t.slug, t.label, t.month, t.merged_into,
         (select count(*)::int from public.profiles p where p.turma_id = t.id and p.role = 'mae'),
         (select count(*)::int from public.posts p where p.turma_id = t.id),
         (select count(*)::int from public.posts p where p.turma_id = t.id and p.created_at > now() - interval '7 days')
  from public.turmas t
  order by t.month;
end;
$$;

-- ---------- Liberação de acesso (só o servidor/webhooks chamam) ----------

create or replace function public.grant_access(
  p_email text, p_source text, p_external_id text, p_status text,
  p_access_until timestamptz, p_product text default null, p_raw jsonb default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.entitlements (email, source, external_id, product, status, access_until, raw)
  values (lower(trim(p_email)), p_source, p_external_id, p_product, p_status, p_access_until, p_raw)
  on conflict (source, external_id) do update
    set status = excluded.status,
        access_until = coalesce(excluded.access_until, public.entitlements.access_until),
        product = coalesce(excluded.product, public.entitlements.product),
        raw = excluded.raw,
        updated_at = now();

  update public.profiles
     set access_until = public.entitlement_until(p_email)
   where lower(email) = lower(trim(p_email));
end;
$$;

-- ---------------------------------------------------------------------
-- 7. PERMISSÕES DAS FUNÇÕES
-- ---------------------------------------------------------------------

revoke all on function public.grant_access(text, text, text, text, timestamptz, text, jsonb) from public, anon, authenticated;
grant execute on function public.grant_access(text, text, text, text, timestamptz, text, jsonb) to service_role;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.has_access()',
    'public.is_nickname_available(text)',
    'public.turma_member_count(uuid)',
    'public.get_or_create_turma(text, text, date)',
    'public.join_family(text)',
    'public.get_public_profile(uuid)',
    'public.is_blocked_between(uuid)',
    'public.toggle_helpful(uuid)',
    'public.get_or_create_dm_thread(uuid)',
    'public.get_my_dm_threads()',
    'public.get_question_of_day(uuid)',
    'public.admin_summary_stats()',
    'public.admin_reports()',
    'public.admin_resolve_report(uuid, text)',
    'public.admin_turmas()'
  ] loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 8. TEMPO REAL (Sala da Madrugada e mensagens privadas)
-- ---------------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.night_messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.dm_messages;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------------------------------------------------------------------
-- 9. TORNAR-SE ADMIN (rode manualmente, trocando o e-mail)
-- ---------------------------------------------------------------------
-- update public.profiles set is_admin = true where lower(email) = lower('seu-email@exemplo.com');
