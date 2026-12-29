# Fotos do site ID

**Todas as imagens editáveis ficam nesta pasta.** Para trocar uma foto, substitua o arquivo mantendo exatamente o mesmo nome e extensão (ou atualize o nome no componente indicado abaixo). Não é necessário alterar o CSS.

## 01-Inicio

### desktop
Fotos do carrossel principal da página inicial, em telas maiores que 699 px.
- `1-isa-e-duda.webp` — primeira foto do carrossel da Home.
- `2-duda.webp` — segunda foto do carrossel da Home.
- `3-isa.webp` — terceira foto do carrossel da Home.
- `4-equipe.webp` — quarta foto do carrossel da Home.

A ordem é numérica pelo nome do arquivo. O enquadramento vertical de cada foto é ajustado em `src/components/Hero.jsx`, no objeto `enquadramento`.

### celular
Versões verticais do mesmo carrossel, usadas automaticamente em telas de até 699 px.
- `1-isa-e-duda.webp` — primeira foto do carrossel mobile.
- `2-duda.webp` — segunda foto do carrossel mobile.
- `3-isa.webp` — terceira foto do carrossel mobile.

## 02-Equipe
Fotos usadas na Home e na página Sobre.
- `dupla.webp` — foto de Duda e Isa no bloco introdutório da página inicial.
- `isa.webp` — retrato da Isa na seção de apresentação das sócias.
- `duda.webp` — retrato da Duda na seção de apresentação das sócias.
- `equipe.webp` — foto da equipe no carrossel de bastidores da página Sobre.

## 03-Servicos
Imagens do carrossel na página Serviços. Cada nome corresponde ao serviço exibido:
- `social-media-360.webp` — Social Media 360.
- `social-media.webp` — Social Media.
- `consultoria-id.webp` — Consultoria ID.
- `diagnostico-id.webp` — Diagnóstico ID.
- `videomaker.webp` — Videomaker.
- `storymaker.webp` — Storymaker.
- `identidade-visual.webp` — Identidade visual.
- `construcao-de-sites.webp` — Construção de sites (enquanto não existir, aparece “Imagem em breve”).

## 04-Cases
Imagens na faixa animada de fundo da página Cases:
- `sala-sob-medida.svg` — Sala Sob Medida.
- `casa-lumen.svg` — Casa Lúmen.
- `colegio-apice.svg` — Colégio Ápice.
- `dra-nathalia-haddad.svg` — Dra. Nathália Haddad.

Os SVGs atuais são artes provisórias. Para usar uma foto real, substitua o SVG por JPG, PNG ou WEBP com o mesmo nome-base. O site identifica o arquivo automaticamente.

## Observação
A imagem de compartilhamento (prévia ao enviar o link) continua em `public/og.jpg`, pois é um arquivo público usado diretamente pelo HTML. O ícone da aba do navegador fica em `public/favicon.svg` e não é uma fotografia.


## 05-Portfolio
Mídias da página Portfólio. Basta soltar o arquivo na pasta certa: a ordem segue o nome do arquivo (use `1-`, `2-`… na frente) e a legenda vem do nome (`2-reels-sala-sob-medida.mp4` vira “reels sala sob medida”).
- `videos/` — vídeos `.mp4` ou `.webm` (verticais, até ~15 MB cada). Uma capa opcional com o mesmo nome em `.jpg`/`.webp`. Tocam sem som, em loop, só quando aparecem na tela. Enquanto a pasta estiver vazia, a vitrine mostra as fotos de Social Media 360, Storymaker e Videomaker.
- `logos/` — um arquivo por marca, com o nome indicado em `src/content.js` (`portfolioPagina.marcas`): `klasik.svg`, `faro.svg`, `de-volta-a-essencia.svg`, `proengcivil.svg`, `clinica-piacitelli.svg`. SVG ou PNG transparente. Sem arquivo, aparece o nome da marca.
- `paginas/` — posts, stories, apresentações e prints de sites (`.jpg`, `.png`, `.webp`). Enquanto estiver vazia, mostra as fotos de serviços.

As paletas de cor ficam em `src/content.js`, em `portfolioPagina.paletas` (nome da marca e as cores em hexadecimal).
