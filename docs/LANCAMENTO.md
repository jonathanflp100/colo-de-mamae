# Colo de Mãe · Roteiro para colocar no ar

Marque cada item quando terminar. A ordem importa.

## 1. Banco (Supabase)
- [x] Projeto criado (São Paulo) e `supabase/migrations/20261104000000_schema.sql` rodado
- [ ] Rodar `supabase/migrations/20261231000000_wiven.sql` no SQL Editor (aceita compras da Wiven)
- [ ] `.env.local` com `VITE_SUPABASE_URL` e a chave `sb_publishable_...` (nunca a `secret`)
- [ ] Criar sua conta no app e conferir em Authentication → Users
- [ ] Virar admin no SQL Editor:
      `update public.profiles set is_admin = true where lower(email) = lower('SEU-EMAIL');`

## 2. E-mails de verdade (obrigatório para vender)
O e-mail padrão do Supabase só entrega para quem é da equipe do projeto. Sem isto, a cliente não recebe a confirmação nem o "esqueci a senha".
- [ ] Comprar o domínio (ex.: `colodemae.com.br` no registro.br)
- [ ] Criar conta grátis no Brevo (300 e-mails/dia) ou Resend (100/dia) e autenticar o domínio
- [ ] Supabase → Authentication → Emails → SMTP Settings: ligar Custom SMTP com os dados do Brevo/Resend
      Remetente: `Colo de Mãe <contato@colodemae.com.br>`
- [ ] Supabase → Authentication → Emails → Templates: colar os modelos de `docs/emails/` (assunto está na 1ª linha de cada arquivo)
- [ ] Authentication → Rate Limits: subir "emails per hour" para 100
- [ ] Authentication → Sign In / Providers: ligar de novo **Confirm email**

## 3. Publicar o app (Cloudflare Pages)
- [ ] Workers & Pages → Create → Pages → Connect to Git → `jonathanflp100/colo-de-mamae`
- [ ] Build command `npm run build` · Output `dist`
- [ ] Variáveis: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SALES_URL` (link do checkout da Wiven), `VITE_GOOGLE_LOGIN=false`
- [ ] Domínio: `app.colodemae.com.br` (Custom domains)
- [ ] Supabase → Authentication → URL Configuration:
      Site URL `https://app.colodemae.com.br` · Redirect URLs `https://app.colodemae.com.br/**` e `http://localhost:3000/**`
- [ ] No celular (Chrome): abrir o app, Instalar, conferir ícone sem o selo do Chrome

## 4. Página de vendas (Cloudflare Pages, 2º projeto)
- [ ] Em `landing/index.html`, no `CONFIG`: `checkoutUrl` (Wiven), `appUrl` (`https://app.colodemae.com.br`), `metaPixelId`, `supportEmail`
- [ ] Workers & Pages → Create → Pages → Connect to Git → mesmo repositório
      Build command: (vazio) · Output: `landing`
- [ ] Domínio: `colodemae.com.br` e `www.colodemae.com.br`

## 5. Wiven (pagamento → acesso liberado sozinho)
- [ ] Criar o produto "Colo de Mãe · Acesso anual", R$ 67,90, entrega por "link externo / área própria"
      Link de acesso para a compradora: `https://app.colodemae.com.br/register`
- [ ] Gerar um segredo longo (32 letras) e salvar:
      `npx supabase login`
      `npx supabase link --project-ref ltcljhjchopflgnhbigf`
      `npx supabase secrets set WIVEN_TOKEN=SEU-SEGREDO`
      `npx supabase functions deploy wiven-webhook --no-verify-jwt`
- [ ] Na Wiven → Integrações/Webhooks: URL
      `https://ltcljhjchopflgnhbigf.supabase.co/functions/v1/wiven-webhook?token=SEU-SEGREDO`
      Eventos: venda aprovada, reembolso, chargeback, cancelamento
- [ ] Teste: compra de teste com seu e-mail → Table Editor → `entitlements` mostra a compra
- [ ] Se não aparecer: Supabase → Edge Functions → wiven-webhook → Logs, e mande o log para o Claude ajustar

## 6. Antes de abrir os anúncios
- [ ] Teste completo no celular: página de vendas → compra → cadastro com o mesmo e-mail → acesso liberado
- [ ] Testar "Esqueci minha senha" (o e-mail chega e a página de nova senha abre)
- [ ] Revisão dos 3 e-books por uma profissional de saúde (obstetra/enfermeira/consultora de amamentação)
- [ ] Termos de uso e política de privacidade com CNPJ/contato reais
- [ ] Pixel da Meta instalado e evento de compra configurado na Wiven
