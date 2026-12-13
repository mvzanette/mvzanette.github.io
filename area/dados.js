// Login e armazenamento da área restrita: modo demonstração (navegador) ou Supabase (produção).
import { ENGENHARIA } from "./modulos.js";

const COLUNAS = [
  "id", "numero", "crea", "tipo", "forma", "contratante", "contratante_doc", "proprietario", "local",
  "endereco", "contrato", "valor", "taxa", "celebrado", "inicio", "fim", "registrada", "atividades",
  "tos", "observacao", "chave", "tipo_servico", "baixa_data", "baixa_motivo", "anterior_id", "pdf_path", "notas",
  "vinculo", "empresa_id", "acao", "arquivada_em", "taxa_paga",
  // Acompanhada por um cliente da base: aparece no portal dele e, com aviso_cliente, ele recebe o e-mail antes de vencer
  "cliente_id", "acompanhada", "aviso_cliente", "aviso_dias", "aviso_emails",
];

const somenteColunas = (art) => Object.fromEntries(COLUNAS.filter((c) => c in art).map((c) => [c, art[c] ?? null]));

const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

// ART com todas as colunas e com id: várias ARTs (novas e já cadastradas) gravam juntas sem apagar campos
const PADRAO_ART = { crea: "MG", atividades: [], tos: [], acompanhada: false, aviso_cliente: false, aviso_dias: 30, aviso_emails: [] };
const linhaArt = (art) => ({ ...Object.fromEntries(COLUNAS.map((c) => [c, art[c] ?? PADRAO_ART[c] ?? null])), id: art.id || novoId() });

// Demais tabelas da área restrita (financeiro e demandas): colunas gravadas e colunas numéricas
const TABELAS = {
  demandas: {
    colunas: ["id", "titulo", "cliente", "contato", "email", "telefone", "cidade", "uf", "servico", "origem", "etapa",
      "valor", "recebida_em", "proposta_em", "aprovada_em", "concluida_em", "prazo", "art_id", "observacao", "cliente_id", "nota_cliente"],
    numeros: ["valor"],
  },
  // Base de clientes (empresas e pessoas atendidas, com os e-mails de quem acompanha pelo site)
  clientes: {
    colunas: ["id", "nome", "documento", "emails", "telefone", "cidade", "uf", "observacao"],
    numeros: [],
  },
  // Arquivos disponibilizados para os clientes baixarem (o arquivo fica no armazenamento "clientes")
  arquivos_cliente: {
    colunas: ["id", "email", "cliente_id", "demanda_id", "nome", "descricao", "caminho", "tamanho", "tipo"],
    numeros: ["tamanho"],
  },
  lancamentos: {
    colunas: ["id", "tipo", "descricao", "categoria", "cliente", "valor", "competencia", "vencimento", "pago_em",
      "forma", "art_id", "demanda_id", "observacao", "empresa_id"],
    numeros: ["valor"],
  },
  // Caixa das empresas: entradas, despesas (RDV e fichas de custo), adiantamentos e devoluções de colaboradores
  caixa_movimentos: {
    colunas: ["id", "data", "tipo", "classificacao", "empresa_id", "valor", "descricao", "colaborador", "aprovado", "documento",
      "documento_nome", "detalhes", "observacao"],
    numeros: ["valor"],
  },
};

// Veículos pessoais (area/veiculos.html): o dono (perfil_id) de cada registro filho é sempre o do veículo (o banco confere)
TABELAS.veiculos = {
  colunas: ["id", "perfil_id", "nome", "tipo", "marca", "modelo", "ano", "placa", "chassi", "renavam", "combustivel", "medidor",
    "aquisicao", "observacao", "ativo", "compartilhado_com"],
  numeros: [],
};
TABELAS.veiculos_marcadores = { colunas: ["id", "perfil_id", "veiculo_id", "data", "km", "horas", "observacao"], numeros: ["km", "horas"] };
TABELAS.veiculos_planos = {
  colunas: ["id", "perfil_id", "veiculo_id", "nome", "intervalo_meses", "intervalo_km", "intervalo_horas", "aviso_dias", "aviso_km",
    "aviso_horas", "ultima_data", "ultima_km", "ultima_horas", "observacao", "ativo", "plano_manutencao_id", "acao", "primeira_meses",
    "primeira_km", "primeira_horas", "ordem", "adiada_para", "adiada_ref", "adiada_motivo", "adiada_em"],
  numeros: ["intervalo_meses", "intervalo_km", "intervalo_horas", "aviso_dias", "aviso_km", "aviso_horas", "ultima_km", "ultima_horas",
    "primeira_meses", "primeira_km", "primeira_horas", "ordem"],
};
// Planos de manutenção: o conjunto de atividades (veiculos_planos.plano_manutencao_id), simples ou detalhado
TABELAS.veiculos_planos_manutencao = {
  colunas: ["id", "perfil_id", "veiculo_id", "nome", "tipo", "contagem", "inicio_data", "inicio_km", "inicio_horas", "fonte", "observacao", "ativo"],
  numeros: ["inicio_km", "inicio_horas"],
};
TABELAS.veiculos_servicos = {
  colunas: ["id", "perfil_id", "veiculo_id", "data", "tipo", "categoria", "descricao", "km", "horas", "valor", "fornecedor", "nota",
    "planos", "itens", "observacao", "gasto_id"],
  numeros: ["km", "horas", "valor"],
};
TABELAS.veiculos_anexos = {
  colunas: ["id", "perfil_id", "veiculo_id", "servico_id", "nome", "descricao", "caminho", "tamanho", "tipo"],
  numeros: ["tamanho"],
};
// Tipo do arquivo anexado aos veículos pelo nome, quando o navegador não informa (o banco aceita PDF, fotos e XML da NF-e)
const TIPOS_ANEXO = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  heic: "image/heic", heif: "image/heif", xml: "application/xml" };
export const tipoAnexo = (arquivo) => {
  const ext = String(arquivo.name || "").split(".").pop().toLowerCase();
  return TIPOS_ANEXO[ext] || (Object.values(TIPOS_ANEXO).includes(arquivo.type) ? arquivo.type : arquivo.type === "text/xml" ? "application/xml" : null);
};

// Projetos e Arquivos (area/projetos.html): projetos (ex.: treinamento MAPS) e o material de cada um. Cada item é um
// arquivo guardado no espaço privado "projetos" (caminho) ou um link (Google Docs, Drive, YouTube...), numa pasta.
TABELAS.projetos = { colunas: ["id", "nome", "cliente", "descricao", "situacao"], numeros: [] };
TABELAS.projetos_arquivos = {
  colunas: ["id", "projeto_id", "pasta", "nome", "descricao", "origem", "caminho", "url", "tamanho", "tipo"],
  numeros: ["tamanho"],
};
// Auditoria de Fragilidade (area/auditoria.html): a auditoria (dados da visita e respostas dos checklists PT01/PT02 em
// "checklist") e as fragilidades encontradas, classificadas pelo método PT03 (o nível é calculado na tela).
TABELAS.auditorias = {
  colunas: ["id", "titulo", "cliente", "local", "operacoes", "avaliador1", "avaliador2", "data", "situacao", "observacao", "checklist"],
  numeros: [],
};
TABELAS.auditorias_fragilidades = {
  colunas: ["id", "auditoria_id", "numero", "tema_id", "titulo", "grupo", "operacoes", "estado", "fragilidade", "criticidade", "prazo",
    "atuacao", "sugestao", "referencias", "base_extra", "itens", "situacao", "responsavel", "prazo_data", "observacao"],
  numeros: ["numero"],
};
export const LIMITE_PROJETOS = 50 * 1024 * 1024; // o limite do espaço "projetos" no banco (o do plano gratuito do Supabase)

// Configuração do caixa das empresas: quais empresas, saldo inicial e o saldo informado da conta do caixa
const COLUNAS_CAIXA = ["empresas", "saldo_inicial", "data_inicial", "saldo_conta", "data_conta", "acerto"];
function limparConfigCaixa(c) {
  const n = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 100) / 100);
  const data = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? v : null);
  const linha = Object.fromEntries(COLUNAS_CAIXA.filter((k) => k in c).map((k) => [k, c[k]]));
  if ("empresas" in linha) linha.empresas = [...new Set((linha.empresas || []).filter(Boolean).map(String))];
  if ("saldo_inicial" in linha) linha.saldo_inicial = n(linha.saldo_inicial) ?? 0;
  if ("saldo_conta" in linha) linha.saldo_conta = n(linha.saldo_conta);
  for (const k of ["data_inicial", "data_conta"]) if (k in linha) linha[k] = data(linha[k]);
  if ("acerto" in linha) linha.acerto = linha.acerto && typeof linha.acerto === "object" ? linha.acerto : {};
  return linha;
}
const numerosCaixa = (c) => c && { ...c, saldo_inicial: Number(c.saldo_inicial) || 0, saldo_conta: c.saldo_conta == null ? null : Number(c.saldo_conta) };
// Nome guardado do documento do caixa: ano, um código e o nome original sem caracteres especiais
const caminhoDocumento = (nome) => `${new Date().getFullYear()}/${novoId().slice(0, 8)}-${String(nome || "documento").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]+/g, "_").slice(-120)}`;

const limpar = (nome, obj) => {
  const { colunas } = TABELAS[nome];
  return Object.fromEntries(colunas.filter((c) => c in obj).map((c) => [c, obj[c] === "" ? null : obj[c] ?? null]));
};
const numeros = (nome, obj) => {
  for (const c of TABELAS[nome].numeros) if (obj[c] != null) obj[c] = Number(obj[c]);
  return obj;
};

// Cadastro de usuários: o que o administrador grava (o resto o banco preenche a cada acesso)
const COLUNAS_PERFIL = ["email", "nome", "papel", "modulos", "situacao", "link_financas", "observacao", "casal_com", "tarefas"];
const TAREFAS_VALIDAS = ["classificar", "apagar", "arts", "demandas", "caixa", "caixinhas", "veiculos"];
const SEM_ADM = "É preciso manter pelo menos um administrador ativo.";
export const BANCO_DESATUALIZADO =
  "O banco de dados precisa ser atualizado: rode de novo o arquivo supabase/schema.sql no SQL Editor do Supabase.";

// Mesmas regras do banco: e-mail em minúsculas, link só https e cliente sem módulo de engenharia
function regrasPerfil(p) {
  const linha = Object.fromEntries(COLUNAS_PERFIL.filter((c) => c in p).map((c) => [c, p[c] === "" ? null : p[c] ?? null]));
  if ("email" in linha) linha.email = String(linha.email || "").trim().toLowerCase();
  if ("nome" in linha) linha.nome = linha.nome ? String(linha.nome).trim() || null : null;
  if ("link_financas" in linha) {
    linha.link_financas = linha.link_financas ? String(linha.link_financas).trim() || null : null;
    if (linha.link_financas && !/^https:\/\//.test(linha.link_financas)) throw new Error("O link do painel precisa começar com https://");
  }
  if (linha.modulos && linha.papel === "cliente") linha.modulos = linha.modulos.filter((m) => !ENGENHARIA.includes(m));
  // Tarefas pendentes escolhidas (null: todas as dos módulos liberados)
  if ("tarefas" in linha) linha.tarefas = Array.isArray(linha.tarefas) ? TAREFAS_VALIDAS.filter((t) => linha.tarefas.includes(t)) : null;
  // Finanças em casal: só entre perfis que não são clientes e nunca consigo mesmo
  if ("casal_com" in linha && (linha.papel === "cliente" || !linha.casal_com || linha.casal_com === p.id)) linha.casal_com = null;
  return linha;
}

// Texto opcional aparado e cortado no tamanho da coluna (vazio vira null)
const texto = (v, max) => String(v ?? "").trim().slice(0, max) || null;
const simNao = (v) => (v === true || v === false ? v : null);
const soCampos = (obj, campos) => Object.fromEntries(campos.filter((c) => c in obj).map((c) => [c, obj[c]]));
const hojeLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Conta de um lançamento das finanças pessoais: pessoal, engenharia (trabalho autônomo) ou uma empresa
// Conta (de quem é o dinheiro): pessoal, compartilhado do casal, engenharia, uma empresa, a outra pessoa do casal
// ou empresas unidas numa conta só (as duas últimas com o id)
const contaValida = (v) => (/^(pessoal|casal|engenharia|(empresa|pessoa|grupo):[0-9a-f-]{36})$/.test(String(v || "")) ? v : null);

// Data com ano de verdade: até 5 anos atrás ou 3 à frente (um ano digitado errado, como 2006, vira um mês perdido)
function exigirDataPlausivel(data, oque) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || ""))) throw new Error(`Informe a data ${oque}.`);
  const ano = Number(String(data).slice(0, 4)), agora = new Date().getFullYear();
  if (ano < agora - 5 || ano > agora + 3) throw new Error(`Confira o ano da data ${oque} (${String(data).slice(8, 10)}/${String(data).slice(5, 7)}/${ano}).`);
}

// Gasto lançado pelo site em Finanças pessoais: só as colunas da tabela, com tipos certos
const FORMAS_GASTO = ["cartao", "pix", "debito", "dinheiro", "outro"];
function limparGasto(g) {
  const forma = FORMAS_GASTO.includes(g.forma) ? g.forma : "outro";
  const valor = Math.round(Number(g.valor) * 100) / 100;
  if (!(valor > 0)) throw new Error("Informe um valor maior que zero.");
  if (!String(g.descricao || "").trim()) throw new Error("Informe a descrição do gasto.");
  exigirDataPlausivel(g.data, "do gasto");
  return {
    perfil_id: g.perfil_id,
    data: g.data,
    descricao: String(g.descricao).trim().slice(0, 120),
    valor,
    forma,
    parcelas: forma === "cartao" ? Math.min(48, Math.max(1, parseInt(g.parcelas, 10) || 1)) : 1,
    categoria: String(g.categoria || "").trim().slice(0, 60) || null,
    essencial: g.essencial === true || g.essencial === false ? g.essencial : null,
    observacao: String(g.observacao || "").trim().slice(0, 300) || null,
    subcategoria: texto(g.subcategoria, 60),
    conta: contaValida(g.conta),
    recorrente: texto(g.recorrente, 120), // pagamento recorrente que o gasto paga
    ...("partes" in g ? { partes: limparPartes(g.partes) } : {}),
    // Caixinha ligada: depósito nela (categoria Caixinhas) ou gasto pago com o dinheiro dela (nunca no cartão)
    ...("caixinha_id" in g ? { caixinha_id: forma === "cartao" ? null : idValido(g.caixinha_id) } : {}),
  };
}
const idValido = (v) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || "")) ? String(v) : null);
const centavos = (v) => Math.round(Number(v) * 100) / 100;
const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/;

// Degrau do plano de aportes: quem aporta (perfil), o destino, o valor por mês e o mês a partir do qual vale
function limparDegrau(d) {
  const valor = centavos(d.valor);
  if (!Number.isFinite(valor) || valor < 0) throw new Error("Informe o valor do aporte por mês (zero pausa os aportes nesse destino).");
  const destino = texto(d.destino, 80);
  if (!destino) throw new Error("Informe o destino do aporte (ex.: conta conjunta).");
  const mes = String(d.vigente_desde || "").slice(0, 7);
  if (!MES_VALIDO.test(mes)) throw new Error("Informe a partir de que mês o valor vale.");
  exigirDataPlausivel(`${mes}-01`, "de início");
  if (!idValido(d.perfil_id)) throw new Error("Escolha de quem é o aporte.");
  return { ...(d.id ? { id: d.id } : {}), perfil_id: d.perfil_id, destino, valor, vigente_desde: `${mes}-01` };
}
const numerosDegrau = (d) => ({ ...d, valor: Number(d.valor) });

// Caixinha de provisão: só as colunas da tabela, com tipos certos
function limparCaixinha(c) {
  const nome = texto(c.nome, 80);
  if (!nome) throw new Error("Informe o nome da caixinha.");
  const meta = centavos(c.meta);
  if (!(meta > 0)) throw new Error("Informe a meta (maior que zero).");
  const saldo = c.saldo == null || c.saldo === "" ? 0 : centavos(c.saldo);
  if (!Number.isFinite(saldo) || saldo < 0) throw new Error("O saldo não pode ser negativo.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(c.data_alvo || ""))) throw new Error("Informe a data alvo.");
  const ano = Number(c.data_alvo.slice(0, 4)), agora = new Date().getFullYear();
  if (ano < agora - 1 || ano > agora + 40) throw new Error("Confira o ano da data alvo.");
  const dono = c.dono === "casal" ? "casal" : "pessoal";
  const divisao = ["50/50", "renda", "fixo"].includes(c.divisao) ? c.divisao : "renda";
  const parte = divisao === "fixo" && c.parte != null && c.parte !== "" ? Math.min(100, Math.max(0, Number(c.parte))) : null;
  if (dono === "casal" && divisao === "fixo" && !Number.isFinite(parte)) throw new Error("Informe o percentual da divisão fixa.");
  const data = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? v : null);
  const mensal = c.aporte_mensal == null || c.aporte_mensal === "" ? null : centavos(c.aporte_mensal);
  if (mensal != null && (!Number.isFinite(mensal) || mensal < 0)) throw new Error("O aporte mensal não pode ser negativo.");
  // Aporte inicial de cada pessoa (só nas do casal): { perfil_id: valor }
  const aportes = {};
  if (dono === "casal" && c.aportes_iniciais && typeof c.aportes_iniciais === "object") {
    for (const [k, v] of Object.entries(c.aportes_iniciais)) {
      const n = centavos(v);
      if (!/^[0-9a-f-]{36}$/i.test(k) && !/^[\w-]{1,64}$/.test(k)) continue;
      if (!Number.isFinite(n) || n < 0) throw new Error("O aporte inicial não pode ser negativo.");
      if (n > 0) aportes[k] = n;
    }
  }
  return {
    ...(c.id ? { id: c.id } : {}),
    perfil_id: c.perfil_id,
    aporte_mensal: mensal > 0 ? mensal : null,
    aportes_iniciais: aportes,
    nome,
    dono,
    tipo: c.tipo === "recorrente" ? "recorrente" : "meta",
    meta,
    data_alvo: c.data_alvo,
    inicio: data(c.inicio) || hojeLocal(),
    saldo,
    saldo_em: data(c.saldo_em),
    divisao,
    parte: dono === "casal" ? parte : null,
    ativa: c.ativa !== false,
    saldo_atualizado: /^\d{4}-\d{2}-\d{2}T/.test(String(c.saldo_atualizado || "")) ? c.saldo_atualizado : null,
  };
}
const numerosCaixinha = (c) => ({ ...c, meta: Number(c.meta), saldo: Number(c.saldo), parte: c.parte == null ? null : Number(c.parte),
  aporte_mensal: c.aporte_mensal == null ? null : Number(c.aporte_mensal), aportes_iniciais: c.aportes_iniciais && typeof c.aportes_iniciais === "object" ? c.aportes_iniciais : {} });

// Banco conectado (Meu Pluggy): o código da conexão (item_id, um UUID) e um apelido opcional
function limparConexaoBanco(c) {
  const item = String(c.item_id || "").trim().toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(item)) throw new Error("Cole o código da conexão (itemId) como aparece no painel do Pluggy: 36 letras e números, com hífens.");
  return { ...(c.id ? { id: c.id } : {}), perfil_id: c.perfil_id, item_id: item, apelido: texto(c.apelido, 60) };
}
const CONEXAO_REPETIDA = "Essa conexão já está cadastrada (aqui ou no painel de outra pessoa).";
const numerosContaBanco = (c) => ({ ...c, saldo: c.saldo == null ? null : Number(c.saldo), limite: c.limite == null ? null : Number(c.limite),
  limite_disponivel: c.limite_disponivel == null ? null : Number(c.limite_disponivel) });
const numerosPosicaoBanco = (x) => ({ ...x, saldo: Number(x.saldo) });
const numerosMovimentoBanco = (m) => ({ ...m, valor: Number(m.valor), saldo_apos: m.saldo_apos == null ? null : Number(m.saldo_apos) });
// Extrato lido pelo site: os últimos 13 meses
const desdeMovimentos = () => { const d = new Date(); d.setMonth(d.getMonth() - 13); return d.toISOString().slice(0, 10); };

// Lançamento dividido em mais de uma categoria: [{ valor, categoria, subcategoria, conta }], de duas a oito partes
function limparPartes(lista) {
  if (!Array.isArray(lista) || lista.length < 2) return null;
  const ps = lista.slice(0, 8).map((p) => ({ valor: Math.round(Number(p && p.valor) * 100) / 100, categoria: texto(p && p.categoria, 60),
    subcategoria: texto(p && p.subcategoria, 60), conta: contaValida(p && p.conta) }));
  if (ps.some((p) => !(p.valor > 0) || !p.categoria)) throw new Error("Cada parte da divisão precisa de valor e categoria.");
  return ps;
}

// Entrada lançada pelo site: salário (holerite com bruto e descontos) ou outro recebimento
function limparEntrada(e) {
  const liquido = Math.round(Number(e.liquido) * 100) / 100;
  if (!(liquido > 0)) throw new Error("Informe o valor líquido (maior que zero).");
  if (!String(e.descricao || "").trim()) throw new Error("Informe a descrição da entrada.");
  exigirDataPlausivel(e.data, "da entrada");
  const salario = e.tipo === "salario";
  const bruto = salario && e.bruto != null && e.bruto !== "" ? Math.round(Number(e.bruto) * 100) / 100 : null;
  if (bruto != null && !(bruto >= 0)) throw new Error("Valor bruto inválido.");
  const descontos = salario ? (Array.isArray(e.descontos) ? e.descontos : [])
    .map((d) => ({ nome: texto(d && d.nome, 60), valor: Math.round(Number(d && d.valor) * 100) / 100 }))
    .filter((d) => d.nome && d.valor > 0).slice(0, 20) : [];
  return {
    perfil_id: e.perfil_id,
    data: e.data,
    tipo: salario ? "salario" : "outro",
    descricao: String(e.descricao).trim().slice(0, 120),
    bruto,
    descontos,
    liquido,
    conta: contaValida(e.conta),
    observacao: texto(e.observacao, 300),
    ...comoRecebe(e),
  };
}
// Como é o recebimento: trabalha e recebe depois, recebe antes, ou avulso; o mês de trabalho (AAAA-MM) e se repete
const RECEBIMENTOS = ["depois", "antes", "avulso"];
function comoRecebe(e) {
  return {
    recebimento: RECEBIMENTOS.includes(e.recebimento) ? e.recebimento : null,
    referencia: /^\d{4}-(0[1-9]|1[0-2])$/.test(String(e.referencia || "")) ? e.referencia : null,
    repete: e.repete === true,
  };
}
const numerosEntrada = (e) => ({ ...e, liquido: Number(e.liquido), bruto: e.bruto == null ? null : Number(e.bruto),
  descontos: (e.descontos || []).map((d) => ({ nome: d.nome, valor: Number(d.valor) })) });

// Classificação de um gasto lançado pelo site (o que dá para mudar depois de lançado)
const limparClassificacao = (c) => ({
  categoria: texto(c.categoria, 60),
  subcategoria: texto(c.subcategoria, 60),
  essencial: simNao(c.essencial),
  observacao: texto(c.observacao, 300),
  conta: contaValida(c.conta),
  ...("partes" in c ? { partes: limparPartes(c.partes) } : {}),
});

// Classificação de um lançamento que vem do projeto Financeiro (gastos do dia a dia e faturas)
const limparAjuste = (a) => ({
  perfil_id: a.perfil_id,
  chave: String(a.chave).slice(0, 400),
  categoria: texto(a.categoria, 60),
  subcategoria: texto(a.subcategoria, 60),
  essencial: simNao(a.essencial),
  complemento: texto(a.complemento, 200),
  conta: contaValida(a.conta),
  ...("partes" in a ? { partes: limparPartes(a.partes) } : {}),
});

// Desejo de compra: só as colunas da tabela, com tipos certos
function limparDesejo(d) {
  const valor = Math.round(Number(d.valor) * 100) / 100;
  if (!String(d.nome || "").trim()) throw new Error("Informe o que você quer comprar.");
  if (!(valor > 0)) throw new Error("Informe o valor (maior que zero).");
  const quem = ["eu", "outra", "conjunto"].includes(d.quem) ? d.quem : "eu";
  if (quem === "outra" && !d.outra_id) throw new Error("Escolha a pessoa que vai comprar.");
  const link = texto(d.link, 500);
  if (link && !/^https:\/\//.test(link)) throw new Error("O link precisa começar com https://");
  const forma = d.forma === "parcelado" ? "parcelado" : "avista";
  const situacao = ["desejo", "comprado", "desistiu"].includes(d.situacao) ? d.situacao : "desejo";
  return {
    ...(d.id ? { id: d.id } : {}),
    perfil_id: d.perfil_id,
    nome: String(d.nome).trim().slice(0, 120),
    valor,
    prioridade: Math.min(5, Math.max(1, parseInt(d.prioridade, 10) || 3)),
    quem,
    outra_id: quem === "eu" ? null : d.outra_id || null,
    parte: Math.min(100, Math.max(0, Number.isFinite(Number(d.parte)) ? Number(d.parte) : 50)),
    forma,
    parcelas: forma === "parcelado" ? Math.min(48, Math.max(2, parseInt(d.parcelas, 10) || 2)) : 1,
    quando: /^\d{4}-\d{2}$/.test(d.quando || "") ? `${d.quando}-01` : d.quando || null,
    guardado: Math.max(0, Math.round(Number(d.guardado || 0) * 100) / 100),
    categoria: texto(d.categoria, 60),
    link,
    observacao: texto(d.observacao, 300),
    situacao,
    comprado_em: situacao === "comprado" ? d.comprado_em || hojeLocal() : null,
    ...("caixinha_id" in d ? { caixinha_id: idValido(d.caixinha_id) } : {}),
  };
}
const numerosDesejo = (d) => ({ ...d, valor: Number(d.valor), guardado: Number(d.guardado), parte: Number(d.parte) });

// Empresa (os nomes ficam só no banco)
function limparEmpresa(e) {
  const nome = String(e.nome || "").trim().slice(0, 80);
  if (!nome) throw new Error("Informe o nome da empresa.");
  return { nome, observacao: texto(e.observacao, 300), ordem: Number.isFinite(Number(e.ordem)) ? Number(e.ordem) : 0 };
}
const EMPRESA_REPETIDA = "Já existe uma empresa com esse nome.";
const EMPRESA_COM_LANCAMENTOS = "Esta empresa tem lançamentos. Apague-os antes de remover a empresa.";

// Nome guardado do PDF: data de envio na frente (evita sobrescrever) e só letras, números, ponto e hífen
const nomeArquivoPdf = (nome) => {
  const base = String(nome || "arquivo").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.pdf$/i, "").replace(/[^\w.-]+/g, "_").slice(0, 80) || "arquivo";
  return `${Date.now()}-${base}.pdf`;
};
const nomeOriginalPdf = (guardado) => guardado.replace(/^\d{10,}-/, "");
// O cliente do Supabase envia o arquivo com o tipo que o navegador deu a ele (às vezes vazio) e os espaços
// de arquivos só aceitam PDF: o arquivo, já conferido como PDF, vai sempre marcado como application/pdf
const comoPdf = (arquivo) => arquivo.slice(0, arquivo.size, "application/pdf");

const mensagemPerfil = (error) =>
  error.code === "23505" ? "Já existe um cadastro com este e-mail."
  : error.code === "23514" ? "Dados inválidos: confira o e-mail e o link do painel (precisa começar com https://)."
  : error.code === "PGRST116" || error.code === "42501" ? "Sem permissão para alterar usuários."
  : error.message;

export async function criarArmazem({ url, chave }) {
  return url && chave ? armazemSupabase(url, chave) : armazemDemo();
}

// ---------------------------------------------------------------- demonstração
function armazemDemo() {
  const CHAVE = "mz-art-demo-v1";
  // Sessão de demonstração: dura até fechar a aba. Não protege nada; serve só para testar o fluxo de login.
  const SESSAO = "mz-area-demo-sessao";
  const sessao = {
    ler() {
      try {
        return sessionStorage.getItem(SESSAO);
      } catch {
        return null;
      }
    },
    gravar(valor) {
      try {
        if (valor) sessionStorage.setItem(SESSAO, valor);
        else sessionStorage.removeItem(SESSAO);
      } catch {
        /* sem armazenamento: a sessão não se mantém entre as páginas */
      }
    },
  };
  const pdfs = new Map(); // PDFs só durante a sessão
  const lerJson = (chave, padrao) => {
    try {
      return JSON.parse(localStorage.getItem(chave)) ?? padrao;
    } catch {
      return padrao;
    }
  };
  const gravarJson = (chave, valor) => {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* navegador sem armazenamento: os dados valem só até fechar a página */
    }
  };
  const ler = () => lerJson(CHAVE, { arts: [], tratados: [] });
  const gravar = (d) => gravarJson(CHAVE, d);
  let estado = ler();

  const colecaoDemo = (nome) => {
    const chave = `mz-area-demo-${nome}`;
    let lista = lerJson(chave, []);
    return {
      async listar() {
        return structuredClone(lista);
      },
      async salvar(obj) {
        const linha = limpar(nome, obj);
        const existente = linha.id && lista.find((x) => x.id === linha.id);
        let r;
        if (existente) r = Object.assign(existente, linha);
        else lista.push((r = { criado_em: new Date().toISOString(), ...linha, id: linha.id || novoId() }));
        gravarJson(chave, lista);
        return structuredClone(r);
      },
      async remover(idItem) {
        lista = lista.filter((x) => x.id !== idItem);
        gravarJson(chave, lista);
      },
      limpar() {
        lista = [];
        gravarJson(chave, lista);
      },
    };
  };
  const colecoes = Object.fromEntries(Object.keys(TABELAS).map((n) => [n, colecaoDemo(n)]));

  const salvarUm = (art) => {
    const linha = somenteColunas(art);
    const existente = estado.arts.find((a) => (linha.id && a.id === linha.id) || a.numero === linha.numero);
    if (existente) Object.assign(existente, linha, { id: existente.id });
    else estado.arts.push({ ...linha, id: linha.id || novoId() });
    return existente || estado.arts[estado.arts.length - 1];
  };

  // Usuários e histórico de acessos da demonstração (o primeiro e-mail que entra vira o administrador)
  const PERFIS = "mz-area-demo-perfis";
  const ACESSOS = "mz-area-demo-acessos";
  const FINANCAS = "mz-area-demo-financas";
  const GASTOS = "mz-area-demo-financas-gastos";
  const ENTRADAS = "mz-area-demo-financas-entradas";
  const EMPRESAS = "mz-area-demo-empresas";
  const CAIXA = "mz-area-demo-caixa-config";
  const docsCaixa = new Map(); // documentos do caixa só durante a sessão
  const PREFS = "mz-area-demo-financas-prefs";
  const AJUSTES = "mz-area-demo-financas-ajustes";
  const DESEJOS = "mz-area-demo-financas-desejos";
  const PLANOS = "mz-area-demo-financas-planos";
  const CAIXINHAS = "mz-area-demo-financas-caixinhas";
  const BANCOS = "mz-area-demo-bancos"; // { conexoes, contas, movimentos, posicoes } (no demo, só vêm de exemplo)
  const pdfsFinancas = []; // PDFs só durante a sessão
  const lerPerfis = () => lerJson(PERFIS, []);
  const eu = () => {
    const email = (sessao.ler() || "").toLowerCase();
    return lerPerfis().find((p) => p.email === email) || null;
  };
  // Mesmas regras do banco para as finanças pessoais: a própria pessoa ou o administrador
  // Mesma regra do banco (financas_acesso): o administrador, a própria pessoa e quem forma casal com ela nas finanças
  const acessoFinancas = (perfilId) => {
    const p = eu();
    if (!p) return false;
    if (p.papel === "adm" || perfilId === p.id) return true;
    const par = p.casal_com && lerPerfis().find((x) => x.id === p.casal_com);
    return !!par && par.id === perfilId && par.casal_com === p.id && par.situacao === "ativo" && p.papel === "pessoal";
  };
  const exigirDono = (perfilId) => {
    if (!acessoFinancas(perfilId)) throw new Error("Sem permissão para alterar este painel.");
  };
  const doDesejo = (d) => {
    const p = eu();
    return !!p && (acessoFinancas(d.perfil_id) || d.outra_id === p.id);
  };
  const exigirAdm = () => {
    const p = eu();
    if (!p || p.papel !== "adm" || p.situacao !== "ativo") throw new Error("Sem permissão para alterar usuários.");
  };
  const algumAdm = (perfis, exceto) => perfis.some((p) => p.id !== exceto && p.papel === "adm" && p.situacao === "ativo");

  return {
    modo: "demo",
    async usuario() {
      const email = sessao.ler();
      return email ? { email } : null;
    },
    async entrar(email, senha) {
      if (!email || !senha) throw new Error("Informe usuário e senha.");
      sessao.gravar(email.trim().toLowerCase());
    },
    async recuperarSenha() {},
    async definirSenha() {},
    async sair() {
      sessao.gravar(null);
    },
    async registrarAcesso(pagina, dispositivo) {
      const email = (sessao.ler() || "").toLowerCase();
      if (!email) return null;
      const perfis = lerPerfis();
      const agora = new Date().toISOString();
      let p = perfis.find((x) => x.email === email);
      // Mesma regra do banco: e-mail de um pedido, demanda ou cliente da base entra como cliente, já liberado
      const doPortal = !p && algumAdm(perfis)
        && ((await colecoes.demandas.listar()).some((d) => (d.email || "").toLowerCase() === email)
          || (await colecoes.clientes.listar()).some((c) => (c.emails || []).includes(email)));
      if (doPortal) {
        p = {
          id: novoId(), email, nome: null, papel: "cliente", modulos: ["pedidos", "arquivos"], situacao: "ativo", link_financas: null,
          observacao: "Conta criada pelo convite do acompanhamento de pedidos.",
          primeiro_acesso: null, ultimo_acesso: null, visita_anterior: null, acessos: 0, criado_em: agora,
        };
        perfis.push(p);
      }
      if (!p) {
        const temAdm = algumAdm(perfis);
        p = {
          id: novoId(), email, nome: null, papel: temAdm ? "cliente" : "adm", modulos: [],
          situacao: temAdm ? "pendente" : "ativo", link_financas: null,
          observacao: temAdm ? "Conta criada sem cadastro no site: defina o perfil e libere o acesso." : null,
          primeiro_acesso: null, ultimo_acesso: null, visita_anterior: null, acessos: 0, criado_em: agora,
        };
        perfis.push(p);
      }
      p.user_id = p.user_id || `demo:${email}`;
      if (p.situacao === "ativo") {
        if (!p.ultimo_acesso || Date.now() - Date.parse(p.ultimo_acesso) > 30 * 60e3) {
          p.acessos += 1;
          p.visita_anterior = p.ultimo_acesso;
        }
        p.primeiro_acesso = p.primeiro_acesso || agora;
        p.ultimo_acesso = agora;
        const log = lerJson(ACESSOS, []);
        const repetido = log.some((a) => a.perfil_id === p.id && a.pagina === pagina && Date.now() - Date.parse(a.em) < 5 * 60e3);
        if (!repetido) log.unshift({ id: novoId(), perfil_id: p.id, pagina, dispositivo, em: agora });
        gravarJson(ACESSOS, log.slice(0, 500));
      }
      gravarJson(PERFIS, perfis);
      return structuredClone(p);
    },
    usuarios: {
      async listar() {
        exigirAdm();
        return lerPerfis();
      },
      async salvar(perfil) {
        exigirAdm();
        const linha = regrasPerfil(perfil);
        const perfis = lerPerfis();
        if (perfis.some((p) => p.email === linha.email && p.id !== perfil.id)) throw new Error("Já existe um cadastro com este e-mail.");
        let p = perfil.id && perfis.find((x) => x.id === perfil.id);
        if (p) {
          if (p.papel === "adm" && p.situacao === "ativo" && (linha.papel !== "adm" || linha.situacao !== "ativo") && !algumAdm(perfis, p.id))
            throw new Error(SEM_ADM);
          Object.assign(p, linha);
        } else {
          p = { id: novoId(), user_id: null, nome: null, papel: "cliente", modulos: [], situacao: "ativo", link_financas: null,
            observacao: null, primeiro_acesso: null, ultimo_acesso: null, visita_anterior: null, acessos: 0,
            criado_em: new Date().toISOString(), ...linha };
          perfis.push(p);
        }
        // Finanças em casal valem nos dois sentidos (no banco, o gatilho perfis_casal faz o mesmo)
        if ("casal_com" in linha) {
          perfis.forEach((x) => { if (x.id !== p.id && (x.casal_com === p.id || (linha.casal_com && x.casal_com === linha.casal_com))) x.casal_com = null; });
          const par = linha.casal_com && perfis.find((x) => x.id === linha.casal_com);
          if (par) par.casal_com = p.id;
        }
        gravarJson(PERFIS, perfis);
        return structuredClone(p);
      },
      async remover(idPerfil) {
        exigirAdm();
        const perfis = lerPerfis();
        const p = perfis.find((x) => x.id === idPerfil);
        if (p && p.papel === "adm" && p.situacao === "ativo" && !algumAdm(perfis, p.id)) throw new Error(SEM_ADM);
        gravarJson(PERFIS, perfis.filter((x) => x.id !== idPerfil).map((x) => (x.casal_com === idPerfil ? { ...x, casal_com: null } : x)));
        gravarJson(ACESSOS, lerJson(ACESSOS, []).filter((a) => a.perfil_id !== idPerfil));
      },
    },
    async acessos({ limite = 300 } = {}) {
      const p = eu();
      const log = lerJson(ACESSOS, []);
      return (p && p.papel === "adm" ? log : log.filter((a) => p && a.perfil_id === p.id)).slice(0, limite);
    },
    async atualizarMeuNome(nome) {
      const perfis = lerPerfis();
      const p = perfis.find((x) => x.email === (sessao.ler() || "").toLowerCase());
      if (p) p.nome = String(nome || "").trim().slice(0, 80) || null;
      gravarJson(PERFIS, perfis);
    },
    // Finanças pessoais: um painel por pessoa (o administrador atualiza o de quem ele cuida)
    financas: {
      async ler(perfilId) {
        return lerJson(FINANCAS, {})[perfilId] || null;
      },
      async salvar(registro) {
        const p = eu();
        if (!p || !acessoFinancas(registro.perfil_id)) throw new Error("Sem permissão para atualizar este painel.");
        const todos = lerJson(FINANCAS, {});
        todos[registro.perfil_id] = { id: novoId(), ...registro, atualizado_em: new Date().toISOString() };
        gravarJson(FINANCAS, todos);
        return structuredClone(todos[registro.perfil_id]);
      },
      async gastos(perfilId) {
        return lerJson(GASTOS, []).filter((g) => g.perfil_id === perfilId);
      },
      async salvarGasto(gasto) {
        const p = eu();
        if (!p || !acessoFinancas(gasto.perfil_id)) throw new Error("Sem permissão para lançar neste painel.");
        const linha = { id: novoId(), criado_em: new Date().toISOString(), ...limparGasto(gasto) };
        gravarJson(GASTOS, [...lerJson(GASTOS, []), linha]);
        return structuredClone(linha);
      },
      async salvarGastos(lista) {
        const p = eu();
        if (!p || lista.some((g) => !acessoFinancas(g.perfil_id))) throw new Error("Sem permissão para lançar neste painel.");
        const linhas = lista.map((g) => ({ id: novoId(), criado_em: new Date().toISOString(), ...limparGasto(g) }));
        gravarJson(GASTOS, [...lerJson(GASTOS, []), ...linhas]);
        return structuredClone(linhas);
      },
      async apagarGasto(idGasto) {
        gravarJson(GASTOS, lerJson(GASTOS, []).filter((g) => g.id !== idGasto));
      },
      async entradas(perfilId) {
        return lerJson(ENTRADAS, []).filter((e) => e.perfil_id === perfilId);
      },
      async salvarEntrada(entrada) {
        const p = eu();
        if (!p || !acessoFinancas(entrada.perfil_id)) throw new Error("Sem permissão para lançar neste painel.");
        const linha = { id: novoId(), criado_em: new Date().toISOString(), ...limparEntrada(entrada) };
        gravarJson(ENTRADAS, [...lerJson(ENTRADAS, []), linha]);
        return structuredClone(linha);
      },
      async atualizarEntrada(idEntrada, campos) {
        const todas = lerJson(ENTRADAS, []);
        const e = todas.find((x) => x.id === idEntrada);
        if (!e) throw new Error("Entrada não encontrada.");
        if (!acessoFinancas(e.perfil_id)) throw new Error("Sem permissão para alterar este painel.");
        Object.assign(e, comoRecebe({ ...e, ...campos }));
        gravarJson(ENTRADAS, todas);
        return structuredClone(e);
      },
      // Edição completa de uma entrada (descrição, data, valores, descontos, conta, recebimento e se repete)
      async editarEntrada(idEntrada, entrada) {
        const todas = lerJson(ENTRADAS, []);
        const e = todas.find((x) => x.id === idEntrada);
        if (!e) throw new Error("Entrada não encontrada.");
        if (!acessoFinancas(e.perfil_id)) throw new Error("Sem permissão para alterar este painel.");
        const { perfil_id, ...linha } = limparEntrada({ ...e, ...entrada, perfil_id: e.perfil_id });
        Object.assign(e, linha);
        gravarJson(ENTRADAS, todas);
        return structuredClone(e);
      },
      async apagarEntrada(idEntrada) {
        gravarJson(ENTRADAS, lerJson(ENTRADAS, []).filter((e) => e.id !== idEntrada));
      },
      async pdfs(perfilId) {
        return pdfsFinancas.filter((a) => a.caminho.startsWith(`${perfilId}/`)).map(({ url, ...a }) => a);
      },
      async enviarPdf(perfilId, arquivo) {
        const guardado = nomeArquivoPdf(arquivo.name);
        pdfsFinancas.unshift({ caminho: `${perfilId}/${guardado}`, nome: nomeOriginalPdf(guardado), tamanho: arquivo.size, criado_em: new Date().toISOString(), url: URL.createObjectURL(arquivo) });
        return pdfsFinancas[0].caminho;
      },
      async urlPdf(caminho) {
        return (pdfsFinancas.find((a) => a.caminho === caminho) || {}).url || null;
      },
      async baixarPdf(caminho) {
        const url = (pdfsFinancas.find((a) => a.caminho === caminho) || {}).url;
        if (!url) throw new Error("PDF não encontrado.");
        return (await fetch(url)).blob();
      },
      async apagarPdf(caminho) {
        const i = pdfsFinancas.findIndex((a) => a.caminho === caminho);
        if (i >= 0) pdfsFinancas.splice(i, 1);
      },
      async atualizarGasto(idGasto, campos) {
        const todos = lerJson(GASTOS, []);
        const g = todos.find((x) => x.id === idGasto);
        if (!g) throw new Error("Gasto não encontrado.");
        exigirDono(g.perfil_id);
        Object.assign(g, limparClassificacao(campos));
        gravarJson(GASTOS, todos);
        return structuredClone(g);
      },
      // Edição completa de um gasto lançado pelo site (data, valor, forma, recorrente...)
      async editarGasto(idGasto, campos) {
        const todos = lerJson(GASTOS, []);
        const g = todos.find((x) => x.id === idGasto);
        if (!g) throw new Error("Gasto não encontrado.");
        exigirDono(g.perfil_id);
        const { perfil_id, ...linha } = limparGasto({ ...g, ...campos });
        Object.assign(g, linha);
        gravarJson(GASTOS, todos);
        return structuredClone(g);
      },
      async preferencias(perfilId) {
        return lerJson(PREFS, {})[perfilId] || null;
      },
      async salvarPreferencias(perfilId, campos) {
        exigirDono(perfilId);
        const todos = lerJson(PREFS, {});
        todos[perfilId] = { perfil_id: perfilId, categorias: {}, plano: {}, contas: {}, caixa: {}, recorrentes: [], investimentos: [], investir: {}, ...todos[perfilId], ...soCampos(campos, ["categorias", "plano", "contas", "caixa", "recorrentes", "investimentos", "investir"]),
          atualizado_em: new Date().toISOString() };
        gravarJson(PREFS, todos);
        return structuredClone(todos[perfilId]);
      },
      async ajustes(perfilId) {
        return lerJson(AJUSTES, []).filter((a) => a.perfil_id === perfilId);
      },
      async salvarAjustes(lista) {
        const todos = lerJson(AJUSTES, []);
        const salvos = lista.map((a) => {
          exigirDono(a.perfil_id);
          const linha = { ...limparAjuste(a), atualizado_em: new Date().toISOString() };
          let x = todos.find((t) => t.perfil_id === linha.perfil_id && t.chave === linha.chave);
          if (x) Object.assign(x, linha);
          else todos.push((x = { id: novoId(), ...linha }));
          return structuredClone(x);
        });
        gravarJson(AJUSTES, todos);
        return salvos;
      },
      async apagarAjuste(idAjuste) {
        gravarJson(AJUSTES, lerJson(AJUSTES, []).filter((a) => a.id !== idAjuste));
      },
      async desejos() {
        return lerJson(DESEJOS, []).filter(doDesejo);
      },
      async salvarDesejo(desejo) {
        const linha = limparDesejo(desejo);
        const todos = lerJson(DESEJOS, []);
        let d = linha.id && todos.find((x) => x.id === linha.id);
        if (!doDesejo(linha) || (d && !doDesejo(d))) throw new Error("Sem permissão para alterar este desejo.");
        const agora = new Date().toISOString();
        if (d) Object.assign(d, linha, { atualizado_em: agora });
        else todos.push((d = { id: novoId(), criado_em: agora, ...linha, atualizado_em: agora }));
        gravarJson(DESEJOS, todos);
        return structuredClone(d);
      },
      async apagarDesejo(idDesejo) {
        gravarJson(DESEJOS, lerJson(DESEJOS, []).filter((d) => d.id !== idDesejo || !doDesejo(d)));
      },
      // Plano de aportes com datas (degraus de cada pessoa) e caixinhas de provisão: mesmas regras do banco
      async planosAporte(perfilIds) {
        return lerJson(PLANOS, []).filter((d) => perfilIds.includes(d.perfil_id) && acessoFinancas(d.perfil_id))
          .sort((a, b) => a.vigente_desde.localeCompare(b.vigente_desde));
      },
      async salvarDegrau(degrau) {
        const linha = limparDegrau(degrau);
        exigirDono(linha.perfil_id);
        const todos = lerJson(PLANOS, []);
        const igual = (x) => x.perfil_id === linha.perfil_id && x.vigente_desde === linha.vigente_desde && x.destino.trim().toLowerCase() === linha.destino.toLowerCase();
        if (todos.some((x) => x.id !== linha.id && igual(x))) throw new Error("Já existe um degrau para esse destino nesse mês.");
        let d = linha.id && todos.find((x) => x.id === linha.id);
        if (d) { exigirDono(d.perfil_id); Object.assign(d, linha); }
        else todos.push((d = { id: novoId(), criado_em: new Date().toISOString(), ...linha }));
        gravarJson(PLANOS, todos);
        return structuredClone(d);
      },
      async apagarDegrau(id) {
        gravarJson(PLANOS, lerJson(PLANOS, []).filter((d) => d.id !== id || !acessoFinancas(d.perfil_id)));
      },
      async caixinhas(perfilIds) {
        return lerJson(CAIXINHAS, []).filter((c) => perfilIds.includes(c.perfil_id) && acessoFinancas(c.perfil_id))
          .sort((a, b) => a.data_alvo.localeCompare(b.data_alvo));
      },
      async salvarCaixinha(caixinha) {
        const linha = limparCaixinha(caixinha);
        exigirDono(linha.perfil_id);
        const todas = lerJson(CAIXINHAS, []);
        const agora = new Date().toISOString();
        let c = linha.id && todas.find((x) => x.id === linha.id);
        if (c) { exigirDono(c.perfil_id); Object.assign(c, linha, { atualizado_em: agora }); }
        else todas.push((c = { id: novoId(), criado_em: agora, ...linha, atualizado_em: agora }));
        gravarJson(CAIXINHAS, todas);
        return structuredClone(c);
      },
      // Bancos conectados: as conexões de quem é o painel, com as contas e o extrato que a rotina gravou
      async bancos(perfilId) {
        if (!acessoFinancas(perfilId)) return { conexoes: [], contas: [], movimentos: [], posicoes: [] };
        const b = lerJson(BANCOS, {});
        const de = (lista) => (lista || []).filter((x) => x.perfil_id === perfilId);
        return { conexoes: de(b.conexoes), contas: de(b.contas), movimentos: de(b.movimentos).sort((a, c) => c.data.localeCompare(a.data)), posicoes: de(b.posicoes) };
      },
      async salvarConexaoBanco(conexao) {
        const linha = limparConexaoBanco(conexao);
        exigirDono(linha.perfil_id);
        const b = lerJson(BANCOS, {});
        const lista = b.conexoes || [];
        if (lista.some((x) => x.item_id === linha.item_id && x.id !== linha.id)) throw new Error(CONEXAO_REPETIDA);
        let c = linha.id && lista.find((x) => x.id === linha.id);
        if (c) Object.assign(c, { apelido: linha.apelido });
        else lista.push((c = { id: novoId(), criado_em: new Date().toISOString(), ...linha }));
        gravarJson(BANCOS, { ...b, conexoes: lista });
        return structuredClone(c);
      },
      async apagarConexaoBanco(id) {
        const b = lerJson(BANCOS, {});
        const c = (b.conexoes || []).find((x) => x.id === id);
        if (!c) return;
        exigirDono(c.perfil_id);
        const contas = (b.contas || []).filter((x) => x.conexao_id !== id);
        const ids = new Set(contas.map((x) => x.id));
        gravarJson(BANCOS, { conexoes: b.conexoes.filter((x) => x.id !== id), contas, movimentos: (b.movimentos || []).filter((m) => ids.has(m.conta_id)),
          posicoes: (b.posicoes || []).filter((x) => ids.has(x.conta_id)) });
      },
      async revisarMovimentos(ids) {
        const b = lerJson(BANCOS, {});
        const agora = new Date().toISOString(), conjunto = new Set(ids);
        (b.movimentos || []).forEach((m) => { if (conjunto.has(m.id) && acessoFinancas(m.perfil_id)) m.revisado_em = agora; });
        gravarJson(BANCOS, b);
      },
      // Quem usa as finanças (para dividir desejos): só o primeiro nome
      async pessoas() {
        const usa = (x) => x.situacao === "ativo" && (x.papel === "adm" || (x.papel === "pessoal" && (x.modulos || []).includes("financas")));
        const p = eu();
        if (!p || !usa(p)) return [];
        return lerPerfis().filter(usa).map((x) => ({ id: x.id, nome: (x.nome || x.email).split(/[\s@]/)[0] }))
          .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      },
    },
    // Empresas com que há movimento financeiro (os nomes ficam só nos dados)
    empresas: {
      async listar() {
        return lerJson(EMPRESAS, []).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR"));
      },
      async salvar(empresa) {
        const linha = limparEmpresa(empresa);
        const lista = lerJson(EMPRESAS, []);
        if (lista.some((x) => x.id !== empresa.id && x.nome.toLowerCase() === linha.nome.toLowerCase())) throw new Error(EMPRESA_REPETIDA);
        let e = empresa.id && lista.find((x) => x.id === empresa.id);
        if (e) Object.assign(e, linha);
        else lista.push((e = { id: novoId(), criado_em: new Date().toISOString(), ...linha }));
        gravarJson(EMPRESAS, lista);
        return structuredClone(e);
      },
      async remover(idEmpresa) {
        if ((await colecoes.lancamentos.listar()).some((l) => l.empresa_id === idEmpresa)) throw new Error(EMPRESA_COM_LANCAMENTOS);
        if ((await colecoes.caixa_movimentos.listar()).some((l) => l.empresa_id === idEmpresa)) throw new Error(EMPRESA_COM_LANCAMENTOS);
        gravarJson(EMPRESAS, lerJson(EMPRESAS, []).filter((x) => x.id !== idEmpresa));
        estado.arts.forEach((a) => {
          if (a.empresa_id === idEmpresa) a.empresa_id = null;
        });
        gravar(estado);
      },
    },
    // Caixa das empresas: configuração e documentos anexados (RDV, fichas de custo)
    caixa: {
      async config() {
        return lerJson(CAIXA, null);
      },
      async salvarConfig(campos) {
        const c = { id: 1, empresas: [], saldo_inicial: 0, data_inicial: null, saldo_conta: null, data_conta: null, ...lerJson(CAIXA, {}), ...limparConfigCaixa(campos) };
        gravarJson(CAIXA, c);
        return structuredClone(c);
      },
      async enviarDocumento(arquivo) {
        const caminho = `demo/${caminhoDocumento(arquivo.name)}`;
        docsCaixa.set(caminho, URL.createObjectURL(arquivo));
        return caminho;
      },
      async urlDocumento(caminho) {
        return docsCaixa.get(caminho) || null;
      },
      async apagarDocumento(caminho) {
        docsCaixa.delete(caminho);
      },
    },
    async listar() {
      return structuredClone(estado.arts);
    },
    async salvar(art) {
      const r = salvarUm(art);
      gravar(estado);
      return structuredClone(r);
    },
    async salvarVarios(arts) {
      const r = arts.map(salvarUm);
      gravar(estado);
      return structuredClone(r);
    },
    async remover(idArt) {
      estado.arts = estado.arts.filter((a) => a.id !== idArt);
      gravar(estado);
    },
    async enviarPdf(art, arquivo) {
      const caminho = `demo/${art.numero}.pdf`;
      pdfs.set(caminho, URL.createObjectURL(arquivo));
      return caminho;
    },
    async urlPdf(caminho) {
      return pdfs.get(caminho) || null;
    },
    async tratados() {
      return new Set(estado.tratados);
    },
    async marcarTratado(alerta) {
      if (!estado.tratados.includes(alerta.chave)) estado.tratados.push(alerta.chave);
      gravar(estado);
    },
    colecao(nome) {
      return colecoes[nome];
    },
    // Arquivos dos projetos: na demonstração, só durante a sessão
    projetos: {
      async enviar(projetoId, arquivo) {
        if (arquivo.size > LIMITE_PROJETOS) throw new Error(`${arquivo.name}: arquivo grande demais (até 50 MB). Para vídeos e arquivos maiores, guarde no Google Drive e adicione o link.`);
        const caminho = `${projetoId}/${caminhoDocumento(arquivo.name)}`;
        docsCaixa.set(caminho, URL.createObjectURL(arquivo));
        return caminho;
      },
      async url(caminho) {
        return docsCaixa.get(caminho) || null;
      },
      async apagar(caminho) {
        docsCaixa.delete(caminho);
      },
    },
    // Notas fiscais e fotos dos veículos: na demonstração, só durante a sessão
    veiculos: {
      async pessoas() {
        return lerPerfis().filter((p) => p.situacao === "ativo" && (p.papel === "adm" || (p.modulos || []).includes("veiculos")))
          .map((p) => ({ id: p.id, nome: (p.nome || p.email).split(/[ @]/)[0] }));
      },
      async enviarAnexo(veiculoId, arquivo) {
        if (!tipoAnexo(arquivo)) throw new Error("Tipo de arquivo não aceito. Envie PDF, foto (JPG, PNG, HEIC) ou o XML da nota.");
        if (arquivo.size > 20 * 1024 * 1024) throw new Error("Arquivo grande demais (até 20 MB).");
        const caminho = `${veiculoId}/${caminhoDocumento(arquivo.name)}`;
        docsCaixa.set(caminho, URL.createObjectURL(arquivo));
        return caminho;
      },
      async urlAnexo(caminho) {
        return docsCaixa.get(caminho) || null;
      },
      async apagarAnexo(caminho) {
        docsCaixa.delete(caminho);
      },
    },
    // Portal do cliente: o que o cliente logado vê (as mesmas regras de meus_pedidos e minhas_arts no banco)
    portal: {
      async pedidos() {
        const meu = (sessao.ler() || "").toLowerCase();
        const clientes = new Set((await colecoes.clientes.listar()).filter((c) => (c.emails || []).includes(meu)).map((c) => c.id));
        return (await colecoes.demandas.listar())
          .filter((d) => (d.email || "").toLowerCase() === meu || clientes.has(d.cliente_id))
          .map((d) => ({ ...d, valor: d.etapa === "recebida" ? null : d.valor, observacao: undefined, prazo: undefined,
            art_numero: (estado.arts.find((a) => a.id === d.art_id) || {}).numero || null }))
          .sort((a, b) => String(b.recebida_em).localeCompare(String(a.recebida_em)));
      },
      async arts() {
        const meu = (sessao.ler() || "").toLowerCase();
        const clientes = new Set((await colecoes.clientes.listar()).filter((c) => (c.emails || []).includes(meu)).map((c) => c.id));
        return structuredClone(estado.arts.filter((a) => a.acompanhada && clientes.has(a.cliente_id) && !a.baixa_data && a.acao !== "arquivada"));
      },
      async arquivos() {
        const meu = (sessao.ler() || "").toLowerCase();
        const clientes = new Set((await colecoes.clientes.listar()).filter((c) => (c.emails || []).includes(meu)).map((c) => c.id));
        const p = eu();
        const equipe = p && p.papel === "adm";
        return (await colecoes.arquivos_cliente.listar()).filter((a) => equipe || a.email === meu || clientes.has(a.cliente_id));
      },
      async enviarArquivo(arquivo) {
        const caminho = `demo/${caminhoDocumento(arquivo.name)}`;
        docsCaixa.set(caminho, URL.createObjectURL(arquivo));
        return caminho;
      },
      async urlArquivo(caminho) {
        return docsCaixa.get(caminho) || null;
      },
      async apagarArquivo(caminho) {
        docsCaixa.delete(caminho);
      },
      async registrarDownload() {},
      async convidar() {
        return "demo";
      },
      async emailsComConta(emails) {
        const perfis = lerPerfis();
        return (emails || []).filter((e) => perfis.some((p) => p.email === e && p.user_id));
      },
    },
    async limparTudo() {
      estado = { arts: [], tratados: [] };
      gravar(estado);
      Object.values(colecoes).forEach((c) => c.limpar());
      gravarJson(PERFIS, []);
      gravarJson(ACESSOS, []);
      gravarJson(FINANCAS, {});
      gravarJson(GASTOS, []);
      gravarJson(ENTRADAS, []);
      gravarJson(EMPRESAS, []);
      gravarJson(CAIXA, null);
      gravarJson(PREFS, {});
      gravarJson(AJUSTES, []);
      gravarJson(DESEJOS, []);
    },
  };
}

// ---------------------------------------------------------------- Supabase
async function armazemSupabase(url, chave) {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.2/+esm");
  const sb = createClient(url, chave);
  const falhou = (error) => {
    if (error) throw new Error(error.message);
  };

  return {
    modo: "supabase",
    async usuario() {
      const { data } = await sb.auth.getSession();
      return data.session ? data.session.user : null;
    },
    async entrar(email, senha) {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      falhou(error);
    },
    // O link do e-mail volta para a página de login, que então pede a nova senha
    async recuperarSenha(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      falhou(error);
    },
    async definirSenha(senha) {
      const { error } = await sb.auth.updateUser({ password: senha });
      falhou(error);
    },
    async sair() {
      await sb.auth.signOut();
    },
    // Liga a conta ao cadastro, registra o acesso e devolve o perfil (papel, módulos, situação)
    async registrarAcesso(pagina, dispositivo) {
      const { data, error } = await sb.rpc("registrar_acesso", { p_pagina: pagina, p_dispositivo: dispositivo });
      if (error) throw new Error(error.code === "PGRST202" || /registrar_acesso/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
      return data;
    },
    usuarios: {
      async listar() {
        const { data, error } = await sb.from("perfis").select("*").order("criado_em");
        falhou(error);
        return data || [];
      },
      async salvar(perfil) {
        const linha = regrasPerfil(perfil);
        const consulta = perfil.id ? sb.from("perfis").update(linha).eq("id", perfil.id) : sb.from("perfis").insert(linha);
        const { data, error } = await consulta.select().single();
        if (error) throw new Error(mensagemPerfil(error));
        return data;
      },
      async remover(idPerfil) {
        const { error } = await sb.from("perfis").delete().eq("id", idPerfil);
        if (error) throw new Error(mensagemPerfil(error));
      },
    },
    async acessos({ limite = 300 } = {}) {
      const { data, error } = await sb
        .from("acessos")
        .select("id, perfil_id, pagina, dispositivo, em")
        .order("em", { ascending: false })
        .limit(limite);
      falhou(error);
      return data || [];
    },
    async atualizarMeuNome(nome) {
      const { error } = await sb.rpc("atualizar_meu_nome", { p_nome: nome });
      falhou(error);
    },
    financas: {
      async ler(perfilId) {
        const { data, error } = await sb.from("financas").select("*").eq("perfil_id", perfilId).maybeSingle();
        if (error) throw new Error(/financas/.test(error.message) && /exist|schema cache/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data;
      },
      async salvar({ perfil_id, modo, dados, investimentos, arquivo }) {
        const { data, error } = await sb
          .from("financas")
          .upsert({ perfil_id, modo, dados, investimentos, arquivo }, { onConflict: "perfil_id" })
          .select()
          .single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para atualizar este painel." : error.message);
        return data;
      },
      async gastos(perfilId) {
        const { data, error } = await sb.from("financas_gastos").select("*").eq("perfil_id", perfilId).order("data");
        if (error) throw new Error(/financas_gastos/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map((g) => ({ ...g, valor: Number(g.valor) }));
      },
      async salvarGasto(gasto) {
        const { data, error } = await sb.from("financas_gastos").insert(limparGasto(gasto)).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para lançar neste painel." : error.message);
        return { ...data, valor: Number(data.valor) };
      },
      async salvarGastos(lista) {
        const { data, error } = await sb.from("financas_gastos").insert(lista.map(limparGasto)).select();
        if (error) throw new Error(error.code === "42501" ? "Sem permissão para lançar neste painel." : error.message);
        return (data || []).map((g) => ({ ...g, valor: Number(g.valor) }));
      },
      async apagarGasto(idGasto) {
        const { error } = await sb.from("financas_gastos").delete().eq("id", idGasto);
        falhou(error);
      },
      async entradas(perfilId) {
        const { data, error } = await sb.from("financas_entradas").select("*").eq("perfil_id", perfilId).order("data");
        if (error) throw new Error(/financas_entradas/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map(numerosEntrada);
      },
      async salvarEntrada(entrada) {
        const { data, error } = await sb.from("financas_entradas").insert(limparEntrada(entrada)).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para lançar neste painel."
          : /financas_entradas|recebimento|referencia|repete/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return numerosEntrada(data);
      },
      async atualizarEntrada(idEntrada, campos) {
        const { data, error } = await sb.from("financas_entradas").update(comoRecebe(campos)).eq("id", idEntrada).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este painel."
          : /recebimento|referencia|repete/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return numerosEntrada(data);
      },
      async editarEntrada(idEntrada, entrada) {
        const { perfil_id, ...linha } = limparEntrada(entrada);
        const { data, error } = await sb.from("financas_entradas").update(linha).eq("id", idEntrada).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este painel." : error.message);
        return numerosEntrada(data);
      },
      async apagarEntrada(idEntrada) {
        const { error } = await sb.from("financas_entradas").delete().eq("id", idEntrada);
        falhou(error);
      },
      async pdfs(perfilId) {
        const { data, error } = await sb.storage.from("financas").list(perfilId, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
        falhou(error);
        return (data || [])
          .filter((o) => o.id && /\.pdf$/i.test(o.name))
          .map((o) => ({ caminho: `${perfilId}/${o.name}`, nome: nomeOriginalPdf(o.name), tamanho: o.metadata ? o.metadata.size : null, criado_em: o.created_at }));
      },
      async enviarPdf(perfilId, arquivo) {
        const caminho = `${perfilId}/${nomeArquivoPdf(arquivo.name)}`;
        const { error } = await sb.storage.from("financas").upload(caminho, comoPdf(arquivo), { contentType: "application/pdf", upsert: false });
        if (error) {
          const m = String(error.message || "");
          throw new Error(/size|exceed|large/i.test(m) ? "O PDF passa de 20 MB." : /mime|type/i.test(m) ? "Só arquivos PDF são aceitos."
            : /row-level|policy|unauthorized/i.test(m) ? "Sem permissão para guardar PDFs neste painel." : /bucket/i.test(m) ? BANCO_DESATUALIZADO : m);
        }
        return caminho;
      },
      async urlPdf(caminho) {
        const { data, error } = await sb.storage.from("financas").createSignedUrl(caminho, 600);
        falhou(error);
        return data.signedUrl;
      },
      async baixarPdf(caminho) {
        const { data, error } = await sb.storage.from("financas").download(caminho);
        falhou(error);
        return data;
      },
      async apagarPdf(caminho) {
        const { error } = await sb.storage.from("financas").remove([caminho]);
        falhou(error);
      },
      async atualizarGasto(idGasto, campos) {
        const { data, error } = await sb.from("financas_gastos").update(limparClassificacao(campos)).eq("id", idGasto).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este gasto." : error.message);
        return { ...data, valor: Number(data.valor) };
      },
      async editarGasto(idGasto, campos) {
        const { perfil_id, ...linha } = limparGasto(campos);
        const { data, error } = await sb.from("financas_gastos").update(linha).eq("id", idGasto).select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este gasto." : error.message);
        return { ...data, valor: Number(data.valor) };
      },
      async preferencias(perfilId) {
        const { data, error } = await sb.from("financas_preferencias").select("*").eq("perfil_id", perfilId).maybeSingle();
        if (error) throw new Error(/financas_preferencias/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data;
      },
      async salvarPreferencias(perfilId, campos) {
        const { data, error } = await sb
          .from("financas_preferencias")
          .upsert({ perfil_id: perfilId, ...soCampos(campos, ["categorias", "plano", "contas", "caixa", "recorrentes", "investimentos", "investir"]) }, { onConflict: "perfil_id" })
          .select()
          .single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar estas preferências."
          : /contas|caixa|recorrentes|investimentos|investir/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data;
      },
      async ajustes(perfilId) {
        const { data, error } = await sb.from("financas_ajustes").select("*").eq("perfil_id", perfilId);
        if (error) throw new Error(/financas_ajustes/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data || [];
      },
      async salvarAjustes(lista) {
        if (!lista.length) return [];
        const { data, error } = await sb.from("financas_ajustes").upsert(lista.map(limparAjuste), { onConflict: "perfil_id,chave" }).select();
        if (error) throw new Error(error.code === "42501" ? "Sem permissão para classificar neste painel." : error.message);
        return data || [];
      },
      async apagarAjuste(idAjuste) {
        const { error } = await sb.from("financas_ajustes").delete().eq("id", idAjuste);
        falhou(error);
      },
      async desejos() {
        const { data, error } = await sb.from("financas_desejos").select("*").order("prioridade").order("criado_em");
        if (error) throw new Error(/financas_desejos/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map(numerosDesejo);
      },
      async salvarDesejo(desejo) {
        const { id, ...campos } = limparDesejo(desejo);
        const consulta = id ? sb.from("financas_desejos").update(campos).eq("id", id) : sb.from("financas_desejos").insert(campos);
        const { data, error } = await consulta.select().single();
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este desejo." : error.message);
        return numerosDesejo(data);
      },
      async apagarDesejo(idDesejo) {
        const { error } = await sb.from("financas_desejos").delete().eq("id", idDesejo);
        falhou(error);
      },
      // Plano de aportes com datas (degraus de cada pessoa) e caixinhas de provisão
      async planosAporte(perfilIds) {
        const { data, error } = await sb.from("planos_aporte").select("*").in("perfil_id", perfilIds).order("vigente_desde");
        if (error) throw new Error(/planos_aporte/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map(numerosDegrau);
      },
      async salvarDegrau(degrau) {
        const { id, ...campos } = limparDegrau(degrau);
        const consulta = id ? sb.from("planos_aporte").update(campos).eq("id", id) : sb.from("planos_aporte").insert(campos);
        const { data, error } = await consulta.select().single();
        if (error) throw new Error(error.code === "23505" ? "Já existe um degrau para esse destino nesse mês."
          : error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar este plano." : error.message);
        return numerosDegrau(data);
      },
      async apagarDegrau(id) {
        const { error } = await sb.from("planos_aporte").delete().eq("id", id);
        falhou(error);
      },
      async caixinhas(perfilIds) {
        const { data, error } = await sb.from("caixinhas").select("*").in("perfil_id", perfilIds).order("data_alvo");
        if (error) throw new Error(/caixinhas/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map(numerosCaixinha);
      },
      async salvarCaixinha(caixinha) {
        const { id, ...campos } = limparCaixinha(caixinha);
        const gravar = (c) => (id ? sb.from("caixinhas").update(c).eq("id", id) : sb.from("caixinhas").insert(c)).select().single();
        let { data, error } = await gravar(campos);
        // Banco ainda sem as colunas do aporte mensal e do aporte inicial: sem usar esses campos, grava como antes
        if (error && /aporte_mensal|aportes_iniciais/.test(error.message || "")) {
          if (campos.aporte_mensal != null || Object.keys(campos.aportes_iniciais).length) throw new Error(BANCO_DESATUALIZADO);
          const { aporte_mensal, aportes_iniciais, ...antigos } = campos;
          ({ data, error } = await gravar(antigos));
        }
        if (error) throw new Error(error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar esta caixinha." : error.message);
        return numerosCaixinha(data);
      },
      async bancos(perfilId) {
        const erro = (error) => new Error(/bancos_/.test(error.message || "") ? BANCO_DESATUALIZADO : error.message);
        const [cx, ct] = await Promise.all([
          sb.from("bancos_conexoes").select("*").eq("perfil_id", perfilId).order("criado_em"),
          sb.from("bancos_contas").select("*").eq("perfil_id", perfilId),
        ]);
        if (cx.error) throw erro(cx.error);
        if (ct.error) throw erro(ct.error);
        // O extrato vem em páginas de 1000 (o limite de cada leitura)
        const movimentos = [];
        for (let de = 0; de < 20000; de += 1000) {
          const { data, error } = await sb.from("bancos_movimentos").select("*").eq("perfil_id", perfilId).gte("data", desdeMovimentos())
            .order("data", { ascending: false }).order("id").range(de, de + 999);
          if (error) throw erro(error);
          movimentos.push(...data.map(numerosMovimentoBanco));
          if (data.length < 1000) break;
        }
        // Saldo de cada investimento mês a mês (tabela criada depois das outras: sem ela, sem o histórico)
        const ps = await sb.from("bancos_posicoes").select("*").eq("perfil_id", perfilId).gte("mes", desdeMovimentos().slice(0, 7)).order("mes");
        const posicoes = ps.error ? [] : (ps.data || []).map(numerosPosicaoBanco);
        return { conexoes: cx.data || [], contas: (ct.data || []).map(numerosContaBanco), movimentos, posicoes };
      },
      async salvarConexaoBanco(conexao) {
        const { id, ...campos } = limparConexaoBanco(conexao);
        const { data, error } = await (id ? sb.from("bancos_conexoes").update({ apelido: campos.apelido }).eq("id", id) : sb.from("bancos_conexoes").insert(campos)).select().single();
        if (error) throw new Error(error.code === "23505" ? CONEXAO_REPETIDA : /bancos_conexoes/.test(error.message) && /exist|schema cache/.test(error.message) ? BANCO_DESATUALIZADO
          : error.code === "42501" ? "Sem permissão para cadastrar bancos neste painel." : error.message);
        return data;
      },
      async apagarConexaoBanco(id) {
        const { error } = await sb.from("bancos_conexoes").delete().eq("id", id);
        falhou(error);
      },
      async revisarMovimentos(ids) {
        const agora = new Date().toISOString();
        for (let i = 0; i < ids.length; i += 200) {
          const { error } = await sb.from("bancos_movimentos").update({ revisado_em: agora }).in("id", ids.slice(i, i + 200));
          falhou(error);
        }
      },
      async pessoas() {
        const { data, error } = await sb.rpc("pessoas_financas");
        if (error) throw new Error(error.code === "PGRST202" || /pessoas_financas/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data || [];
      },
    },
    empresas: {
      async listar() {
        const { data, error } = await sb.from("empresas").select("*").order("ordem").order("nome");
        if (error) throw new Error(/empresas/.test(error.message) && /exist|schema cache/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data || [];
      },
      async salvar(empresa) {
        const linha = limparEmpresa(empresa);
        const consulta = empresa.id ? sb.from("empresas").update(linha).eq("id", empresa.id) : sb.from("empresas").insert(linha);
        const { data, error } = await consulta.select().single();
        if (error) {
          throw new Error(error.code === "23505" ? EMPRESA_REPETIDA
            : error.code === "42501" || error.code === "PGRST116" ? "Sem permissão para alterar as empresas." : error.message);
        }
        return data;
      },
      async remover(idEmpresa) {
        const { error } = await sb.from("empresas").delete().eq("id", idEmpresa);
        if (error) throw new Error(error.code === "23503" ? EMPRESA_COM_LANCAMENTOS : error.message);
      },
    },
    async listar() {
      const { data, error } = await sb.from("arts").select("*").order("fim", { ascending: true, nullsFirst: false });
      falhou(error);
      return (data || []).map((a) => ({ ...a, valor: a.valor === null ? null : Number(a.valor), taxa: a.taxa === null ? null : Number(a.taxa) }));
    },
    async salvar(art) {
      const [r] = await this.salvarVarios([art]);
      return r;
    },
    async salvarVarios(arts) {
      const { data, error } = await sb.from("arts").upsert(arts.map(linhaArt), { onConflict: "id" }).select();
      if (error) throw new Error(error.code === "23505" ? "Já existe uma ART com este número." : error.message);
      return data;
    },
    async remover(idArt) {
      const { data } = await sb.from("arts").select("pdf_path").eq("id", idArt).single();
      if (data && data.pdf_path) await sb.storage.from("arts").remove([data.pdf_path]);
      const { error } = await sb.from("arts").delete().eq("id", idArt);
      falhou(error);
    },
    async enviarPdf(art, arquivo) {
      const caminho = `pdf/${art.numero.replace(/[^\w.-]/g, "_")}.pdf`;
      const { error } = await sb.storage.from("arts").upload(caminho, comoPdf(arquivo), { upsert: true, contentType: "application/pdf" });
      falhou(error);
      return caminho;
    },
    async urlPdf(caminho) {
      const { data, error } = await sb.storage.from("arts").createSignedUrl(caminho, 600);
      falhou(error);
      return data.signedUrl;
    },
    caixa: {
      async config() {
        const { data, error } = await sb.from("caixa_config").select("*").eq("id", 1).maybeSingle();
        if (error) throw new Error(/caixa_config/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return numerosCaixa(data);
      },
      async salvarConfig(campos) {
        const { data, error } = await sb.from("caixa_config").upsert({ id: 1, ...limparConfigCaixa(campos) }, { onConflict: "id" }).select().single();
        if (error) throw new Error(error.code === "42501" ? "Sem permissão para alterar o caixa das empresas." : error.message);
        return numerosCaixa(data);
      },
      async enviarDocumento(arquivo) {
        const caminho = caminhoDocumento(arquivo.name);
        // Sem o tipo informado pelo navegador, vale o da extensão (o banco só aceita planilha, PDF e foto)
        const ext = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
        const tipo = arquivo.type || ext[String(arquivo.name).split(".").pop().toLowerCase()] || "application/octet-stream";
        const { error } = await sb.storage.from("caixa").upload(caminho, arquivo, { upsert: false, contentType: tipo });
        if (error) throw new Error(/mime|type/i.test(error.message) ? "Tipo de arquivo não aceito. Envie a planilha (.xlsx), um PDF ou uma foto (JPG ou PNG)." : error.message);
        return caminho;
      },
      async urlDocumento(caminho) {
        const { data, error } = await sb.storage.from("caixa").createSignedUrl(caminho, 600);
        falhou(error);
        return data.signedUrl;
      },
      async apagarDocumento(caminho) {
        const { error } = await sb.storage.from("caixa").remove([caminho]);
        falhou(error);
      },
    },
    portal: {
      async pedidos() {
        const { data, error } = await sb.rpc("meus_pedidos");
        if (error) throw new Error(/meus_pedidos/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map((d) => ({ ...d, valor: d.valor == null ? null : Number(d.valor) }));
      },
      async arts() {
        const { data, error } = await sb.rpc("minhas_arts");
        if (error) throw new Error(/minhas_arts/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data || [];
      },
      async arquivos() {
        const { data, error } = await sb.from("arquivos_cliente").select("*").order("criado_em", { ascending: false });
        if (error) throw new Error(/arquivos_cliente/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return (data || []).map((a) => numeros("arquivos_cliente", a));
      },
      async enviarArquivo(arquivo) {
        const caminho = caminhoDocumento(arquivo.name);
        const { error } = await sb.storage.from("clientes").upload(caminho, arquivo, { upsert: false, contentType: arquivo.type || "application/octet-stream" });
        if (error) throw new Error(/bucket/i.test(error.message) ? BANCO_DESATUALIZADO : /size|large/i.test(error.message) ? "Arquivo grande demais (até 50 MB)." : error.message);
        return caminho;
      },
      // Link temporário (10 minutos); com o nome, o navegador baixa em vez de abrir
      async urlArquivo(caminho, nome) {
        const { data, error } = await sb.storage.from("clientes").createSignedUrl(caminho, 600, nome ? { download: nome } : undefined);
        falhou(error);
        return data.signedUrl;
      },
      async apagarArquivo(caminho) {
        const { error } = await sb.storage.from("clientes").remove([caminho]);
        falhou(error);
      },
      async registrarDownload(idArquivo) {
        await sb.rpc("registrar_download", { p_id: idArquivo });
      },
      async convidar(email, nome) {
        const { data, error } = await sb.rpc("convidar_cliente", { p_email: email, p_nome: nome || null });
        if (error) throw new Error(/convidar_cliente/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data;
      },
      async emailsComConta(emails) {
        if (!emails.length) return [];
        const { data, error } = await sb.rpc("emails_com_conta", { p_emails: emails });
        if (error) return [];
        return data || [];
      },
    },
    // Arquivos dos projetos: uma pasta por projeto no espaço privado "projetos" (o banco confere quem tem o módulo)
    projetos: {
      async enviar(projetoId, arquivo) {
        if (arquivo.size > LIMITE_PROJETOS) throw new Error(`${arquivo.name}: arquivo grande demais (até 50 MB). Para vídeos e arquivos maiores, guarde no Google Drive e adicione o link.`);
        const caminho = `${projetoId}/${caminhoDocumento(arquivo.name)}`;
        const { error } = await sb.storage.from("projetos").upload(caminho, arquivo, { upsert: false, contentType: arquivo.type || "application/octet-stream" });
        if (error) throw new Error(/bucket/i.test(error.message) ? BANCO_DESATUALIZADO : /size|large/i.test(error.message) ? `${arquivo.name}: arquivo grande demais (até 50 MB).` : error.message);
        return caminho;
      },
      // Link temporário (10 minutos); com o nome, o navegador baixa em vez de abrir
      async url(caminho, nome) {
        const { data, error } = await sb.storage.from("projetos").createSignedUrl(caminho, 600, nome ? { download: nome } : undefined);
        falhou(error);
        return data.signedUrl;
      },
      async apagar(caminho) {
        const { error } = await sb.storage.from("projetos").remove([caminho]);
        falhou(error);
      },
    },
    // Veículos: pessoas para compartilhar e as notas fiscais e fotos (pasta com o id do veículo; o banco confere quem pode)
    veiculos: {
      async pessoas() {
        const { data, error } = await sb.rpc("pessoas_veiculos");
        if (error) throw new Error(error.code === "PGRST202" || /pessoas_veiculos/.test(error.message) ? BANCO_DESATUALIZADO : error.message);
        return data || [];
      },
      async enviarAnexo(veiculoId, arquivo) {
        const tipo = tipoAnexo(arquivo);
        if (!tipo) throw new Error("Tipo de arquivo não aceito. Envie PDF, foto (JPG, PNG, HEIC) ou o XML da nota.");
        if (arquivo.size > 20 * 1024 * 1024) throw new Error("Arquivo grande demais (até 20 MB).");
        const caminho = `${veiculoId}/${caminhoDocumento(arquivo.name)}`;
        const { error } = await sb.storage.from("veiculos").upload(caminho, arquivo, { upsert: false, contentType: tipo });
        if (error) throw new Error(/bucket/i.test(error.message) ? BANCO_DESATUALIZADO : /mime|type/i.test(error.message) ? "Tipo de arquivo não aceito." : error.message);
        return caminho;
      },
      async urlAnexo(caminho, nome) {
        const { data, error } = await sb.storage.from("veiculos").createSignedUrl(caminho, 600, nome ? { download: nome } : undefined);
        falhou(error);
        return data.signedUrl;
      },
      async apagarAnexo(caminho) {
        const { error } = await sb.storage.from("veiculos").remove([caminho]);
        falhou(error);
      },
    },
    colecao(nome) {
      return {
        async listar() {
          const { data, error } = await sb.from(nome).select("*");
          if (error && (nome.startsWith("veiculos") || nome.startsWith("projetos") || nome.startsWith("auditorias")) && (error.code === "42P01" || error.code === "PGRST205")) throw new Error(BANCO_DESATUALIZADO);
          falhou(error);
          return (data || []).map((x) => numeros(nome, x));
        },
        async salvar(obj) {
          const linha = limpar(nome, obj);
          if (!linha.id) delete linha.id;
          const { data, error } = await sb.from(nome).upsert(linha).select().single();
          falhou(error);
          return numeros(nome, data);
        },
        async remover(idItem) {
          const { error } = await sb.from(nome).delete().eq("id", idItem);
          falhou(error);
        },
      };
    },
    async tratados() {
      const { data, error } = await sb.from("alertas").select("art_id, marco").not("lido_em", "is", null);
      falhou(error);
      return new Set((data || []).map((a) => `${a.art_id}:${a.marco}`));
    },
    async marcarTratado(alerta) {
      const { error } = await sb.from("alertas").upsert(
        { art_id: alerta.art.id, marco: alerta.marco, mensagem: alerta.mensagem, lido_em: new Date().toISOString() },
        { onConflict: "art_id,marco" }
      );
      falhou(error);
    },
  };
}
