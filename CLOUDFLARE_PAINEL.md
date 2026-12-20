# Publicar o painel da ID no Cloudflare Pages

Este guia publica o painel em um endereço separado `*.pages.dev`. O site institucional continua no GitHub Pages.

## Configuração do projeto

No painel da Cloudflare:

1. Entre em **Workers & Pages** e escolha criar uma aplicação **Pages**.
2. Conecte o GitHub e selecione `rick-12q/ID_WEBSITE`.
3. Use a branch de produção `main`.
4. Em **Root directory (advanced)**, informe `site_ID-AGENCIA-main`.
5. Escolha **None** como framework preset.
6. Configure:
   - Build command: `npm run build:cloudflare`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION=20`
7. Mantenha o plano **Free**. Não habilite Workers Paid, não adicione método de pagamento e não configure serviços pagos.
8. Salve e faça o primeiro deploy.

O projeto já possui uma compilação específica para Cloudflare. Ela inclui o site e o painel no mesmo deploy Cloudflare, enquanto o build normal do GitHub Pages continua publicando somente o site institucional.

As Cloudflare Pages Functions já estão na pasta `site_ID-AGENCIA-main/functions`; não é necessário criar um servidor separado.

## Variáveis e segredos

Configure em **Settings → Variables and Secrets** do projeto Pages. Cadastre os valores nos ambientes **Production** e **Preview** apenas quando for usar cada ambiente.

Variáveis/segredos de execução obrigatórios:

- `SUPABASE_URL`: URL base do projeto Supabase, no formato `https://SEU-PROJETO.supabase.co`. Não acrescente `/rest/v1/`.
- `SUPABASE_CHAVE_PUBLICAVEL`: chave publicável do Supabase (`sb_publishable_...`).
- `SUPABASE_CHAVE_SECRETA`: chave secreta do Supabase (`sb_secret_...`). Marque como Secret.
- `SESSAO_CHAVE`: segredo exclusivo de produção, Base64 de 32 bytes. Marque como Secret.

Turnstile (opcional; sem ele o login usa só a espera progressiva):

- `TURNSTILE_SITE_KEY`: chave pública do widget; variável comum de **Runtime** (não precisa recompilar).
- `TURNSTILE_SEGREDO`: chave secreta do widget; Secret de **Runtime**.

Só com as **duas** cadastradas o login passa a pedir a verificação a partir da 3ª falha. Com uma só (ou nenhuma), o painel não pede verificação nenhuma — ninguém fica travado.

Para gerar uma chave de sessão exclusiva de produção, execute localmente:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copie o resultado diretamente para o campo `SESSAO_CHAVE` no Cloudflare. Não coloque esse valor no GitHub, neste documento ou em mensagens. Não reutilize a chave de desenvolvimento local.

## Turnstile

Depois do primeiro deploy, copie o domínio `*.pages.dev` criado pela Cloudflare. Crie um widget Turnstile gratuito e autorize esse domínio. Cadastre a Site Key como `TURNSTILE_SITE_KEY` e o Secret Key como `TURNSTILE_SEGREDO`.

Não disponibilize o painel a clientes antes de configurar as variáveis, o Turnstile e validar o login/MFA.

## Endereços e separação

- Site institucional: continua no GitHub Pages, sem alteração de DNS.
- Painel: `https://SEU-PROJETO.pages.dev/painel/`.
- API: `https://SEU-PROJETO.pages.dev/api/...`.

O workflow `.github/workflows/deploy-pages.yml` do GitHub Pages não deve ser alterado para publicar o painel. O workflow de testes já executa `npm run build:cloudflare` para validar essa compilação.

## Segurança e custo

- Nunca faça commit de `.dev.vars`, chaves Supabase ou segredo de sessão.
- `.dev.vars` já está listado no `.gitignore`.
- Use somente o plano Cloudflare Free e o plano Supabase Free.
- Não habilite Workers Paid, recursos pagos, testes gratuitos com renovação, Billing ou upgrades.
- Antes de disponibilizar o painel, valide autenticação, cookie HTTPS, MFA dos administradores e isolamento dos dados por cliente.
