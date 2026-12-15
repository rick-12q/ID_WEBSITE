// Todo o texto do site mora aqui.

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

export const inicio = {
  titulo: 'A gente estuda negócios para falar de negócios.',
  texto:
    'A ID é uma agência de social media e audiovisual fundada pela Isa e pela Duda. Primeiro a gente entende como a sua empresa funciona, quem compra de você e onde você quer chegar. Depois, leva essa essência para as redes.',
  guia: 'O que você quer saber?',
};

// Bloco final de todas as páginas
export const fecho = {
  titulo: 'Vamos conversar?',
  texto: 'Conte o seu momento. A gente indica o plano que faz sentido para você.',
};

export const publico = {
  titulo: 'Para quem é dono do próprio negócio.',
  texto:
    'A ID trabalha com empresários e empreendedores que já entregam excelência no que fazem e sabem que precisam estar nas redes, mas não têm tempo, estrutura ou jeito para produzir.',
  segmentosTitulo: 'Com quem a gente trabalha',
  // "segmento" é a opção que já chega marcada no formulário de contato
  segmentos: [
    {
      nome: 'Médicos',
      segmento: 'Saúde',
      texto: 'Você cuida dos pacientes. A gente traduz o que você sabe em conteúdo claro, com a sua voz.',
    },
    {
      nome: 'Escolas',
      segmento: 'Educação',
      texto: 'A rotina da escola já rende boas histórias. A gente capta, organiza e mostra para as famílias.',
    },
    {
      nome: 'Escritórios de arquitetura',
      segmento: 'Arquitetura',
      texto: 'O projeto pronto é só o final. A gente mostra também o olhar e as escolhas por trás dele.',
    },
    {
      nome: 'Lojas',
      segmento: 'Loja',
      texto: 'Produto bom precisa ser visto. A gente planeja os posts e cobre lançamentos e ações em tempo real.',
    },
    {
      nome: 'Marcas próprias',
      segmento: 'Marca própria',
      texto: 'Você criou algo seu. A gente ajuda a marca a ter cara, voz e constância nas redes.',
    },
  ],
  sinaisTitulo: 'A ID é para você se:',
  sinais: [
    'Você já entrega excelência no que faz.',
    'Sabe que precisa estar nas redes.',
    'Não tem tempo, estrutura ou jeito para produzir.',
    'Quer crescer com intenção, sem postar por postar.',
  ],
  diferencialTitulo: 'O que muda com a gente',
  diferencial: [
    'O posicionamento está em tudo o que a gente faz. Ele não é um serviço à parte, é o jeito ID de trabalhar. A gente escuta, entende o negócio e traduz isso em conteúdo com a sua voz.',
    'E a gente vende tempo: um mês inteiro de conteúdo sai de algumas horas de gravação.',
  ],
};

export const servicos = {
  titulo: 'Tudo começa por entender o seu negócio.',
  texto: 'Escolha o que mais parece com você e a gente mostra o serviço certo.',
  // Atalhos: cada frase abre um serviço da lista (pelo nome)
  atalhos: [
    { frase: 'Quero delegar tudo', servico: 'Social Media 360' },
    { frase: 'Já tenho equipe de marketing', servico: 'Social Media' },
    { frase: 'Quero gravar por conta própria', servico: 'Consultoria ID' },
    { frase: 'Vou fazer um evento', servico: 'Storymaker' },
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
  ],
  notaTitulo: 'E o tráfego pago?',
  nota: 'Quando faz sentido para a estratégia, integramos tráfego pago com parceiros especialistas.',
};

export const jornada = {
  titulo: 'Jornada ID',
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
  historia: [
    'A ID nasceu de duas pessoas que se completam: o ponto forte de uma é exatamente o que a outra precisa.',
    'O nome junta as iniciais, I e D, e a Duda deu o significado: Identidade. No logo, o I azul é da Isa e o d verde é da Duda.',
  ],
  sociasTitulo: 'Prazer, Isa e Duda',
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
      arquivo: 'duda',
      apelido: 'Duda',
      nome: 'Maria Eduarda Guimarães',
      bio: 'Publicitária quase formada e perfeccionista com branding. É a estrategista que arquiteta tudo antes de acontecer.',
    },
  ],
  crencasTitulo: 'No que a gente acredita',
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
  titulo: 'E aí, bora?',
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
