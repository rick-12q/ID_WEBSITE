// Modelos de prompt para gerar Brandbook e Diagnóstico ID com uma IA.
// As regras técnicas batem com o que o visualizador isolado aceita (ver src/visualizador/preparar.js).

const REGRAS_TECNICAS = `REGRAS TÉCNICAS (obrigatórias — o painel da ID depende delas para exibir o documento):
1. Entregue UM único arquivo HTML completo, começando em <!DOCTYPE html> e terminando em </html>. Nada antes ou depois.
2. Todo o CSS dentro de <style> no <head>. Não use frameworks externos (Bootstrap, Tailwind etc.).
3. NÃO use <script>, atributos on* (onclick, onload…), <iframe>, <form>, <object> ou <embed>. Scripts são removidos pela plataforma.
   Exceção já suportada: botões de copiar no formato onclick="copyHex(this)" com data-hex="#RRGGBB", ou
   onclick="copyCode('ID-DO-BLOCO', this)" apontando para um elemento com aquele id. Também pode usar data-copiar="texto a copiar".
4. Fontes: somente Google Fonts, via <link rel="stylesheet" href="https://fonts.googleapis.com/css2?...">.
5. Imagens: somente URLs https:// ou data:image (PNG, JPG, WebP, GIF). SVG inline é permitido; <use> só com href="#id-local".
6. Navegação interna com âncoras (href="#secao") e ids únicos. Links externos só com https://.
7. Responsivo de 360 px a 1440 px, sem rolagem horizontal. Contraste AA para textos.
8. Tamanho máximo: 1 MB.
9. Não invente dados. Onde faltar informação, deixe um marcador entre colchetes, como [PREENCHER: faturamento].`;

export const PROMPT_BRANDBOOK = `Você é diretor(a) de arte e estrategista de marca da ID Agência.

TAREFA
Criar o Brandbook da empresa descrita abaixo, em HTML, seguindo a MESMA estrutura editorial, navegação, organização visual e linguagem do "Brandbook ID" de referência (anexado/colado junto com este prompt). O documento de referência é da própria ID: use-o como molde de estrutura e qualidade, mas TODO o conteúdo, as cores, a tipografia e os exemplos devem ser da empresa cliente.

DADOS DA EMPRESA (fornecidos pela equipe da ID — use só o que está aqui)
- Nome: [NOME DA EMPRESA]
- Segmento e cidade: [SEGMENTO, CIDADE]
- Essência, propósito, missão, visão, valores: [TEXTO]
- Público-alvo: [TEXTO]
- Tom de voz: [TEXTO]
- Cores (HEX): principal [#RRGGBB], secundária [#RRGGBB], apoio [#RRGGBB…]
- Tipografia: títulos [FONTE DO GOOGLE FONTS], textos [FONTE DO GOOGLE FONTS]
- Logo: [URL https DA LOGO ou "usar apenas o nome em tipografia"]
- Observações da equipe: [TEXTO]

O QUE MANTER DO MODELO
- As seções na mesma ordem (capa, índice, essência, logo, cores, tipografia, elementos gráficos, tom de voz, aplicações, tokens/códigos), adaptando os títulos ao cliente.
- A paleta de cores em cartões clicáveis que copiam o HEX (onclick="copyHex(this)" com data-hex).
- O bloco de tokens CSS com botão "Copiar" (onclick="copyCode('css-tokens', this)").
- O elemento <div id="toast"></div> para o aviso "copiado".
- A navegação fixa por âncoras.

${REGRAS_TECNICAS}

ENTREGA
Responda somente com o código HTML completo, sem explicações.`;

export const PROMPT_DIAGNOSTICO = `Você é estrategista de marca da ID Agência.

TAREFA
Preencher o "Modelo Diagnóstico ID" (HTML anexado/colado junto com este prompt) para a empresa abaixo. Mantenha a estrutura, as classes CSS e a ordem das seções do modelo: capa, identificação do cliente, resumo executivo, diagnóstico da situação atual, pontos fortes, problemas identificados, oportunidades, posicionamento, público-alvo, comunicação, recomendações estratégicas, plano de ação e considerações finais.

PERSONALIZAÇÃO
- Troque as variáveis --cliente-1 e --cliente-2 no :root pelas cores do cliente: [#RRGGBB] e [#RRGGBB].
- Substitua todos os [COLCHETES] pelas informações abaixo. Pode adicionar ou remover cartões e linhas da tabela, mantendo as classes existentes.
- Se uma informação não foi fornecida, mantenha o marcador [PREENCHER: …]. Nunca invente números, depoimentos, concorrentes ou resultados.

INFORMAÇÕES DA EQUIPE DA ID
- Empresa, segmento, cidade, tempo de mercado, responsável: [TEXTO]
- Canais analisados e período: [TEXTO]
- Situação atual (evidências observadas): [TEXTO]
- Pontos fortes: [TEXTO]
- Problemas: [TEXTO]
- Oportunidades: [TEXTO]
- Posicionamento atual e proposto, diferencial, concorrentes de referência: [TEXTO]
- Público-alvo: [TEXTO]
- Comunicação (tom de voz, identidade visual, canais, conteúdo): [TEXTO]
- Recomendações em ordem de prioridade: [TEXTO]
- Plano de ação (ação, responsável, prazo, resultado esperado): [TEXTO]
- Considerações finais: [TEXTO]

${REGRAS_TECNICAS}

ENTREGA
Responda somente com o código HTML completo, sem explicações.`;
