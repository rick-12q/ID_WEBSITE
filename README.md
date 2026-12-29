import pypandoc

readme = r'''# ID Agência Identidade

<p align="center">
  <img src="https://img.shields.io/badge/ID-Agência%20Identidade-18334B?style=for-the-badge">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white">
  <img src="https://img.shields.io/badge/Supabase-Database-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white">
  <img src="https://img.shields.io/badge/Cloudflare-Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white">
</p>

<p align="center">
  Site institucional e painel de relacionamento com clientes da <strong>ID Agência Identidade</strong>, agência de social media e audiovisual de Sorocaba.
</p>

---

## Sobre o projeto

O projeto reúne o site institucional da ID e uma área restrita para organizar o atendimento e a operação com clientes.

O site apresenta a agência, seus serviços, processo de trabalho, projetos e canais de contato. O painel foi desenvolvido para centralizar informações dos clientes, conteúdos, aprovações e atividades da equipe.

## Site institucional

O site apresenta a ID, seus serviços e a forma como a agência trabalha.

Páginas principais:

- **Home** — apresentação da agência.
- **Serviços** — soluções e planos oferecidos.
- **Como funciona** — etapas da Jornada ID.
- **Cases** — projetos e resultados.
- **Quem somos** — apresentação da Isa e da Duda.
- **Contato** — canais de atendimento.

## Painel de clientes

O painel é uma área de acesso restrito, separada do site público.

Entre os recursos previstos e desenvolvidos estão:

- acesso de administradores e clientes;
- cadastro e gerenciamento de clientes;
- dashboard com informações dos projetos;
- organização de demandas e cronogramas;
- apresentação de brandbook e diagnóstico estratégico;
- calendário e planejamento de conteúdo;
- visualização e aprovação de materiais;
- comentários e solicitações de alteração;
- acompanhamento de notificações e atividades.

O acesso ao painel é feito pela rota `/painel/`. As operações protegidas utilizam a API do projeto e as políticas de acesso configuradas no banco de dados.

## Tecnologias

| Área | Tecnologias |
|---|---|
| Interface | React 18, React Router, JavaScript |
| Build | Vite 6 |
| Componentes e ícones | Lucide React |
| Processamento de arquivos | PDF.js, Mammoth, jsPDF |
| Backend e API | Cloudflare Pages Functions |
| Banco de dados e autenticação | Supabase |
| Testes | Vitest, jsdom |
| Hospedagem | GitHub Pages e Cloudflare Pages |

## Estrutura do repositório

```text
ID_WEBSITE/
├── .github/
│   └── workflows/             # Automação e publicação
├── CLOUDFLARE_PAINEL.md       # Guia de configuração do painel
├── README.md
└── site_ID-AGENCIA-main/
    ├── Fotos/                 # Imagens e materiais do site
    ├── docs/                  # Documentação complementar
    ├── functions/             # API com Cloudflare Pages Functions
    ├── painel/                # Entrada da aplicação do painel
    ├── public/                # Arquivos públicos
    ├── scripts/               # Scripts auxiliares e de banco
    ├── servidor/              # Autenticação, sessão e regras de acesso
    ├── src/
    │   ├── components/
    │   ├── painel/
    │   ├── styles/
    │   ├── visualizador/
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── routes.js
    ├── supabase/
    │   └── migrations/        # Estrutura e evolução do banco
    ├── tests/
    │   ├── db/
    │   ├── e2e/
    │   ├── integracao/
    │   ├── suporte/
    │   └── unit/
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Executar localmente

É necessário ter Node.js e npm instalados.

No terminal, entre na pasta da aplicação:

```powershell
cd site_ID-AGENCIA-main
```

Instale as dependências:

```powershell
npm install
```

Inicie o ambiente de desenvolvimento:

```powershell
npm run dev
```

O Vite exibirá no terminal o endereço local para acessar o site.

### Comandos disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o ambiente de desenvolvimento |
| `npm run build` | Gera o build padrão do site |
| `npm run build:cloudflare` | Gera o build para Cloudflare Pages |
| `npm run preview` | Executa uma prévia do build |
| `npm test` | Executa os testes automatizados |
| `npm run test:banco` | Executa os testes de banco de dados |
| `npm run test:integracao` | Executa os testes de integração |

## Banco de dados e variáveis de ambiente

O projeto utiliza Supabase para persistência de dados e recursos de autenticação. As migrações ficam em:

```text
site_ID-AGENCIA-main/supabase/migrations/
```

Para desenvolvimento local, use os arquivos de exemplo como referência:

- `.env.example`
- `.dev.vars.example`

Crie os arquivos locais correspondentes e preencha os valores do seu ambiente. Não compartilhe nem envie chaves privadas, senhas ou segredos para o Git.

As variáveis necessárias para publicar o painel e configurar o Supabase estão descritas em [`CLOUDFLARE_PAINEL.md`](CLOUDFLARE_PAINEL.md).

## Publicação

O projeto utiliza dois destinos de publicação:

| Parte | Plataforma |
|---|---|
| Site institucional | GitHub Pages |
| Painel e API | Cloudflare Pages |

O site institucional mantém seu fluxo de publicação independente. O painel utiliza o build específico `npm run build:cloudflare`, com as Pages Functions incluídas no deploy.

Consulte [`CLOUDFLARE_PAINEL.md`](CLOUDFLARE_PAINEL.md) para as etapas de configuração, variáveis e publicação do painel.

## Identidade visual

| Elemento | Cor |
|---|---|
| Azul | `#18334B` |
| Verde | `#566746` |
| Off-white | `#F7F6F2` |

## Autoria

**Desenvolvimento:** Luiz Henrique Corrêa Monteiro

**Cliente:** ID Agência Identidade  
**Instagram:** [@somosid_](https://www.instagram.com/somosid_/)  
**Localização:** Sorocaba — SP

---

<p align="center">
  <strong>ID Agência Identidade</strong><br>
  Social media, audiovisual e estratégia.
</p>
'''

output_path = "/mnt/data/README_ID_WEBSITE.md"
pypandoc.convert_text(
    readme,
    "md",
    format="md",
    outputfile=output_path,
    extra_args=["--standalone"]
)
print(output_path)
