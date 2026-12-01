import type { Attendee, Category, EventSettings, InterestId, Juror, Startup } from './types';

/** Conteúdo inicial do modo demonstração (espelha supabase/seed.sql e o banco). */
export const SEED_SETTINGS: EventSettings = {
  name: 'Demo Day 2026.2',
  tagline: 'Acompanhe a ordem dos pitchs, avalie as startups e sinalize seu interesse.',
  voting_open: true,
};

export const SEED_CATEGORIES: Category[] = [
  { id: 'ss', name: 'Investment Round', position: 1, slots: 8 },
  { id: 'show', name: 'Showcase', position: 2, slots: 12 },
];

// Espelha o banco (dados puxados do portfolio; gerado por scripts/preview.py). Fotos e logos
// ficam de fora: a prévia publicada recebe as imagens por window.__DD_DEMO_IMAGES__; sem elas, iniciais.
export const SEED_STARTUPS: Startup[] = [
  {
    id: 'rodo-s', category_id: 'ss', position: 1, name: 'RODO-S', logo_url: null, stand: null,
    website_url: 'https://rodo-s.com/', instagram_url: 'https://www.instagram.com/rodo_s.app?igsh=MWg3YWp4NzZrbHRjaQ==',
    tagline: '',
    summary: 'A RODO-S é uma plataforma de inteligência e controle de diesel para frotas de caminhões-cegonha. Ela centraliza dados de abastecimento e operação para identificar desvios de consumo.',
    founders: [
      { name: 'Davi Generoso', role: 'Founder' },
      { name: 'Luiz Eduardo Moura Ferraz', role: 'Co-founder' },
    ],
  },
  {
    id: 'drafted', category_id: 'ss', position: 2, name: 'Drafted', logo_url: null, stand: null,
    website_url: 'https://www.drafted.com.br', instagram_url: 'https://www.instagram.com/drafted.ag/',
    tagline: '',
    summary: 'A Drafted é uma Martech para a era da IA. Medimos como marcas são interpretadas por pessoas e máquinas e transformamos esses dados em estratégias de conteúdo, presença digital e creators.',
    founders: [
      { name: 'Isabela Ortunho Sliesoraitis', role: 'Founder' },
      { name: 'Hugo Teruel Mendes', role: 'Co-founder' },
    ],
  },
  {
    id: 'stac', category_id: 'ss', position: 3, name: 'Stac', logo_url: null, stand: null,
    website_url: 'https://www.trystac.com', instagram_url: 'https://www.instagram.com/trystac/',
    tagline: '',
    summary: 'Stac é uma empresa de infraestrutura de IA que faz gestão, treinamento e gerenciamento de modelos abertos para empresas.',
    founders: [
      { name: 'Diogo Chiapeta Garcia', role: 'Founder - CTO' },
      { name: 'Felipe Argolo Assis', role: 'Founder - CEO' },
    ],
  },
  {
    id: 'centra', category_id: 'ss', position: 4, name: 'Centra', logo_url: null, stand: null,
    website_url: 'https://www.centra.ia.br', instagram_url: 'https://www.instagram.com/centra.ed/',
    tagline: '',
    summary: 'Existe um ciclo silencioso nas escolas: o aluno é mudo e a escola, cega. A Centra mostra quais alunos merecem atenção, com recomendações psicopedagógicas. Hoje, em mais de 10 escolas.',
    founders: [
      { name: 'Felipe Calderan Gambarini', role: 'Co-founder' },
      { name: 'Pedro Lemos Negri', role: 'CTO' },
      { name: 'Pedro Pinheiros Costa', role: 'Co-founder' },
    ],
  },
  {
    id: 'trena', category_id: 'ss', position: 5, name: 'Trena', logo_url: null, stand: null,
    website_url: 'https://trenaenergia.com', instagram_url: 'https://www.instagram.com/trenaenergia/?utm_source=ig_web_button_share_sheet',
    tagline: '',
    summary: 'A Trena é um agente de IA que lê as contas de energia das empresas, corrige erros e cobranças indevidas, centraliza pagamentos e indica a melhor solução para cada unidade.',
    founders: [
      { name: 'Pedro Gouveia Santos', role: 'Founder' },
      { name: 'Victor Hanna Bertoncello Haddad', role: 'Sócio' },
    ],
  },
  {
    id: 'lits', category_id: 'ss', position: 6, name: 'LITS', logo_url: null, stand: null,
    website_url: 'https://www.lits.social/', instagram_url: 'https://www.instagram.com/lits.social/',
    tagline: '',
    summary: 'LITS é o clube digital de tênis: conecta jogadores por nível, organiza partidas, ranking e torneios, e dá às academias um sistema para gerir aulas, quadras e pagamentos.',
    founders: [
      { name: 'Arthur Watanabe Imanishi', role: 'Founder' },
    ],
  },
  {
    id: 'shark-studios', category_id: 'ss', position: 7, name: 'Shark Studios', logo_url: null, stand: null,
    website_url: 'https://naoeummapa.app', instagram_url: 'https://www.instagram.com/naoeummapa/',
    tagline: '',
    summary: 'A gente cria jogos onde as pessoas já estão: no Instagram. Você comenta sua cidade ou seu time e ganha seu lugar no jogo. Já são 387 mil pessoas em 40 dias, sem pagar anúncio.',
    founders: [
      { name: 'João Manoel Ammar de Carvalho', role: 'Founder' },
    ],
  },
  {
    id: 'dressy', category_id: 'ss', position: 8, name: 'Dressy', logo_url: null, stand: null,
    website_url: 'https://dressy.app.br', instagram_url: 'https://www.instagram.com/try.dressy/',
    tagline: '',
    summary: 'A Dressy é o Intelligent Autopilot para e-commerces de moda: torna a experiência de compra agêntica, do primeiro clique até a compra, e transforma dados sobre cada cliente em mais conversão pra loja.',
    founders: [
      { name: 'Gabriela Robatine', role: 'Founder' },
      { name: 'Izabela Varotti', role: 'Co-founder' },
    ],
  },
  {
    id: 'groselia', category_id: 'show', position: 1, name: 'Groselia', logo_url: null, stand: 7,
    website_url: 'https://groselia.com/en', instagram_url: 'https://www.instagram.com/trygroselia',
    tagline: '',
    summary: 'A Groselia é uma agência de conteúdo que usa IA e tecnologia própria para cuidar das redes sociais de empresas e marcas pessoais.',
    founders: [
      { name: 'Danilo Lopes Parmegiani', role: 'Founder' },
      { name: 'Pedro Critchi', role: 'Founder' },
    ],
  },
  {
    id: 'brinquedoteka', category_id: 'show', position: 2, name: 'Brinquedoteka', logo_url: null, stand: 10,
    website_url: null, instagram_url: null,
    tagline: '',
    summary: 'A Brinquedoteka é uma marca de experiências infantis com oficinas DIY para festas, eventos e famílias, onde as crianças brincam, aprendem e criam.',
    founders: [
      { name: 'Isadora Bertotti Gonçalves', role: 'Founder' },
      { name: 'João Victor Ziglio Setembre', role: 'CFO' },
    ],
  },
  {
    id: 'monttco', category_id: 'show', position: 3, name: 'MonttCO', logo_url: null, stand: 2,
    website_url: 'https://www.monttco.com', instagram_url: 'https://www.instagram.com/monttco/',
    tagline: '',
    summary: 'A MONTT CO. é uma marca de lifestyle e streetwear que une autenticidade, estilo e inovação. Criamos peças exclusivas, com identidade própria, para quem busca viver o lifestyle de viver a vida.',
    founders: [
      { name: 'Natalie Amaral Ferreira', role: 'CEO' },
      { name: 'Guilherme Braga Bijos Pinto', role: 'CTO' },
      { name: 'Jhonny Gondim Corrêa', role: 'CMO' },
      { name: 'Matheus Melo Abdelnur', role: 'CFO' },
    ],
  },
  {
    id: 'agrosaf-radar', category_id: 'show', position: 4, name: 'Agrosaf Radar', logo_url: null, stand: 9,
    website_url: 'https://agrosafradar.com.br/', instagram_url: 'https://www.instagram.com/agrosafradar/',
    tagline: '',
    summary: 'Vigilância por satélite para propriedades rurais: alertas de invasão, desmatamento e construção com prova documental, e análises de solo, crédito de carbono, conformidade ambiental e minérios.',
    founders: [
      { name: 'Valentino Arturo Crosara do Valle', role: 'Founder' },
    ],
  },
  {
    id: 'persint', category_id: 'show', position: 5, name: 'Persint', logo_url: null, stand: 6,
    website_url: 'https://persint.ai', instagram_url: 'https://www.instagram.com/persint.ai?bqrl=MWFhamg3Z2UwNWl5Zg==',
    tagline: '',
    summary: 'A Persint cria agentes de IA que conduzem a jornada do cliente em vendas, atendimento e relacionamento, integrados aos sistemas e às regras de cada empresa. A constante da experiência do cliente.',
    founders: [
      { name: 'Davi Moura Marson', role: 'Founder' },
      { name: 'Francisco Pigatto Monteiro', role: 'Founder' },
      { name: 'Italo Andrade', role: 'Founder/CTO' },
    ],
  },
  {
    id: 'nero-skincare-for-men', category_id: 'show', position: 6, name: 'Nero Skincare For Men', logo_url: null, stand: 8,
    website_url: 'https://www.neroformen.com', instagram_url: 'https://instagram.com/neroformenn',
    tagline: '',
    summary: '',
    founders: [
      { name: 'Lorenzo Dias', role: 'CEO' },
      { name: 'Sofia Brito Caribé da Costa Pinto', role: 'CMO' },
    ],
  },
  {
    id: 'mevo', category_id: 'show', position: 7, name: 'MEVO', logo_url: null, stand: 12,
    website_url: 'https://mevoia.com/?utm_source=ig&utm_medium=social&utm_content=link_in_bio', instagram_url: 'https://www.instagram.com/mevo.ia?utm_source=ig_web_button_share_sheet&dmpr=ZDNlZDc0MzIxNw==',
    tagline: '',
    summary: 'A Mevo é a ponte entre o corretor e a imobiliária, conectando os sistemas que ela já usa e ajudando o dono a estruturar e gerir toda a jornada do corretor, da atração à retenção, com IA.',
    founders: [
      { name: 'Martim Barcki Rocha Antunes', role: 'Founder' },
      { name: 'Henrique Wrobel Maffia Rezende', role: 'Co-founder' },
    ],
  },
  {
    id: 'odan-studio', category_id: 'show', position: 8, name: 'Odan Studio', logo_url: null, stand: 3,
    website_url: 'https://odanstudio.com', instagram_url: 'https://www.instagram.com/odanstudio/',
    tagline: '',
    summary: 'Estúdio de IP nativo de IA. Criamos e operamos personagens próprios para marcas: personagens que viram conteúdo, audiência e ativo. Em vez de alugar atenção, a marca constrói a dela.',
    founders: [
      { name: 'Letícia Guimarães de Oliveira Crnkovic', role: 'Founder' },
    ],
  },
  {
    id: 'how', category_id: 'show', position: 9, name: 'How', logo_url: null, stand: 5,
    website_url: 'https://www.wearehow.com.br', instagram_url: 'https://instagram.com/wearehow__',
    tagline: '',
    summary: 'Marca de bem-estar para novas gerações. A HOW to Recover é a única linha completa de recuperação para o dia e a noite, em sachê: hidratação, treino e sono, aprovada pela Anvisa.',
    founders: [
      { name: 'João Lucas Coutinho Ramos', role: 'CEO' },
      { name: 'Leonardo Ferreira Ceron', role: 'CEO' },
    ],
  },
  {
    id: 'vitra-energy', category_id: 'show', position: 10, name: 'Vitra Energy', logo_url: null, stand: 1,
    website_url: 'https://shopvitra.com.br/', instagram_url: 'https://www.instagram.com/heyvitra?igsi=MXA0bXBxbzR6aXVqMA%3D%3D&utm_source=qr',
    tagline: '',
    summary: 'A Vitra Energy é um energético natural e funcional para jovens que buscam energia, foco e vitalidade. Com cafeína natural e ingredientes funcionais, acompanha uma rotina ativa, saudável e dinâmica.',
    founders: [
      { name: 'Fernanda Knijnik', role: 'Founder' },
      { name: 'Florença Akel', role: 'CMO' },
    ],
  },
  {
    id: 'senia', category_id: 'show', position: 11, name: 'Senia', logo_url: null, stand: 11,
    website_url: 'https://usesenia.com', instagram_url: 'https://www.instagram.com/senia.saude/',
    tagline: '',
    summary: 'A Senia é a plataforma de IA que melhora a comunicação entre clínicas e pacientes no WhatsApp, Ligação e outros canais, gerando mais agendamentos e relacionamentos duradouros.',
    founders: [
      { name: 'Davi Fernandes Rizzo', role: 'Co-Founder' },
      { name: 'Eduardo Pacheco Kokis', role: 'Founder' },
    ],
  },
  {
    id: 'auro-financas', category_id: 'show', position: 12, name: 'Auro Finanças', logo_url: null, stand: 4,
    website_url: 'https://aurofinancas.com/', instagram_url: 'https://www.instagram.com/golden.financas/',
    tagline: '',
    summary: 'Investir é complicado e consultoria é cara. A Auro une IA e assessores humanos para tornar isso mais acessível: analisa sua carteira, envia alertas e ajuda você a decidir com clareza e simplicidade.',
    founders: [
      { name: 'Pedro de Melo Cruz Avena', role: 'Founder' },
      { name: 'Yuri Miyazaki', role: 'CEO' },
    ],
  },
];

// Banca do Investment Round, como no portfolio (demoday_juror, edição 2026.2). Fotos em public/demoday/2026-2/jurors.
const juror = (n: number, name: string, company: string, file: string, role = ''): Juror => ({
  id: 'juror-' + n,
  name,
  role,
  company,
  bio: '',
  photo_url: `/demoday/2026-2/jurors/${file}.jpg`,
  linkedin_url: null,
  position: n,
});

export const SEED_JURORS: Juror[] = [
  juror(1, 'Gabriela Lima', 'BTG boostlab', 'gabriela-lima'),
  juror(2, 'Marcelo Franco', 'Verve Capital', 'marcelo-franco'),
  juror(3, 'Pedro Teo', 'Norte Ventures', 'pedro-teo'),
  juror(4, 'Rodrigo Borges', 'domo.vc', 'rodrigo-borges'),
  juror(5, 'Vitória Bittar', 'Monashees', 'vitoria-bittar'),
  juror(6, 'Victoria Amato', 'Maya Capital', 'victoria-pacey-amato'),
];

// VITE_DEMO_ATTENDEES (e-mails separados por vírgula) libera mais gente numa prévia, sem pôr e-mails no código.
const extra = ((import.meta.env.VITE_DEMO_ATTENDEES as string | undefined) ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const SEED_ATTENDEES = [...new Set(['demo@lsb.edu.br', 'convidado@demoday.com', ...extra])];

/**
 * Respostas de exemplo do modo demonstração, para o painel não abrir vazio.
 * Pessoas e empresas fictícias (domínio example.com), marcadas como "Exemplo".
 */
export const SEED_EXAMPLE_PEOPLE: ({ email: string; name: string; company: string } & Partial<Attendee>)[] = [
  { email: 'ana.lima@example.com', name: 'Ana Lima (exemplo)', company: 'Fundo Exemplo Capital', job_title: 'Sócia', phone: '(11) 90000-0001', investor_profiles: ['vc'], link_network: 'no', link_capital_interest: false, profile_completed_at: '2026-11-30T12:00:00.000Z' },
  { email: 'bruno.reis@example.com', name: 'Bruno Reis (exemplo)', company: 'Anjo independente', job_title: 'Investidor', phone: '(11) 90000-0002', investor_profiles: ['angel', 'funds'], link_network: 'interested', link_capital_interest: true, profile_completed_at: '2026-11-30T12:00:00.000Z' },
  { email: 'carla.mota@example.com', name: 'Carla Mota (exemplo)', company: 'Varejo Exemplo S.A.' },
  { email: 'diego.prado@example.com', name: 'Diego Prado (exemplo)', company: 'Aceleradora Exemplo' },
  { email: 'elisa.nunes@example.com', name: 'Elisa Nunes (exemplo)', company: 'Escola Exemplo' },
  { email: 'fabio.souza@example.com', name: 'Fábio Souza (exemplo)', company: 'Corporate Exemplo' },
  { email: 'gabi.torres@example.com', name: 'Gabi Torres (exemplo)', company: 'Fundo Exemplo Capital' },
  { email: 'hugo.alves@example.com', name: 'Hugo Alves (exemplo)', company: 'Mentor independente', job_title: 'Consultor', phone: '(21) 90000-0003', investor_profiles: ['interested'], link_network: 'yes', link_capital_interest: true, profile_completed_at: '2026-11-30T12:00:00.000Z' },
];

/** [e-mail, startup, nota, interesses, minutos atrás, comentário?] */
export const SEED_EXAMPLE_RATINGS: [string, string, number | null, InterestId[], number, string?][] = [
  ['ana.lima@example.com', 'dressy', 5, ['invest', 'mentor'], 4, 'Tração forte para o estágio. Quero entender melhor o CAC.'],
  ['ana.lima@example.com', 'stac', 3, [], 18],
  ['ana.lima@example.com', 'drafted', 4, ['news'], 31, 'Pitch claro. Faltou falar de concorrência.'],
  ['bruno.reis@example.com', 'dressy', 4, ['invest'], 7],
  ['bruno.reis@example.com', 'drafted', 5, ['invest', 'biz'], 26],
  ['carla.mota@example.com', 'how', 5, ['biz', 'partner'], 9],
  ['carla.mota@example.com', 'dressy', 4, ['partner'], 22],
  ['diego.prado@example.com', 'trena', 4, ['mentor', 'partner'], 12],
  ['diego.prado@example.com', 'dressy', 3, ['news'], 35],
  ['elisa.nunes@example.com', 'lits', 5, ['biz', 'partner'], 15],
  ['elisa.nunes@example.com', 'odan-studio', null, ['news'], 40],
  ['fabio.souza@example.com', 'persint', 4, ['biz'], 11],
  ['fabio.souza@example.com', 'centra', 2, [], 28],
  ['gabi.torres@example.com', 'dressy', 5, ['invest'], 3],
  ['gabi.torres@example.com', 'lits', 4, ['invest', 'news'], 20],
  ['hugo.alves@example.com', 'dressy', 4, ['mentor'], 14],
  ['hugo.alves@example.com', 'shark-studios', 3, ['mentor', 'news'], 33],
];
