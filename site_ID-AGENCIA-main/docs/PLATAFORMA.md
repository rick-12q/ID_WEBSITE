# Plataforma ID — Fases 1 a 6

Painel de gestão de clientes da ID, no mesmo projeto do site institucional.
**Custo: R$ 0.** Nenhum serviço usado pede cartão ou faturamento. Sem e-mail transacional (só notificações dentro do painel).

## O que o painel faz

| Fase | Equipe ID (admin) | Cliente |
| --- | --- | --- |
| 1 | Login, sessão segura, MFA **sob demanda** (código pedido só antes de ver/alterar dados de clientes) | Login, troca obrigatória da senha temporária |
| 2 | Clientes (busca, filtro, cadastro, cores, Instagram, logo privada), acesso único por cliente com senha temporária, nova senha, suspender/reativar/arquivar/excluir sem dados, histórico, dashboard | Dashboard com a própria marca |
| 3 | Cronograma (quadro com arrastar + “Mover para”, calendário), Estratégias (colar HTML da IA, pré-visualizar isolado, rascunho, publicar, tirar do ar, versões, restaurar), prompts e modelos (Brandbook, Diagnóstico ID) | Cronograma e estratégias publicadas, com botões de copiar funcionando |
| 4 | Conteúdo mensal (grade, link do Drive, legenda, formato), roteiros, notas internas, visão de aprovações | Aprovar / pedir ajustes (comentário obrigatório), comentários, histórico de versões |
| 5 | Métricas manuais (gráfico, comparação de períodos, CSV), notificações, lembretes de compromissos | Métricas, notificações (sino), atualizações recentes |
| 6 | Solicitações LGPD (responder), exportação dos dados de um cliente | Política de privacidade, preferências, solicitações, baixar os próprios dados |

### CRM ID (28/12/2026)
- Página **CRM ID** no menu da equipe (`/painel/admin/crm`). Só admins (Isa e Duda) acessam: RLS `is_admin()` nas três tabelas e no bucket `crm-prints`; a API devolve 403 para clientes.
- Telas: Hoje, Vendas (Kanban com arrastar e “Mover para…” no celular), Follow-ups, Lista (busca no histórico e filtros), CS · Jornada ID e Carteira. Filtro por pessoa e preferências lembradas no navegador.
- Automações em `src/painel/crm/regras.js` (as mesmas na tela e na /api): cadências Base fria, Reativação e Pós-proposta, fim de semana → segunda, “respondeu · preciso retornar” no topo, Ganho cria o cliente em Onboarding (renovação em 6 meses), implantação completa → Ativo, renovação em até 60 dias e volta de Renovado/Upgrade para Ativo calculadas.
- Cada gravação confere a versão do lead (409 se outra pessoa salvou antes) e só envia os campos alterados; gravações do mesmo lead entram numa fila.
- Prints reduzidos no navegador (1600 px, JPEG) e guardados no bucket privado `crm-prints`. Exportação CSV no navegador (31 colunas, ponto e vírgula, acentos prontos para o Excel).
- Migração: `20261228000100_crm.sql` (aditiva).

### Ajustes de dez/2026
- **Login**: botão “Voltar para o site” (computador e celular). O Turnstile só é pedido quando está configurado de ponta a ponta (`TURNSTILE_SITE_KEY` + `TURNSTILE_SEGREDO`, ambos em tempo de execução). Sem ele, vale a espera progressiva — ninguém fica preso numa verificação impossível.
- **Capas dos posts**: a grade mostra a miniatura do próprio Drive (buscada pela /api, então o navegador do cliente não fala com o Google até apertar o play). A equipe pode trocar a capa como no Instagram: quadro escolhido do vídeo (o vídeo fica no computador, só o quadro sobe) ou imagem enviada, com ajuste do recorte da grade. Bucket privado `capas` (2 MB por imagem).
- **Links do Drive**: aceita arquivo, pasta (carrossel), Docs/Apresentações/Planilhas e links com `resourcekey`. Post estático mostra a imagem direto. Se o Google não liberar o arquivo, o painel diz como resolver (“Qualquer pessoa com o link → Leitor”) em vez de mostrar “página não encontrada”.
- **Roteiros**: importar PDF, DOCX, TXT ou MD (o texto é lido no navegador) e guardar o arquivo original (bucket privado `roteiros`, 10 MB). Botão “Baixar PDF” gera o PDF do roteiro na hora.
- **Métricas**: “Importar arquivo” lê um TXT/HTML/JSON que uma IA gerou a partir dos prints do Instagram (prompt pronto no próprio painel). Os números preenchem o formulário para revisão; nada é salvo sem conferir. Origem gravada como `arquivo_ia`.
- **Consumo do Cloudflare**: medido pelo próprio painel. Cada chamada a `/api/*` (a única coisa que conta no limite gratuito) soma 1 no banco, em segundo plano. O Worker de monitoramento deixou de ser obrigatório; se publicado, vale o maior dos dois números.
- Migração: `20261224000100_capas_arquivos_consumo.sql` (aditiva).

### Sem MFA (decisão de 18/12/2026)
O MFA foi retirado a pedido da equipe. A migração `20261223000100_sem_mfa.sql` recria `is_admin()` sem exigir `aal2`; a RLS continua igual (admin vê tudo, cliente só o dele). Para reativar no futuro, basta recriar `is_admin()` com `and public.mfa_verificado()` — rotas e telas de MFA ficaram no código, sem uso. A segurança das contas de admin passa a depender só da senha: use senhas longas e únicas.

### Visualizador isolado (Brandbook / Diagnóstico)
O HTML colado nunca entra no documento do painel. Vai por `postMessage` para `/visualizador/`, carregado em `<iframe sandbox="allow-scripts">` (origem opaca: sem cookies, sem localStorage, sem acesso ao painel nem à /api). Lá ele é lido de forma inerte, os botões `copyHex(this)` / `copyCode('id', this)` / `data-copiar` viram atributos de dados, e o DOMPurify remove scripts, handlers, iframes, formulários e URLs perigosas. A CSP do visualizador só permite o próprio script. Copiar e abrir link externo são pedidos validados (canal aleatório, origem, tipo e tamanho) que o painel atende — link externo com confirmação. Avisos de CSP no console do visualizador (“inline event handler… blocked”) são a segunda camada bloqueando, não erro.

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
| `src/visualizador/` + `visualizador/` | Visualizador isolado de Brandbook/Diagnóstico |
| `src/painel/modelos/`, `src/painel/prompts.js` | Modelo do Diagnóstico ID, Brandbook de referência e prompts |
| `tests/unit/` | Camada /api, monitor e limpeza do HTML (Vitest) |
| `tests/db/` | RLS e funções do banco (pgTAP) |
| `tests/integracao/` | Rotas /api contra Postgres real com as migrações (RLS de verdade) |
| `tests/suporte/supabase-local.mjs` | Auth/PostgREST/Storage mínimos sobre Postgres, só para testes |
| `tests/e2e/` | Ponta a ponta no navegador (Chromium) |
| `public/_headers`, `_redirects`, `_routes.json` | Cabeçalhos de segurança, rota do painel, funções só em /api/* |

## Rodar localmente (sem nenhum serviço pago)

Requisitos: Node 20+, Postgres 15+ com pgTAP (para os testes do banco), Python 3 + Playwright (para o teste de ponta a ponta).

```bash
npm ci
npm test               # camada /api e monitor (Vitest)
npm run test:banco     # migrações + RLS num Postgres temporário (pgTAP)
npm run test:integracao # rotas /api + Postgres real (sobe um Postgres temporário)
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

Postgres temporário + Supabase local (RLS real) + funções no wrangler + Chromium:

```bash
bash scripts/e2e.sh /tmp/capturas   # salva capturas de tela em /tmp/capturas
```

## Variáveis e segredos

**Pages Functions** (Cloudflare → projeto → Settings → Variables and Secrets; localmente em `.dev.vars`):

| Nome | Tipo | Valor |
| --- | --- | --- |
| `SUPABASE_URL` | variável | `https://<projeto>.supabase.co` |
| `SUPABASE_CHAVE_PUBLICAVEL` | variável | chave `sb_publishable_…` |
| `SUPABASE_CHAVE_SECRETA` | **segredo** | chave `sb_secret_…` (nunca no código, nunca no navegador) |
| `SESSAO_CHAVE` | **segredo** | 32 bytes aleatórios em base64: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `TURNSTILE_SEGREDO` | **segredo** (opcional) | chave secreta do widget Turnstile |
| `TURNSTILE_SITE_KEY` | variável (opcional) | chave pública do widget. Só com as duas o login passa a pedir a verificação a partir da 3ª falha |
| `ORIGENS_PERMITIDAS` | variável (opcional) | outras origens aceitas, separadas por vírgula |

**Worker de monitoramento** (opcional desde dez/2026 — o painel já mede o próprio consumo): `CF_ACCOUNT_ID`, `SUPABASE_URL` (variáveis); `CF_API_TOKEN` (só permissão *Account Analytics: Read*) e `SUPABASE_CHAVE_SECRETA` (segredos).

## Colocar no ar — passo a passo (cada passo depende da sua aprovação)

> Regra: **nenhuma forma de pagamento** em Supabase, Cloudflare ou GitHub. Se alguma tela pedir cartão, upgrade ou teste de plano pago, **pare**.

### Supabase (plano Free)
1. Criar o projeto no plano Free.
2. **Authentication → Sign In / Providers**: desligar *Allow new users to sign up* (ninguém cria conta sozinho).
3. **Authentication → Rate Limits**: ligar *Enable IP address forwarding* (`Sb-Forwarded-For`).
4. **Settings → API Keys**: criar uma chave publicável e uma secreta do formato novo (`sb_publishable_…` / `sb_secret_…`).
5. **SQL Editor**: rodar as migrações **em ordem**, uma de cada vez (todas aditivas: não apagam nada):
   `20261217000100_fundacao.sql` (já rodada) → `20261218000100_fase2_clientes.sql` → `20261219000100_fase3_operacao.sql` → `20261220000100_fase4_conteudo.sql` → `20261221000100_fase5_notificacoes.sql` → `20261222000100_fase6_lgpd.sql` → `20261223000100_sem_mfa.sql` → `20261224000100_capas_arquivos_consumo.sql` → `20261228000100_crm.sql`.
   A da Fase 2 cria o bucket privado `logos` (Storage, 1 GB grátis) e as políticas dele.
6. **Authentication → Users → Add user**: criar as contas da Duda e da Isa (cada uma define a própria senha).
7. **SQL Editor**: `select public.promover_admin('email-da-duda', 'Duda');` e o mesmo para a Isa.
8. Sem MFA: o login com e-mail e senha já libera o painel da equipe.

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
| Supabase Storage (logos) | 1 GB | logos ≤ 2 MB | idem |
| Vídeos | Google Drive de quem envia | — | o painel guarda só o ID do arquivo |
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
- Cliente não aprova item de outro, não aprova duas vezes a mesma versão, não comenta fora do que é dele; admin não aprova “pelo cliente”.
- Notas internas e rascunhos de estratégia nunca saem para o cliente (RLS).
- Logo: tipo real conferido pelos bytes (PNG/JPG/WebP), 2 MB, bucket privado, servida com `nosniff` e CSP `sandbox`.
- Link do Drive: só `drive.google.com`/`docs.google.com`; o player só carrega depois do clique.
- Exportação: cliente exporta só os próprios dados, mesmo pedindo outro id.

## Limitações conhecidas

- Métricas são lançadas à mão (sem API da Meta, que exigiria app aprovado); a coluna `origem` já prevê `meta_api`.
- Lembretes de compromissos são gerados quando alguém abre as notificações ou, se o Worker de monitoramento estiver publicado, de hora em hora.
- Exclusão definitiva de cliente com dados: só pelo SQL Editor, com `set local app.exclusao_definitiva = 'sim'` (proteção contra exclusão acidental). Rotina de retenção (90 dias após o fim do contrato) é manual.
- Testes de navegador rodados em Chromium; Firefox/Safari não testados automaticamente.
- Vídeos do Drive precisam estar como “Qualquer pessoa com o link → Leitor”.

## Regras para as próximas migrações

- O Supabase concede, por padrão, acesso de `anon` e `authenticated` a toda tabela nova. **Toda migração que criar tabela deve revogar esse acesso, ligar a RLS e criar as políticas**, como a migração da Fase 1 faz.
- Toda função `SECURITY DEFINER` com `set search_path = ''` e `revoke … from public, anon`.
- Todo teste de RLS novo entra em `tests/db/` e roda no CI (`npm run test:banco`).
- Renovação de sessão: mantenha o *Refresh token reuse interval* do Supabase no padrão (10 s). Ele evita que duas abas renovando ao mesmo tempo derrubem a sessão.
