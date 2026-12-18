const a=`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Diagnóstico ID · [NOME DA EMPRESA]</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Playfair+Display:ital,wght@0,400;1,400&display=swap" />
<!--
  MODELO DIAGNÓSTICO ID · v1
  Regras técnicas (não altere): um único arquivo HTML; sem <script>; sem iframes nem formulários;
  fontes só do Google Fonts; imagens só https:// ou data:. Botões de copiar: data-copiar="texto".
  Personalização: troque as variáveis --cliente-1 e --cliente-2 pelas cores do cliente.
  Nunca invente dados: cada [COLCHETE] é preenchido com informação fornecida pela equipe da ID.
-->
<style>
:root{
  --azul:#18334B; --noite:#0F2131; --verde:#566746; --floresta:#2B3524; --papel:#F7F6F2;
  --cliente-1:#18334B; /* cor principal do cliente */
  --cliente-2:#566746; /* cor secundária do cliente */
  --mudo:color-mix(in srgb,var(--noite) 66%,var(--papel));
  --fio:color-mix(in srgb,var(--noite) 12%,transparent);
  --titulo:'Playfair Display',Georgia,serif; --texto:'Montserrat',system-ui,sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--papel);color:var(--noite);font:400 16px/1.65 var(--texto);-webkit-font-smoothing:antialiased}
a{color:inherit}
.rotulo{display:block;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--verde)}
h1,h2,h3{font-family:var(--titulo);font-weight:400;letter-spacing:-.04em;color:var(--azul);line-height:1}
h2 em,h1 em{font-style:italic;color:var(--verde)}

/* Capa */
.capa{min-height:100vh;display:grid;grid-template-columns:7fr 5fr;background:var(--azul);color:var(--papel)}
.capa-texto{padding:clamp(32px,7vw,96px);display:flex;flex-direction:column;justify-content:space-between;gap:48px}
.capa-texto .rotulo{color:color-mix(in srgb,var(--papel) 70%,var(--verde))}
.capa h1{color:var(--papel);font-size:clamp(48px,8vw,112px);line-height:.9}
.capa h1 em{color:color-mix(in srgb,var(--papel) 75%,var(--verde))}
.capa-meta{display:grid;gap:6px;font-size:14px;color:color-mix(in srgb,var(--papel) 80%,var(--azul))}
.capa-cor{background:linear-gradient(160deg,var(--cliente-1),var(--cliente-2));position:relative}
.capa-cor::after{content:"";position:absolute;left:0;top:0;bottom:0;width:12px;background:var(--verde)}

/* Navegação */
.indice{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--papel) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--fio)}
.indice ol{display:flex;gap:4px;overflow-x:auto;list-style:none;padding:10px clamp(16px,4vw,48px);scrollbar-width:none;counter-reset:s}
.indice a{display:block;white-space:nowrap;padding:8px 12px;border-radius:999px;font-size:13px;font-weight:500;text-decoration:none;color:var(--mudo)}
.indice a:hover{background:color-mix(in srgb,var(--azul) 7%,transparent);color:var(--azul)}

/* Seções */
main{max-width:1120px;margin:0 auto;padding:0 clamp(20px,5vw,56px)}
section{padding:clamp(64px,10vw,120px) 0;border-bottom:1px solid var(--fio);scroll-margin-top:60px}
.sec-topo{display:grid;grid-template-columns:120px 1fr;gap:24px;align-items:start;margin-bottom:40px}
.sec-num{font-family:var(--titulo);font-size:64px;line-height:.8;color:var(--cliente-1);opacity:.9}
.sec-topo h2{font-size:clamp(36px,5vw,60px);margin-top:10px}
.lead{font-size:clamp(18px,2vw,22px);line-height:1.5;color:var(--azul);max-width:760px}
.texto p+p{margin-top:14px}
.texto{max-width:760px;color:color-mix(in srgb,var(--noite) 88%,var(--papel))}
.grade{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:32px}
.cartao{background:#fff;border:1px solid var(--fio);border-radius:16px;padding:24px;display:grid;gap:10px;align-content:start}
.cartao h3{font-size:24px}
.cartao p{font-size:14.5px;color:var(--mudo)}
.cartao.forte{border-top:4px solid var(--verde)}
.cartao.problema{border-top:4px solid #B4442F}
.cartao.oportunidade{border-top:4px solid var(--cliente-1)}
.ficha{display:grid;grid-template-columns:220px 1fr;gap:12px 24px;margin-top:24px}
.ficha dt{font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--verde);padding-top:3px}
.ficha dd{color:var(--azul);font-weight:500}
.destaque{background:var(--azul);color:var(--papel);border-radius:20px;padding:clamp(28px,5vw,56px);margin-top:32px}
.destaque h3{color:var(--papel);font-size:clamp(28px,3.5vw,40px)}
.destaque p{color:color-mix(in srgb,var(--papel) 82%,var(--azul));margin-top:12px;max-width:680px}
.persona{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:start}
.persona-inicial{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--cliente-1);color:#fff;font-family:var(--titulo);font-size:28px}
table{width:100%;border-collapse:collapse;margin-top:32px;font-size:14.5px}
th,td{text-align:left;padding:14px 16px;border-bottom:1px solid var(--fio);vertical-align:top}
th{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--verde);font-weight:600}
td strong{color:var(--azul)}
.prazo{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:color-mix(in srgb,var(--verde) 14%,var(--papel));color:var(--floresta)}
.fim{background:var(--noite);color:var(--papel);text-align:center;padding:clamp(72px,12vw,140px) 24px}
.fim h2{color:var(--papel);font-size:clamp(40px,6vw,72px)}
.fim p{color:color-mix(in srgb,var(--papel) 75%,var(--noite));margin:16px auto 0;max-width:560px}
.assinatura{margin-top:40px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:color-mix(in srgb,var(--papel) 60%,var(--verde))}
@media (max-width:760px){
  .capa{grid-template-columns:1fr}
  .capa-cor{min-height:120px}
  .sec-topo{grid-template-columns:1fr;gap:8px}
  .sec-num{font-size:44px}
  .ficha{grid-template-columns:1fr;gap:4px}
  .ficha dd{margin-bottom:12px}
  table,thead,tbody,tr,th,td{display:block}
  thead{display:none}
  tr{border-bottom:1px solid var(--fio);padding:12px 0}
  td{border:0;padding:4px 0}
}
@media print{.indice{display:none}section{break-inside:avoid}}
</style>
</head>
<body>

<header class="capa">
  <div class="capa-texto">
    <span class="rotulo">Diagnóstico ID · Estratégia de marca</span>
    <h1>[Nome da <em>empresa</em>]</h1>
    <div class="capa-meta">
      <span>Preparado pela ID Agência para [NOME DA EMPRESA]</span>
      <span>[MÊS] de [ANO] · Documento confidencial</span>
    </div>
  </div>
  <div class="capa-cor" aria-hidden="true"></div>
</header>

<nav class="indice" aria-label="Seções">
  <ol>
    <li><a href="#identificacao">Identificação</a></li>
    <li><a href="#resumo">Resumo</a></li>
    <li><a href="#situacao">Situação atual</a></li>
    <li><a href="#fortes">Pontos fortes</a></li>
    <li><a href="#problemas">Problemas</a></li>
    <li><a href="#oportunidades">Oportunidades</a></li>
    <li><a href="#posicionamento">Posicionamento</a></li>
    <li><a href="#publico">Público-alvo</a></li>
    <li><a href="#comunicacao">Comunicação</a></li>
    <li><a href="#recomendacoes">Recomendações</a></li>
    <li><a href="#plano">Plano de ação</a></li>
    <li><a href="#consideracoes">Considerações</a></li>
  </ol>
</nav>

<main>
  <section id="identificacao">
    <div class="sec-topo"><span class="sec-num">01</span><div><span class="rotulo">Identificação do cliente</span><h2>Quem é a <em>[empresa]</em>.</h2></div></div>
    <dl class="ficha">
      <dt>Empresa</dt><dd>[NOME DA EMPRESA]</dd>
      <dt>Segmento</dt><dd>[SEGMENTO]</dd>
      <dt>Cidade</dt><dd>[CIDADE/UF]</dd>
      <dt>Tempo de mercado</dt><dd>[TEMPO DE MERCADO]</dd>
      <dt>Responsável</dt><dd>[NOME E CARGO]</dd>
      <dt>Canais analisados</dt><dd>[EX.: INSTAGRAM, SITE, GOOGLE]</dd>
      <dt>Período da análise</dt><dd>[PERÍODO]</dd>
    </dl>
  </section>

  <section id="resumo">
    <div class="sec-topo"><span class="sec-num">02</span><div><span class="rotulo">Resumo executivo</span><h2>O essencial em <em>uma página</em>.</h2></div></div>
    <p class="lead">[SÍNTESE DO DIAGNÓSTICO EM 2 A 4 FRASES]</p>
    <div class="destaque">
      <span class="rotulo">Principal conclusão</span>
      <h3>[CONCLUSÃO CENTRAL]</h3>
      <p>[POR QUE ISSO IMPORTA PARA O NEGÓCIO]</p>
    </div>
  </section>

  <section id="situacao">
    <div class="sec-topo"><span class="sec-num">03</span><div><span class="rotulo">Diagnóstico da situação atual</span><h2>Onde a marca <em>está hoje</em>.</h2></div></div>
    <div class="texto"><p>[DESCRIÇÃO DA SITUAÇÃO ATUAL]</p><p>[EVIDÊNCIAS OBSERVADAS]</p></div>
  </section>

  <section id="fortes">
    <div class="sec-topo"><span class="sec-num">04</span><div><span class="rotulo">Pontos fortes</span><h2>O que já <em>funciona</em>.</h2></div></div>
    <div class="grade">
      <article class="cartao forte"><h3>[PONTO FORTE 1]</h3><p>[EXPLICAÇÃO]</p></article>
      <article class="cartao forte"><h3>[PONTO FORTE 2]</h3><p>[EXPLICAÇÃO]</p></article>
      <article class="cartao forte"><h3>[PONTO FORTE 3]</h3><p>[EXPLICAÇÃO]</p></article>
    </div>
  </section>

  <section id="problemas">
    <div class="sec-topo"><span class="sec-num">05</span><div><span class="rotulo">Problemas identificados</span><h2>O que está <em>travando</em>.</h2></div></div>
    <div class="grade">
      <article class="cartao problema"><h3>[PROBLEMA 1]</h3><p>[IMPACTO]</p></article>
      <article class="cartao problema"><h3>[PROBLEMA 2]</h3><p>[IMPACTO]</p></article>
      <article class="cartao problema"><h3>[PROBLEMA 3]</h3><p>[IMPACTO]</p></article>
    </div>
  </section>

  <section id="oportunidades">
    <div class="sec-topo"><span class="sec-num">06</span><div><span class="rotulo">Oportunidades</span><h2>Para onde dá para <em>crescer</em>.</h2></div></div>
    <div class="grade">
      <article class="cartao oportunidade"><h3>[OPORTUNIDADE 1]</h3><p>[COMO APROVEITAR]</p></article>
      <article class="cartao oportunidade"><h3>[OPORTUNIDADE 2]</h3><p>[COMO APROVEITAR]</p></article>
      <article class="cartao oportunidade"><h3>[OPORTUNIDADE 3]</h3><p>[COMO APROVEITAR]</p></article>
    </div>
  </section>

  <section id="posicionamento">
    <div class="sec-topo"><span class="sec-num">07</span><div><span class="rotulo">Posicionamento</span><h2>O lugar que a marca <em>ocupa</em>.</h2></div></div>
    <dl class="ficha">
      <dt>Posicionamento atual</dt><dd>[COMO A MARCA É PERCEBIDA HOJE]</dd>
      <dt>Posicionamento proposto</dt><dd>[ONDE A MARCA DEVE ESTAR]</dd>
      <dt>Diferencial</dt><dd>[DIFERENCIAL REAL]</dd>
      <dt>Concorrentes de referência</dt><dd>[CONCORRENTES CITADOS PELA EQUIPE]</dd>
    </dl>
  </section>

  <section id="publico">
    <div class="sec-topo"><span class="sec-num">08</span><div><span class="rotulo">Público-alvo</span><h2>Para quem a marca <em>fala</em>.</h2></div></div>
    <div class="grade">
      <article class="cartao"><div class="persona"><span class="persona-inicial">[A]</span><div><h3>[PERFIL 1]</h3><p>[DORES, DESEJOS E COMPORTAMENTO]</p></div></div></article>
      <article class="cartao"><div class="persona"><span class="persona-inicial">[B]</span><div><h3>[PERFIL 2]</h3><p>[DORES, DESEJOS E COMPORTAMENTO]</p></div></div></article>
    </div>
  </section>

  <section id="comunicacao">
    <div class="sec-topo"><span class="sec-num">09</span><div><span class="rotulo">Comunicação</span><h2>Como a marca <em>se expressa</em>.</h2></div></div>
    <dl class="ficha">
      <dt>Tom de voz</dt><dd>[TOM ATUAL E TOM RECOMENDADO]</dd>
      <dt>Identidade visual</dt><dd>[OBSERVAÇÕES]</dd>
      <dt>Canais</dt><dd>[OBSERVAÇÕES POR CANAL]</dd>
      <dt>Conteúdo</dt><dd>[PILARES E FORMATOS]</dd>
    </dl>
  </section>

  <section id="recomendacoes">
    <div class="sec-topo"><span class="sec-num">10</span><div><span class="rotulo">Recomendações estratégicas</span><h2>O que fazer, <em>em ordem</em>.</h2></div></div>
    <div class="grade">
      <article class="cartao"><span class="rotulo">Prioridade 1</span><h3>[RECOMENDAÇÃO]</h3><p>[JUSTIFICATIVA]</p></article>
      <article class="cartao"><span class="rotulo">Prioridade 2</span><h3>[RECOMENDAÇÃO]</h3><p>[JUSTIFICATIVA]</p></article>
      <article class="cartao"><span class="rotulo">Prioridade 3</span><h3>[RECOMENDAÇÃO]</h3><p>[JUSTIFICATIVA]</p></article>
    </div>
  </section>

  <section id="plano">
    <div class="sec-topo"><span class="sec-num">11</span><div><span class="rotulo">Plano de ação</span><h2>Do diagnóstico à <em>prática</em>.</h2></div></div>
    <table>
      <thead><tr><th>Ação</th><th>Responsável</th><th>Prazo</th><th>Resultado esperado</th></tr></thead>
      <tbody>
        <tr><td><strong>[AÇÃO 1]</strong></td><td>[RESPONSÁVEL]</td><td><span class="prazo">[PRAZO]</span></td><td>[RESULTADO]</td></tr>
        <tr><td><strong>[AÇÃO 2]</strong></td><td>[RESPONSÁVEL]</td><td><span class="prazo">[PRAZO]</span></td><td>[RESULTADO]</td></tr>
        <tr><td><strong>[AÇÃO 3]</strong></td><td>[RESPONSÁVEL]</td><td><span class="prazo">[PRAZO]</span></td><td>[RESULTADO]</td></tr>
      </tbody>
    </table>
  </section>

  <section id="consideracoes">
    <div class="sec-topo"><span class="sec-num">12</span><div><span class="rotulo">Considerações finais</span><h2>Próximos <em>passos</em>.</h2></div></div>
    <div class="texto"><p>[CONSIDERAÇÕES FINAIS]</p></div>
  </section>
</main>

<footer class="fim">
  <h2>Identidade é <em>estratégia</em>.</h2>
  <p>Diagnóstico preparado pela ID Agência para [NOME DA EMPRESA].</p>
  <div class="assinatura">ID Agência · Posicionamento de marca</div>
</footer>

</body>
</html>
`;export{a as default};
