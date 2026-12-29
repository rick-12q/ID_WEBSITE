// Todo o texto do site mora aqui.
// Nos títulos, *asteriscos* marcam o trecho em itálico verde do brandbook: um por título, nunca o título inteiro.

export const contato = {
  whatsapp: '5515992463732', // DDI + DDD + número, só dígitos
  whatsappTexto: '(15) 99246-3732',
  instagram: 'somosid_',
  cidade: 'Sorocaba, SP',
};

export const linkInstagram = `https://instagram.com/${contato.instagram}`;
export const linkWhatsApp = (mensagem = 'Oi, ID! Vim pelo site e quero conversar com vocês.') =>
  `https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(mensagem)}`;

export const hero = {
  titulo: 'A gente *entende* o seu negócio antes de postar.',
  subtitulo: 'Social media e audiovisual em Sorocaba. Algumas horinhas para um mês inteiro de conteúdo.',
  cta: 'Conversar no WhatsApp',
  ctaSecundario: 'Ver serviços',
};

export const inicio = {
  titulo: 'A gente *estuda* negócios para falar de negócios.',
  texto:
    'A ID é uma agência de social media e audiovisual fundada pela Isa e pela Duda. Primeiro a gente entende como a sua empresa funciona, quem compra de você e onde você quer chegar. Depois, leva essa essência para as redes.',
};

// Bloco final de todas as páginas
export const fecho = {
  titulo: 'Vamos *conversar?*',
  texto: 'Conte o seu momento. A gente indica o plano que faz sentido para você.',
};

export const publico = {
  titulo: 'Para quem é dono do *próprio* negócio.',
  texto:
    'Para negócios que querem marcar presença nas redes, mas não têm tempo para cuidar de tudo.',
  segmentosTitulo: 'E aí, com o que você *se identifica?*',
  // "segmento" é a opção que já chega marcada no formulário de contato
  segmentos: [
    { nome: 'Médicos', segmento: 'Saúde' },
    { nome: 'Escolas', segmento: 'Educação' },
    { nome: 'Negócios de arquitetura', segmento: 'Arquitetura' },
    { nome: 'Lojas', segmento: 'Loja' },
    { nome: 'Marcas próprias', segmento: 'Marca própria' },
  ],
};

export const servicos = {
  titulo: 'Tudo começa por *entender* o seu negócio.',
  texto: 'Escolha o que mais parece com você e a gente mostra o serviço certo.',
  // Atalhos: cada frase abre um serviço da lista (pelo nome)
  atalhos: [
    { frase: 'Quero delegar tudo', servico: 'Social Media 360' },
    { frase: 'Já tenho equipe de marketing', servico: 'Social Media' },
    { frase: 'Quero gravar por conta própria', servico: 'Consultoria ID' },
    { frase: 'Vou fazer um evento', servico: 'Storymaker' },
    { frase: 'Preciso de um site', servico: 'Construção de sites' },
  ],
  lista: [
    {
      nome: 'Social Media 360',
      texto: 'Para delegar tudo. Planejamento, roteiro, gravação, edição, design e publicação. Você só aprova.',
    },
    {
      nome: 'Social Media',
      texto: 'Para quem já tem equipe. A gente faz cronograma e copies, aprova as peças e programa os posts.',
    },
    {
      nome: 'Consultoria ID',
      texto: 'Para gravar e postar por conta própria, com diagnóstico, roteiros e acompanhamento todo mês.',
    },
    {
      nome: 'Diagnóstico ID',
      texto: 'Uma análise completa do seu perfil e da sua marca: o que manter, o que mudar e por onde ir.',
      // Nota interna: o Diagnóstico avulso ainda está sendo estruturado. Mude para false para tirar do site.
      visivel: true,
    },
    { nome: 'Videomaker', texto: 'Captação, direção e edição de vídeos para redes sociais e eventos.' },
    { nome: 'Storymaker', texto: 'Cobertura em tempo real de eventos, ações e lançamentos.' },
    { nome: 'Identidade visual', texto: 'Identidades visuais e artes sob medida.' },
    {
      nome: 'Construção de sites',
      texto: 'Sites com a cara da sua marca: rápidos, bonitos no celular e pensados para transformar visita em conversa.',
    },
  ],
  nota: 'Quando faz sentido para a estratégia, integramos tráfego pago com parceiros especialistas.',
};

// Resumos da Home (cada bloco leva para a página completa)
export const inicioServicos = {
  titulo: 'O que a gente *faz*',
  texto: 'Do conteúdo do mês ao site da marca. Você escolhe o quanto quer delegar.',
  botao: 'Ver todos os serviços',
};

export const inicioJornada = {
  titulo: 'Como *funciona*',
  texto: 'Um caminho só, do primeiro contato à evolução da marca. Entender primeiro, comunicar depois.',
  // Resumo das 8 etapas da Jornada ID em 5 movimentos
  passos: [
    { nome: 'Conversa', texto: 'Entender o seu momento e indicar o plano certo.' },
    { nome: 'Imersão', texto: 'Onboarding e Diagnóstico ID do seu perfil e da sua marca.' },
    { nome: 'Estratégia', texto: 'Pilares, linha editorial e calendário ligados ao negócio.' },
    { nome: 'Execução', texto: 'Roteiro, gravação, edição e design. Nada vai ao ar sem o seu ok.' },
    { nome: 'Evolução', texto: 'Resultados todo mês e próximos passos juntos.' },
  ],
  botao: 'Ver a jornada completa',
};

export const inicioCases = {
  titulo: 'Cases com *resultado*',
  botao: 'Ver os cases',
};

export const jornada = {
  titulo: 'Jornada *ID*',
  texto: 'Todo projeto segue o mesmo caminho: entender o negócio primeiro e comunicar depois. São 8 etapas.',
  resumoTitulo: 'O caminho completo',
  fechamento: 'Fundação, clareza, estratégia, execução e autoridade. Uma camada de cada vez, de dentro para fora.',
  etapas: [
    { nome: 'Primeiro contato', texto: 'Uma conversa para entender o seu momento e indicar o plano certo.' },
    { nome: 'Onboarding', tempo: '1 dia', texto: 'Imersão no seu negócio, nos seus objetivos e em quem compra de você.' },
    { nome: 'Diagnóstico ID', tempo: '1 semana', texto: 'Como o seu perfil e a sua marca são vistos hoje.' },
    { nome: 'Planejamento', tempo: '2 semanas', texto: 'Pilares, linha editorial e calendário conectados ao negócio.' },
    { nome: 'Produção', tempo: 'Contínua', texto: 'Roteiros, gravação em poucas horas, edição e design.' },
    { nome: 'Aprovação', tempo: '2 dias', texto: 'Nada vai ao ar sem o seu ok.' },
    { nome: 'Alinhamento', tempo: 'Todo mês', texto: 'A gente olha os resultados com você e define os próximos passos.' },
    { nome: 'Evolução', tempo: 'A cada ciclo', texto: 'A sua marca fica mais clara, mais forte e mais lembrada.' },
  ],
};

// Nota interna: peçam autorização a cada cliente antes de usar marca e números.
// O contrato do Ápice tem cláusula de confidencialidade.
export const portfolio = {
  titulo: 'Cases com *resultado*',
  destaque: {
    antes: 2.7,
    depois: 30,
    legenda: 'contas alcançadas em 30 dias no perfil da própria ID. Antes eram 2,7 mil. Tudo orgânico.',
  },
  cases: [
    { cliente: 'Sala Sob Medida', segmento: 'Móveis planejados', texto: 'De perfil a portfólio humanizado. Hoje vende cada vez mais pelo Instagram.' },
    { cliente: 'Casa Lúmen', segmento: 'Iluminação', texto: 'Estruturação do perfil da Andreia Rocha.' },
    { cliente: 'Colégio Ápice', segmento: 'Educação', texto: 'Social media, captações e Storymaker.' },
    { cliente: 'Dra. Nathália Haddad', segmento: 'Saúde', texto: 'Videomaker e tráfego.' },
  ],
};

// Página Portfólio (o mesmo conteúdo do portfólio da ID no Canva).
// As mídias ficam em Fotos/05-Portfolio, uma pasta por bloco (veja Fotos/LEIA-ME.md).
export const portfolioPagina = {
  titulo: 'Portfólio *2026*',
  sobre:
    'A ID nasceu da ideia de que toda marca tem uma identidade única, mas nem sempre ela consegue comunicar isso da forma certa. Somos uma agência focada em posicionamento de marcas por meio de estratégia, conteúdo e audiovisual. Mais do que gerenciar redes sociais, ajudamos empresas e profissionais a construírem uma presença que reflita quem realmente são, fortalecendo percepção, autoridade e conexão com o público. Nosso objetivo é transformar negócios em marcas que sejam lembradas.',
  cabeca: {
    titulo: 'A cabeça de *tudo*',
    pessoas: [
      { nome: 'Duda Guimarães', instagram: '_duda_guimaraes', arquivo: 'duda' },
      { nome: 'Isabela Kozaka', instagram: 'isabelakozaka', arquivo: 'isa' },
    ],
  },
  redes: {
    titulo: 'Nós podemos direcionar a sua *marca!*',
    subtitulo: 'Gestão de redes sociais',
    texto:
      'Nossa gestão vai além das redes sociais. Trabalhamos o posicionamento da marca por meio de estratégia, conteúdo e audiovisual, alinhando comunicação, identidade e presença digital para gerar mais autoridade, conexão e reconhecimento.',
  },
  projetos: {
    titulo: '#Nossos *projetos*',
    // arquivo = logo em Fotos/05-Portfolio/logos (sem extensão). Sem arquivo, o nome aparece em letras.
    marcas: [
      { nome: 'De Volta à Essência' },
      { nome: 'Clínica Piacitelli', detalhe: 'Odontologia & Estética' },
      { nome: 'Duda Guimarães', arquivo: 'duda-guimaraes' },
      { nome: 'Faro', arquivo: 'faro' },
      { nome: 'Casa Lúmen', arquivo: 'casa-lumen' },
      { nome: 'Klasik', arquivo: 'klasik' },
    ],
  },
  design: {
    titulo: 'Design *gráfico*',
    texto:
      'Desenvolvemos materiais gráficos que fortalecem a identidade e a percepção da sua marca. Criamos posts, stories, apresentações, materiais institucionais e identidades visuais completas, com uma comunicação consistente, profissional e alinhada ao posicionamento do negócio.',
  },
  videomaker: {
    titulo: '*Video*maker',
    texto:
      'Produzimos conteúdos audiovisuais para redes sociais, eventos e ações de marca. Fazemos a captação, a direção e a edição, transformando momentos, projetos e histórias em vídeos que fortalecem a presença da marca e geram conexão com o público.',
  },
  storymaker: {
    titulo: 'Real time *storymaker*',
    texto:
      'O StoryMaker é a cobertura de conteúdo em tempo real. Acompanhamos eventos, ações e lançamentos, registrando e publicando stories estratégicos durante toda a experiência, e entregamos um vídeo resumo com os melhores momentos.',
  },
  resultados: {
    titulo: 'Ótimos *resultados*',
    perfis: ['crismartyama', 'andreiarocha_ar'],
  },
  frase: { texto: 'A criatividade é a arte de conectar *ideias.*', autor: 'Steve Jobs' },
};

export const sobre = {
  titulo: 'Duas letras, duas *pessoas,*',
  // Fecha o título, seguido da assinatura "Identidade" desenhada (a mesma do rodapé)
  tituloFim: 'mas uma',
  historia: [
    'A ID nasceu de duas pessoas que se completam: o ponto forte de uma é exatamente o que a outra precisa.',
    'O nome junta as iniciais e carrega o significado de Identidade.',
  ],
  sociasTitulo: '*Prazer,* Isa e Duda',
  // Fotos: coloque os arquivos isa.jpg e duda.jpg em src/assets/fotos. Elas entram sozinhas no site.
  socias: [
    {
      letra: 'I',
      arquivo: 'isa',
      apelido: 'Isa',
      nome: 'Isabela Kozaka',
      bio: 'Trabalha desde os 15 anos. Passou por atendimento e vendas, aprendeu design sozinha e já abriu a própria empresa.',
    },
    {
      letra: 'd',
      // O botão mostra "D de Duda" (maiúsculo); a letra do logo continua sendo o "d"
      rotulo: 'D',
      arquivo: 'duda',
      apelido: 'Duda',
      nome: 'Maria Eduarda Guimarães',
      bio: 'Publicitária quase formada e perfeccionista com branding. É a estrategista que arquiteta tudo antes de acontecer.',
    },
  ],
  crencasTitulo: 'No que a gente *acredita*',
  crencas: [
    { nome: 'Negócio primeiro', texto: 'A gente estuda a empresa antes de falar dela.' },
    { nome: 'A voz é do cliente', texto: 'A gente escuta, acolhe e personaliza.' },
    { nome: 'A gente vende tempo', texto: 'Você aprova, e o resto é com a gente.' },
    { nome: 'Intenção em tudo', texto: 'Nada é postado por postar.' },
    { nome: 'Verdade sempre', texto: 'Relação próxima, transparente e parceira.' },
  ],
};

// Só depoimentos reais. Aparecem na página de Cases quando houver pelo menos um item.
// Formato: { texto: '...', nome: 'Bia', empresa: 'Sala Sob Medida', video: '/videos/bia.mp4' (opcional) }
export const depoimentos = [];

export const formulario = {
  titulo: 'E aí, *bora?*',
  texto: 'Chame direto no WhatsApp ou no Instagram. Se preferir, preencha os campos e a mensagem já chega pronta.',
  intro: 'Conte o seu momento',
  segmentos: ['Saúde', 'Educação', 'Arquitetura', 'Loja', 'Marca própria', 'Outro'],
  // Filtro interno de qualificação: não expor o critério no texto público.
  faturamento: ['Até R$ 50 mil por mês', 'De R$ 50 mil a R$ 100 mil por mês', 'De R$ 100 mil a R$ 300 mil por mês', 'Acima de R$ 300 mil por mês'],
  objetivos: [
    { valor: 'delegar', label: 'Delegar tudo' },
    { valor: 'consultoria', label: 'Consultoria' },
    { valor: 'evento', label: 'Evento' },
  ],
  botao: 'Enviar pelo WhatsApp',
};
