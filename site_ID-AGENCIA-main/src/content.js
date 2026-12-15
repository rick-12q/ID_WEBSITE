// Todo o texto do site mora aqui. Frases curtas: cada página cabe em uma tela.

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
  titulo: 'A gente entende o seu negócio antes de postar.',
  subtitulo: 'Social media e audiovisual em Sorocaba. Algumas horinhas para um mês inteiro de conteúdo.',
  cta: 'Conversar no WhatsApp',
  ctaSecundario: 'Ver serviços',
};

export const publico = {
  titulo: 'Para quem é dono do próprio negócio.',
  texto: 'Você já entrega excelência. Falta tempo para mostrar.',
  // "segmento" é a opção que já chega marcada no formulário de contato
  segmentos: [
    { nome: 'Médicos', segmento: 'Saúde' },
    { nome: 'Escolas', segmento: 'Educação' },
    { nome: 'Escritórios de arquitetura', segmento: 'Arquitetura' },
    { nome: 'Lojas', segmento: 'Loja' },
    { nome: 'Marcas próprias', segmento: 'Marca própria' },
  ],
};

export const servicos = {
  titulo: 'Tudo começa por entender o seu negócio.',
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
  ],
  nota: 'Quando faz sentido para a estratégia, integramos tráfego pago com parceiros especialistas.',
};

export const jornada = {
  titulo: 'Jornada ID',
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
  titulo: 'Cases com resultado',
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
  design: {
    titulo: 'Identidades visuais',
    itens: ['Klasik', 'Faro', 'De Volta à Essência', 'Proengcivil', 'Clínica Piacitelli'],
  },
};

export const sobre = {
  titulo: 'Duas letras, duas pessoas.',
  // Para usar foto: coloque o arquivo em public/fotos e preencha "foto" (ex.: 'fotos/isa.jpg')
  socias: [
    {
      letra: 'I',
      apelido: 'Isa',
      nome: 'Isabela Kozaka',
      foto: null,
      bio: 'Trabalha desde os 15 anos. Passou por atendimento e vendas, aprendeu design sozinha e já abriu a própria empresa.',
    },
    {
      letra: 'd',
      apelido: 'Duda',
      nome: 'Maria Eduarda Guimarães',
      foto: null,
      bio: 'Publicitária quase formada e perfeccionista com branding. É a estrategista que arquiteta tudo antes de acontecer.',
    },
  ],
  crencas: ['Negócio primeiro.', 'A voz é do cliente.', 'A gente vende tempo.', 'Intenção em tudo.', 'Verdade sempre.'],
};

// Só depoimentos reais. Aparecem na página de Cases quando houver pelo menos um item.
// Formato: { texto: '...', nome: 'Bia', empresa: 'Sala Sob Medida', video: '/videos/bia.mp4' (opcional) }
export const depoimentos = [];

export const formulario = {
  titulo: 'E aí, bora?',
  intro: 'Ou conte o seu momento',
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
