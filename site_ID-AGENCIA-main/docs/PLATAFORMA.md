# Plataforma ID — Fase 1 (Fundação)

Painel de gestão de clientes da ID, no mesmo projeto do site institucional.
**Custo: R$ 0.** Nenhum serviço desta fase pede cartão ou faturamento.

## Arquitetura

```
Navegador ──► Cloudflare Pages ──► arquivos estáticos (site + /painel/)
     │
     └──► /api/* (Pages Functions) ──► Supabase (Auth + Postgres com RLS)
              cookie HttpOnly cifrado         chave secreta: só autenticação
              CSRF + origem                    chave publicável + token do usuário: dados
              Sb-Forwarded-For (IP real)
```

- **Site institucional**: inalterado. O build do GitHub Pages (`npm run build`) gera exatamente os mesmos arquivos de antes.
- **Painel**: entrada própria (`painel/index.html` → `src/painel/`), só incluída no build do Cloudflare (`npm run build:cloudflare`).
- **Sessão**: cookie `__Host-id_sessao` (HttpOnly, Secure, SameSite=Strict), cifrado com AES-GCM. O navegador nunca vê tokens; nada vai para o `localStorage`.
- **Autorização**: no banco, por RLS. Admin só tem poder com MFA verificado (`aal2`).

## Pastas

| Pasta | O que tem |
| --- | --- |
| `painel/`, `src/painel/` | Telas do painel (React + Lucide) |
| `functions/api/` | Rotas das Pages Functions (só ligam as rotas a `servidor/`) |
| `servidor/` | Lógica da camada /api: sessão, cripto, CSRF, Supabase, limites |
| `supabase/migrations/` | Esquema do banco, RLS e funções de segurança |
| `workers/monitor-consumo/` | Worker agendado que mede o consumo do Cloudflare |
| `tests/unit/` | Testes da camada /api e do monitor (Vitest) |
| `tests/db/` | Testes de RLS (pgTAP) |
| `tests/e2e/` | Teste de ponta a ponta no navegador |
| `public/_headers`, `_redirects`, `_routes.json` | Cabeçalhos de segurança, rota do painel, funções só em /api/* |

## Rodar localmente (sem nenhum serviço pago)

Requisitos: Node 20+, Postgres 15+ com pgTAP (para os testes do banco), Python 3 + Playwright (para o teste de ponta a ponta).

```bash
npm ci
npm test               # camada /api e monitor (Vitest)
npm run test:banco     # migrações + RLS num Postgres temporário (pgTAP)
npm run dev            # site em http://localhost:5173/ID_WEBSITE/
```

Painel com as funções reais (motor do Cloudflare, local e gratuito):

```bash
cp .dev.vars.example .dev.vars        # preencha (ver abaixo)
npm run build:cloudflare
npx wrangler pages dev dist --port 8788
# abra http://localhost:8788/painel/
```

### Teste de ponta a ponta

Usa um Supabase falso local (não precisa de conta):

```bash
cp .dev.vars.example .dev.vars    # SUPABASE_URL=http://127.0.0.1:54321 e as chaves de teste do arquivo
npm run build:cloudflare
node tests/e2e/servidor-supabase-falso.mjs &      # reinicie antes de cada execução
npx wrangler pages dev dist --port 8788 &
python3 tests/e2e/fluxo_painel.py /tmp/capturas
```

## Variáveis e segredos

**Pages Functions** (Cloudflare → projeto → Settings → Variables and Secrets; localmente em `.dev.vars`):

| Nome | Tipo | Valor |
| --- | --- | --- |
| `SUPABASE_URL` | variável | `https://<projeto>.supabase.co` |
| `SUPABASE_CHAVE_PUBLICAVEL` | variável | chave `sb_publishable_…` |
| `SUPABASE_CHAVE_SECRETA` | **segredo** | chave `sb_secret_…` (nunca no código, nunca no navegador) |
| `SESSAO_CHAVE` | **segredo** | 32 bytes aleatórios em base64: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `TURNSTILE_SEGREDO` | **segredo** | chave secreta do widget Turnstile |
| `ORIGENS_PERMITIDAS` | variável (opcional) | outras origens aceitas, separadas por vírgula |

**Build** (variável de build no Cloudflare Pages): `VITE_TURNSTILE_SITE_KEY` = chave pública do widget Turnstile.

**Worker de monitoramento**: `CF_ACCOUNT_ID`, `SUPABASE_URL` (variáveis); `CF_API_TOKEN` (só permissão *Account Analytics: Read*) e `SUPABASE_CHAVE_SECRETA` (segredos).

## Colocar no ar — passo a passo (cada passo depende da sua aprovação)

> Regra: **nenhuma forma de pagamento** em Supabase, Cloudflare ou GitHub. Se alguma tela pedir cartão, upgrade ou teste de plano pago, **pare**.

### Supabase (plano Free)
1. Criar o projeto no plano Free.
2. **Authentication → Sign In / Providers**: desligar *Allow new users to sign up* (ninguém cria conta sozinho).
3. **Authentication → Rate Limits**: ligar *Enable IP address forwarding* (`Sb-Forwarded-For`).
4. **Settings → API Keys**: criar uma chave publicável e uma secreta do formato novo (`sb_publishable_…` / `sb_secret_…`).
5. **SQL Editor**: rodar `supabase/migrations/20261217000100_fundacao.sql`.
6. **Authentication → Users → Add user**: criar as contas da Duda e da Isa (cada uma define a própria senha).
7. **SQL Editor**: `select public.promover_admin('email-da-duda', 'Duda');` e o mesmo para a Isa.
8. No primeiro login, cada uma cadastra o autenticador (MFA) — obrigatório.

### Cloudflare (plano Free)
1. **Workers & Pages → Create → Pages → Connect to Git**: repositório `ID_WEBSITE`.
   - Root directory: `site_ID-AGENCIA-main` · Build command: `npm run build:cloudflare` · Output: `dist`.
2. Variáveis e segredos da tabela acima.
3. **Settings → Functions**: modo *Fail closed* (se a cota acabar, aparece uma página de erro clara).
4. **Turnstile → Add widget**: hostname `<projeto>.pages.dev`; copiar as duas chaves.
5. Monitor: `cd workers/monitor-consumo && npx wrangler deploy` e `npx wrangler secret put …`.

### Contas pessoais
Ligar MFA nas contas de Supabase, Cloudflare e GitHub de quem administra.

## Limites gratuitos e o que acontece no limite

| Recurso | Limite Free | Uso estimado | No limite |
| --- | --- | --- | --- |
| Pages Functions + Workers | 100.000 req/dia (zera 21h de Brasília) | ~3.600/dia | Funções param até 21h, sem cobrança. Site público continua. |
| Cron Triggers | 5 por conta | 1 | — |
| Turnstile | desafios ilimitados, 20 widgets | 1 widget | — |
| Supabase banco | 500 MB | pequeno | aviso + carência, depois restrição. Sem cobrança. |
| Supabase usuários | 50.000 ativos/mês | dezenas | idem |

O painel avisa as admins em 50%, 75% e 90% do limite diário do Cloudflare. A partir de 90%, o painel passa a economizar requisições.

**Pausa por inatividade**: o Supabase Free pausa o projeto após 7 dias sem uso. Reativar é gratuito, pelo painel do Supabase.

## Segurança — o que está garantido e testado

- Cliente só vê os próprios dados (RLS + testes de acesso cruzado e de troca de IDs).
- Ninguém altera o próprio papel; perfis não têm escrita pelo navegador.
- Admin sem MFA não tem poder nenhum no banco.
- Cliente suspenso perde o acesso a tudo.
- Histórico só por gatilho; ninguém apaga.
- Espera progressiva no login (teto de 15 min, nunca permanente) por e-mail + IP; Turnstile a partir da 3ª falha.
- Mensagem de erro idêntica para e-mail inexistente e senha errada.
- CSRF: SameSite=Strict + Origin + Sec-Fetch-Site + token sincronizador.
- CSP estrita no painel, `frame-ancestors 'none'`, sem script inline.

## Regras para as próximas migrações

- O Supabase concede, por padrão, acesso de `anon` e `authenticated` a toda tabela nova. **Toda migração que criar tabela deve revogar esse acesso, ligar a RLS e criar as políticas**, como a migração da Fase 1 faz.
- Toda função `SECURITY DEFINER` com `set search_path = ''` e `revoke … from public, anon`.
- Todo teste de RLS novo entra em `tests/db/` e roda no CI (`npm run test:banco`).
- Renovação de sessão: mantenha o *Refresh token reuse interval* do Supabase no padrão (10 s). Ele evita que duas abas renovando ao mesmo tempo derrubem a sessão.
