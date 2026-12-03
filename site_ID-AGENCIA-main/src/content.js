// Todo o texto do site mora aqui.
// Nos títulos, o trecho entre *asteriscos* sai em Playfair Italic (regra: um trecho por título).

export const contato = {
  // TODO: trocar pelo número real da ID (DDI + DDD + número, só dígitos)
  whatsapp: '5515999999999',
  instagram: 'somosid_',
  cidade: 'Sorocaba · SP',
};

export const nav = [
  { href: '#servicos', label: 'Serviços' },
  { href: '#jornada', label: 'Jornada ID' },
  { href: '#cases', label: 'Cases' },
  { href: '#sobre', label: 'Sobre' },
];

export const hero = {
  label: 'Agência Identidade · Sorocaba',
  titulo: 'A gente entende o seu negócio antes de *postar.*',
  subtitulo:
    'Somos a ID. A gente estuda o seu negócio, escreve, dirige, grava e entrega. Você aparece com a sua voz. Algumas horinhas para um mês inteiro.',
  cta: 'Quero conversar com a ID',
  ctaSecundario: 'Ver como funciona',
  assinatura: ['Estruturada.', 'Estratégica.', 'Intencional.'],
  foto: null, // ex.: '/fotos/isa-e-duda.jpg' (colocar o arquivo em public/fotos)
  legenda: 'Isa & Duda · Fundadoras',
  selo: 'Um mês de conteúdo · Algumas horas de gravação · ',
};

// §1 · Sobre a empresa
export const manifesto = {
  frase: 'A gente estuda negócios para falar de *negócios.*',
  apoio: 'Você aprova. O resto é com a gente.',
  quemSomos:
    'A ID é uma agência de social media e audiovisual de Sorocaba, fundada pela Isa e pela Duda. Primeiro a gente entende como a sua empresa funciona, quem compra de você e onde você quer chegar. Depois, leva essa essência para as redes.',
};

// §1 (diferencial) + §2 · Público-alvo
export const publico = {
  label: 'Para quem é',
  titulo: 'A ID é para quem é dono do próprio *negócio.*',
  texto:
    'São empresários e empreendedores que já entregam excelência no que fazem, sabem que precisam estar nas redes, mas não têm tempo, estrutura ou jeito para produzir.',
  segmentos: ['Médicos', 'Escolas', 'Escritórios de arquitetura', 'Lojas', 'Marcas próprias'],
  fecho: 'Que querem crescer com intenção.',
  diferencialLabel: 'Nosso diferencial',
  diferencial:
    'O posicionamento está em tudo o que a gente faz. Ele não é um serviço à parte, é o jeito ID de trabalhar. A gente escuta, entende o negócio e traduz isso em conteúdo com a sua voz.',
  tempo: 'E a gente vende *tempo*: um mês inteiro de conteúdo sai de algumas horas de gravação.',
};

// §4 · Serviços (texto do informacoes.txt)
export const servicos = {
  titulo: 'Todo serviço da ID começa no mesmo lugar: entender o seu negócio *de verdade.*',
  lista: [
    {
      nome: 'Social Media 360',
      paraQuem: 'Para quem quer delegar tudo',
      texto:
        'Gestão completa das suas redes. A gente cuida do planejamento, dos roteiros, da gravação, da edição, do design, das legendas e da publicação. Você só aprova.',
    },
    {
      nome: 'Social Media',
      paraQuem: 'Para quem já tem equipe de marketing',
      texto:
        'A gente faz o cronograma, as copies e os textos das artes, aprova o que a sua equipe produz e programa as postagens.',
    },
    {
      nome: 'Consultoria ID',
      paraQuem: 'Para quem quer gravar e postar por conta própria, com direção',
      texto:
        'A gente entrega diagnóstico, cronograma, roteiros, copies e roteiros de stories, e acompanha você todo mês.',
    },
    {
      nome: 'Diagnóstico ID',
      paraQuem: 'Análise completa',
      texto:
        'Uma análise completa do seu perfil e da sua marca. Mostra os pontos fortes, o que continuar, o que mudar, a linha editorial e o caminho até onde você quer chegar.',
      // Nota interna: o Diagnóstico avulso ainda está sendo estruturado. Mude para false para tirar do site.
      visivel: true,
    },
    {
      nome: 'Videomaker',
      paraQuem: 'Audiovisual',
      texto: 'Captação, direção e edição de vídeos para redes sociais e eventos.',
    },
    {
      nome: 'Storymaker',
      paraQuem: 'Tempo real',
      texto: 'Cobertura em tempo real de eventos, ações e lançamentos.',
    },
    {
      nome: 'Design e Identidade Visual',
      paraQuem: 'Design',
      texto: 'Identidades visuais e artes sob medida.',
    },
  ],
  // Vem do primeiro passo da Jornada ID (§5)
  ajuda: 'Uma conversa para entender o seu momento e indicar o plano que faz sentido.',
  nota:
    'Quando faz sentido para a estratégia do seu negócio, também integramos tráfego pago, em parceria com especialistas.',
};

// §5 · Nossa metodologia: Jornada ID
export const jornada = {
  label: 'Nossa metodologia',
  titulo: 'Jornada *ID*',
  abertura: 'Cada projeto segue o mesmo caminho: entender o negócio primeiro e comunicar depois.',
  etapas: [
    { nome: 'Primeiro contato', texto: 'Uma conversa para entender o seu momento e indicar o plano que faz sentido.' },
    { nome: 'Onboarding', tempo: '1 dia', texto: 'Uma imersão no seu negócio, nos seus objetivos e em quem compra de você.' },
    { nome: 'Diagnóstico ID', tempo: '1 semana', texto: 'Como o seu perfil e a sua marca estão sendo vistos hoje.' },
    { nome: 'Planejamento estratégico', tempo: '2 semanas', texto: 'Pilares, linha editorial e calendário conectados ao negócio.' },
    { nome: 'Produção', tempo: 'Contínua', texto: 'Roteiros, gravação em poucas horas, edição e design.' },
    { nome: 'Aprovação', tempo: '2 dias', texto: 'Nada vai ao ar sem o seu ok.' },
    { nome: 'Alinhamento mensal', texto: 'A gente olha os resultados com você e define os próximos passos.' },
    { nome: 'Evolução', tempo: 'A cada ciclo', texto: 'A sua marca fica mais clara, mais forte e mais lembrada.' },
  ],
  camadas: ['Fundação', 'Clareza', 'Estratégia', 'Execução', 'Autoridade'],
  fechamento: 'Uma camada de cada vez, de *dentro para fora.*',
};

// §6 · Portfólio. Formato: desafio → o que fizemos → resultado (campo vazio não aparece).
// Nota interna: peçam autorização a cada cliente antes de usar marca e números.
// O contrato do Ápice tem cláusula de confidencialidade.
export const portfolio = {
  label: 'Portfólio',
  titulo: 'Cases com *resultado*',
  destaque: {
    label: 'A própria ID',
    antes: '2,7 mil',
    depois: '+30 mil',
    legenda:
      'Em 30 dias postando com estratégia, o perfil foi de cerca de 2,7 mil para mais de 30 mil contas alcançadas, de forma orgânica.',
  },
  cases: [
    {
      cliente: 'Sala Sob Medida',
      segmento: 'Móveis planejados',
      tempo: 'Cliente há cerca de 2 anos',
      desafio: 'Transformar o perfil num portfólio humanizado.',
      feito: '', // TODO: preencher com o que a ID faz para a Sala Sob Medida
      resultado: 'Hoje a marca vende cada vez mais pelo Instagram.',
    },
    {
      cliente: 'Casa Lúmen · AR Iluminação',
      segmento: 'Iluminação',
      tempo: 'Cliente há cerca de 2 anos',
      desafio: '',
      feito: 'Estruturação do perfil da Andreia Rocha.',
      resultado: '', // TODO: entrar com as imagens do antes e depois que já estão na apresentação
    },
    {
      cliente: 'Colégio Ápice',
      segmento: 'Educação',
      tempo: '',
      desafio: '',
      feito: 'Social media, captações e Storymaker.',
      resultado: '',
    },
    {
      cliente: 'Dra. Nathália Haddad',
      segmento: 'Saúde',
      tempo: '',
      desafio: '',
      feito: 'Videomaker e tráfego.',
      resultado: '',
    },
  ],
  galerias: [
    {
      nome: 'Audiovisual',
      descricao: 'Reels, coberturas de eventos e Storymaker.',
      itens: ['Reels', 'Coberturas de eventos', 'Storymaker'],
    },
    {
      nome: 'Design e identidade visual',
      descricao: 'Identidades visuais criadas pela Isa.',
      itens: ['Klasik', 'Faro', 'De Volta à Essência', 'Proengcivil', 'Clínica Piacitelli'],
    },
  ],
};

export const sobre = {
  label: 'Sobre nós',
  titulo: 'Prazer, somos a *ID.*',
  historia: [
    'A ID nasceu de duas pessoas que se completam: o ponto forte de uma é exatamente o que a outra precisa.',
    'O nome veio de duas letras, I e D, e a Duda deu o significado: Identidade. O nosso logo conta essa história. O I azul é da Isa, o d verde é da Duda, e as duas se encontram numa marca só.',
  ],
  // Nota interna: usar as fotos novas da sessão com a Goeslens (coloque o caminho em "foto").
  socias: [
    {
      apelido: 'Isa',
      nome: 'Isabela Kozaka',
      cor: 'azul',
      foto: null,
      bio: 'Trabalha desde os 15 anos, passou por atendimento e vendas até chegar ao marketing, e aprendeu design sozinha. Antes da ID, abriu a própria empresa.',
    },
    {
      apelido: 'Duda',
      nome: 'Maria Eduarda Guimarães',
      cor: 'verde',
      foto: null,
      bio: 'Publicitária quase formada, com cursos de oratória e de social media. É perfeccionista quando o assunto é identidade e branding, e é a estrategista que arquiteta tudo antes de acontecer.',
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

// Só depoimentos reais. A seção aparece sozinha quando houver pelo menos um item.
// Formato: { texto: '...', nome: 'Bia', empresa: 'Sala Sob Medida', video: '/videos/bia.mp4' (opcional) }
export const depoimentos = [];

export const formulario = {
  label: 'Contato',
  titulo: 'E aí, *bora?*',
  texto:
    'Se você sente que o seu negócio pode ir além nas redes, vamos conversar. A gente quer entender o seu momento e pensar junto no que faz mais sentido para você.',
  segmentos: ['Saúde', 'Educação', 'Arquitetura', 'Loja', 'Marca própria', 'Outro'],
  // Filtro interno de qualificação: não expor o critério no texto público.
  faturamento: ['Até R$ 50 mil por mês', 'De R$ 50 mil a R$ 100 mil por mês', 'De R$ 100 mil a R$ 300 mil por mês', 'Acima de R$ 300 mil por mês'],
  objetivos: [
    { valor: 'delegar', label: 'Delegar tudo', detalhe: 'A ID assume, você aprova.' },
    { valor: 'consultoria', label: 'Consultoria', detalhe: 'Eu produzo, com direção.' },
    { valor: 'evento', label: 'Evento', detalhe: 'Vídeo ou Storymaker.' },
  ],
  botao: 'Quero conversar com a ID',
  aviso: 'Ao enviar, você continua a conversa com a gente no WhatsApp.',
};
