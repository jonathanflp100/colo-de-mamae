# Colo de Mãe · Como colocar no ar

Passo a passo para ligar o app no Supabase de verdade, receber as compras e publicar.
Sem as variáveis do Supabase, o app continua funcionando no **Modo Demonstração**.

## 1. Criar o projeto no Supabase

1. Entre em [supabase.com](https://supabase.com), crie um projeto (plano grátis) e escolha a região **South America (São Paulo)**.
2. Guarde a senha do banco num lugar seguro.

## 2. Criar o banco (tabelas e regras de segurança)

1. No painel do Supabase, abra **SQL Editor > New query**.
2. Copie todo o conteúdo de `supabase/migrations/20261104000000_schema.sql`, cole e clique em **Run**.
3. Deve terminar sem erros. Isso cria todas as tabelas, as regras de segurança (uma mãe nunca vê os dados de outra), o filtro de links/telefones/Pix no servidor e as funções do painel admin.

## 3. Login

1. **Authentication > Providers > Email**: deixe ligado. Para começar mais rápido, você pode desligar "Confirm email"; para produção, o ideal é deixar ligado.
2. **Authentication > URL Configuration**: em *Site URL* coloque o endereço do app (ex.: `https://app.colodemae.com.br`) e em *Redirect URLs* adicione o mesmo endereço e `http://localhost:3000`.
3. (Opcional) **Login com Google**: em *Providers > Google*, siga as instruções do próprio Supabase para criar as credenciais no Google Cloud.

## 4. Ligar o app ao Supabase

1. Em **Settings > API**, copie a *Project URL* e a chave *anon public*.
2. Crie o arquivo `.env.local` na raiz do projeto (ele não vai para o GitHub):

```
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA-CHAVE-ANON"
```

3. Rode `bun install` (ou `npm install --legacy-peer-deps`) e `bun run dev`.

> Nunca coloque a chave **service_role** no app nem no `.env.local`. Ela só vai nos segredos das funções (passo 6).

## 5. Virar admin

Crie sua conta no app normalmente e depois rode no SQL Editor, trocando o e-mail:

```sql
update public.profiles set is_admin = true where lower(email) = lower('seu-email@exemplo.com');
```

O painel aparece em **Mais > Painel**.

## 6. Publicar os webhooks de pagamento

As três funções ficam em `supabase/functions/`. Elas recebem o aviso de compra, reembolso ou chargeback e liberam ou retiram o acesso de **365 dias** pelo **e-mail da compra**. Se a mãe comprar antes de criar a conta, o acesso é aplicado automaticamente quando ela se cadastrar com o mesmo e-mail.

No terminal, na pasta do projeto:

```bash
npx supabase login
npx supabase link --project-ref SEU-PROJECT-REF
npx supabase secrets set KIWIFY_TOKEN=xxx HOTMART_HOTTOK=xxx LEMONSQUEEZY_SECRET=xxx
npx supabase functions deploy kiwify-webhook
npx supabase functions deploy hotmart-webhook
npx supabase functions deploy lemonsqueezy-webhook
```

O *project ref* é o código que aparece na URL do projeto (`https://SEU-PROJECT-REF.supabase.co`).
Só configure o segredo da plataforma que você for usar; as outras funções ficam paradas.

| Plataforma | URL para colar no webhook | Segredo | Eventos |
| --- | --- | --- | --- |
| Kiwify | `https://SEU-PROJECT-REF.supabase.co/functions/v1/kiwify-webhook` | Token do webhook → `KIWIFY_TOKEN` | Compra aprovada, reembolso, chargeback |
| Hotmart | `https://SEU-PROJECT-REF.supabase.co/functions/v1/hotmart-webhook` | Hottok da conta → `HOTMART_HOTTOK` | Compra aprovada, completa, reembolso, chargeback, cancelamento |
| Lemon Squeezy | `https://SEU-PROJECT-REF.supabase.co/functions/v1/lemonsqueezy-webhook` | Signing secret → `LEMONSQUEEZY_SECRET` | `order_created`, `order_refunded` |

Para mudar a duração do acesso, defina o segredo `ACCESS_DAYS` (padrão 365).

**Teste antes de vender:** faça uma compra de teste (ou use o botão de teste do webhook da plataforma), depois confira em **Table Editor > entitlements** se a compra apareceu e em **profiles** se o `access_until` foi preenchido.

> Confira no painel de cada plataforma o formato atual do webhook. Se algum campo mudar, a função responde com erro e nada é liberado por engano.

## 7. Atualizar o link de venda

Troque `SALES_URL` em `src/config/constants.ts` pelo link do seu checkout na Kiwify.

## 8. Publicar o app

Qualquer hospedagem de site estático serve. Duas gratuitas que permitem uso comercial:

- **Cloudflare Pages** ou **Netlify**: conecte o repositório do GitHub, comando de build `npm run build`, pasta de saída `dist`, e cadastre as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

O arquivo `public/_redirects` já faz as rotas do app funcionarem ao recarregar a página.

## O que já está protegido no banco

- Ninguém consegue se dar acesso, virar admin ou se desbanir mudando o próprio perfil.
- Cada mãe só lê o próprio perfil. Para as outras, aparecem só o apelido, a fase e a turma.
- Posts e respostas só aparecem para quem tem acesso e é da mesma turma.
- O apelido de quem posta vem sempre do perfil (ninguém se passa por outra).
- Links, e-mails, telefones, Pix e contatos de WhatsApp/Instagram são bloqueados também no servidor.
- Limite de 1 post a cada 2 minutos e de 20 mensagens privadas por dia para contas novas.
- Mensagens privadas só entre mães da mesma turma com contas de 3 dias ou mais; bloqueio corta a conversa.
- Mamadas, fraldas e sono só são vistos pela família (mãe + quem ela convidou com o código).
- Quem entra pelo código da família (parceiro/ajudante) vê os registros do bebê, mas não entra na comunidade.
- "Excluir minha conta" apaga o login e todos os dados da mãe.

## Pendências conhecidas

- O conteúdo semanal em espanhol e inglês ainda não está ligado: a tela inicial usa só o arquivo em português.
- "Juntar turmas" no painel só marca a junção; a exibição conjunta das turmas ainda não foi feita.
- Notificações push no celular ainda não foram configuradas (as notificações dentro do app funcionam).
- Os e-books precisam da revisão de uma profissional de saúde antes da venda.
