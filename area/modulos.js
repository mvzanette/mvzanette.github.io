// Catálogo da área restrita: módulos, grupos do menu, perfis de acesso e regras de permissão.
// As regras daqui só decidem o que aparece na tela; quem protege os dados é o banco (supabase/schema.sql),
// que aplica as mesmas regras. Para incluir um módulo novo: acrescente um item em MODULOS e crie a página.

const svg = (caminhos) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${caminhos}</svg>`;

// Profissional: as funções da engenharia e as finanças das empresas onde você trabalha. Pessoal: finanças
// pessoais (gastos e investimentos de cada pessoa), separadas do controle financeiro da engenharia.
export const GRUPOS = [
  { id: "cliente", titulo: "Seus serviços" },
  { id: "profissional", titulo: "Profissional" },
  { id: "pessoal", titulo: "Pessoal" },
  { id: "admin", titulo: "Administração" },
  { id: "conta", titulo: "Sua conta" },
];

// Módulos profissionais (dados da engenharia e das empresas): nunca ficam abertos para clientes
export const ENGENHARIA = ["art", "financeiro", "demandas", "empresas", "projetos"];
// Módulos que aparecem no painel gerencial
const DO_PAINEL = ["art", "financeiro", "demandas"];

export const MODULOS = [
  {
    id: "painel",
    grupo: "profissional",
    titulo: "Painel gerencial",
    descricao: "Indicadores de ARTs, financeiro e demandas, gráfico mensal e prazos da semana.",
    pagina: "painel.html",
    icone: svg('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
  },
  {
    id: "art",
    grupo: "profissional",
    titulo: "Controle de ART",
    descricao: "Prazos, alertas de vencimento, baixas e renovação das ARTs.",
    pagina: "art.html",
    icone: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>'),
  },
  {
    id: "financeiro",
    grupo: "profissional",
    titulo: "Controle financeiro",
    descricao: "Receitas e despesas da engenharia: valores a receber e em atraso, resumo mensal e exportação em planilha.",
    pagina: "financeiro.html",
    icone: svg('<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M2 10h20"/><path d="M6 15h4"/>'),
  },
  {
    // No menu e no início aparece uma entrada por empresa cadastrada (os nomes vêm do banco)
    id: "empresas",
    grupo: "profissional",
    titulo: "Finanças das empresas",
    descricao: "Valores com as empresas onde você trabalha: reembolsos, ARTs pagas por elas e o que falta receber.",
    pagina: "empresas.html",
    paginas: ["caixa.html"], // o caixa das empresas (adiantamentos, RDV e fichas de custo) é do mesmo módulo
    icone: svg('<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/><path d="M9 10h.01M15 10h.01M9 14h.01M15 14h.01"/>'),
  },
  {
    id: "demandas",
    grupo: "profissional",
    titulo: "Controle de demandas",
    descricao: "Solicitações de clientes, propostas, etapas, prazos e lembretes de cada serviço.",
    pagina: "demandas.html",
    icone: svg('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>'),
  },
  {
    // Base de clientes: aparece para quem tem o Controle de demandas ou o de ART
    id: "clientes",
    grupo: "profissional",
    titulo: "Clientes",
    descricao: "Cadastro dos clientes, com os e-mails de acesso ao portal, as solicitações, as ARTs acompanhadas e os arquivos.",
    pagina: "clientes.html",
    icone: svg('<path d="M3 21V5a2 2 0 0 1 2-2h8l6 6v12"/><circle cx="11" cy="12" r="2.5"/><path d="M7 18a4 4 0 0 1 8 0"/>'),
  },
  {
    // Material de projetos e treinamentos (Word, PDF, apresentações, fotos e links do Google Docs), por projeto
    id: "projetos",
    grupo: "profissional",
    titulo: "Projetos e Arquivos",
    descricao: "Documentos, PDFs, apresentações, fotos e links de cada projeto, organizados em pastas. Ex.: treinamento MAPS Caterpillar.",
    pagina: "projetos.html",
    paginas: ["auditoria.html"], // a Auditoria de Fragilidade fica dentro de Projetos e Arquivos (mesmo módulo)
    icone: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8M8 16h5"/>'),
  },
  // Portal do cliente: o que é dele (as demandas com o e-mail dele, os arquivos e as ARTs que ele acompanha)
  {
    id: "pedidos",
    grupo: "cliente",
    titulo: "Meus pedidos",
    descricao: "Acompanhe cada solicitação: proposta, aprovação, execução e conclusão.",
    pagina: "pedidos.html",
    portal: true,
    icone: svg('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>'),
  },
  {
    id: "arquivos",
    grupo: "cliente",
    titulo: "Arquivos e ARTs",
    descricao: "Baixe os laudos e documentos do seu serviço e veja o vencimento das ARTs que você acompanha.",
    pagina: "arquivos.html",
    portal: true,
    icone: svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>'),
  },
  {
    id: "financas",
    grupo: "pessoal",
    titulo: "Finanças pessoais",
    descricao: "Gastos do dia a dia, cartão e faturas e investimentos: o painel do projeto Financeiro, de cada pessoa.",
    pagina: "financas.html",
    icone: svg('<path d="M12 2v20"/><path d="M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'),
  },
  {
    id: "veiculos",
    grupo: "pessoal",
    titulo: "Manutenções",
    descricao: "Atividades periódicas de veículos, bike, filtro de água, casa e outros itens: planos por tempo, km ou horas, serviços, despesas e notas.",
    pagina: "veiculos.html",
    icone: svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
  },
  {
    id: "usuarios",
    grupo: "admin",
    titulo: "Usuários e permissões",
    descricao: "Cadastro de usuários, perfis de acesso, módulos liberados e histórico de acessos.",
    pagina: "usuarios.html",
    somenteAdm: true,
    icone: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18.5 14.5A6.5 6.5 0 0 1 21.5 20"/>'),
  },
  {
    id: "conta",
    grupo: "conta",
    titulo: "Minha conta",
    descricao: "Seus dados, troca de senha e seus últimos acessos.",
    pagina: "conta.html",
    todos: true,
    icone: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  },
];

// Módulos que o administrador libera no cadastro de cada pessoa (ele próprio acessa todos)
export const PERMISSOES = [
  { id: "art", titulo: "Controle de ART", detalhe: "Todas as ARTs, alertas e PDFs." },
  { id: "financeiro", titulo: "Controle financeiro", detalhe: "Todos os lançamentos de receitas e despesas da engenharia." },
  { id: "empresas", titulo: "Finanças das empresas", detalhe: "Lançamentos com as empresas cadastradas: reembolsos, ARTs pagas por elas e valores a receber." },
  { id: "demandas", titulo: "Controle de demandas", detalhe: "Todas as solicitações de clientes, propostas e prazos." },
  { id: "projetos", titulo: "Projetos e Arquivos", detalhe: "Todos os projetos e os arquivos e links guardados neles (material de treinamentos, apresentações, fotos)." },
  { id: "financas", titulo: "Finanças pessoais", detalhe: "Gastos, cartão e investimentos: o painel do projeto Financeiro da própria pessoa." },
  { id: "veiculos", titulo: "Manutenções", detalhe: "Os itens da própria pessoa (veículos, bike, filtro de água, casa...): planos de manutenção, leituras, serviços, despesas e notas, com avisos por e-mail." },
  { id: "pedidos", titulo: "Meus pedidos (portal do cliente)", detalhe: "As demandas com o e-mail da pessoa ou do cliente dela na base: etapas e recado." },
  { id: "arquivos", titulo: "Arquivos e ARTs (portal do cliente)", detalhe: "Os arquivos disponibilizados para a pessoa e as ARTs que o cliente dela acompanha." },
];

export const PAPEIS = {
  adm: {
    titulo: "Administrador",
    descricao: "Acesso total, inclusive usuários e permissões.",
    padrao: [],
  },
  pessoal: {
    titulo: "Pessoal",
    descricao: "Família e pessoas próximas. Recebe os módulos que você liberar.",
    padrao: ["financas"],
  },
  cliente: {
    titulo: "Cliente",
    descricao: "Clientes da engenharia. Nunca acessam os módulos profissionais.",
    padrao: ["pedidos", "arquivos"],
  },
};

export const SITUACOES = {
  ativo: "Ativo",
  aguardando: "Aguardando 1º acesso",
  pendente: "Aguardando liberação",
  inativo: "Inativo",
};

// Situação mostrada na tela: o cadastro ativo que ainda não entrou fica "aguardando 1º acesso"
export const situacaoDe = (p) => (p.situacao === "ativo" && !p.user_id ? "aguardando" : p.situacao);

export const moduloDaPagina = (pagina) => MODULOS.find((m) => m.pagina === pagina || (m.paginas || []).includes(pagina)) || null;

// Módulo que pode ser liberado para o papel (cliente nunca recebe módulo profissional)
export const liberavel = (papel, modulo) => papel !== "cliente" || !ENGENHARIA.includes(modulo);

export function pode(perfil, modulo) {
  if (!perfil || perfil.situacao !== "ativo") return false;
  const m = MODULOS.find((x) => x.id === modulo);
  if (m && m.todos) return true;
  // O portal do cliente só aparece para quem recebeu o módulo (o administrador não tem pedidos próprios)
  if (m && m.portal) return perfil.papel !== "adm" && (perfil.modulos || []).includes(modulo);
  if (perfil.papel === "adm") return true;
  if (m && m.somenteAdm) return false;
  if (modulo === "painel") return DO_PAINEL.some((e) => pode(perfil, e));
  if (modulo === "clientes") return ["demandas", "art"].some((e) => pode(perfil, e));
  return liberavel(perfil.papel, modulo) && (perfil.modulos || []).includes(modulo);
}

// Link do painel original no Claude, onde ficam o envio de faturas e os PDFs (só endereços https)
export const linkFinancas = (perfil) =>
  perfil && /^https:\/\/\S+$/.test(perfil.link_financas || "") ? perfil.link_financas : null;

// Tipos de tarefa pendente. Quem recebe cada um é escolhido em Usuários e permissões → Tarefas pendentes; sem escolha
// (perfil.tarefas vazio), a pessoa recebe as de todos os módulos liberados para ela.
export const TIPOS_TAREFA = [
  { id: "classificar", titulo: "Lançamentos a classificar", detalhe: "das faturas e gastos do próprio painel", modulo: "financas" },
  { id: "apagar", titulo: "Gastos a pagar vencidos", detalhe: "do próprio painel de finanças", modulo: "financas" },
  { id: "caixinhas", titulo: "Caixinhas atrasadas perto da data", detalhe: "faltam 3 meses ou menos e o saldo está abaixo do esperado", modulo: "financas" },
  { id: "arts", titulo: "ARTs que precisam de baixa ou ação", detalhe: "Controle de ART", modulo: "art" },
  { id: "demandas", titulo: "Demandas em andamento", detalhe: "Controle de demandas", modulo: "demandas" },
  { id: "caixa", titulo: "Documentos do caixa a aprovar", detalhe: "caixa das empresas", modulo: "empresas" },
  { id: "veiculos", titulo: "Manutenções: preventivas e leituras", detalhe: "vencidas, próximas e leituras de km/horas com mais de 3 meses", modulo: "veiculos" },
];

export function recebeTarefa(perfil, id) {
  const tipo = TIPOS_TAREFA.find((t) => t.id === id);
  if (!tipo || !perfil || !pode(perfil, tipo.modulo)) return false;
  return Array.isArray(perfil.tarefas) ? perfil.tarefas.includes(id) : true;
}
