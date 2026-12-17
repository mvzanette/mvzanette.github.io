// Regras do módulo Manutenções (antes "Veículos pessoais"; arquivos e tabelas continuam com o nome veiculos*). Vale para
// veículos e para qualquer item com manutenção periódica (bike, filtro de água, ar-condicionado, casa...): situação dos marcadores (leituras de km e horas) e das preventivas (por tempo,
// km ou horas, o que vencer primeiro), alertas e totais das despesas.
// Usado pela área restrita (navegador) e pela rotina diária de e-mails (Node, ferramentas/alertas-veiculos.mjs):
// não depende da página.

export const PRAZO_MARCADOR = 90; // dias: pelo menos uma leitura de km/horas a cada 3 meses
export const AVISO_MARCADOR = 75; // a partir daqui o site já pede a leitura
export const AVISO_DIAS_PADRAO = 30; // antecedência do aviso no tempo, quando a preventiva não diz
export const AVISO_KM_PADRAO = 2000; // antecedência em km, quando a preventiva não diz (no máximo metade do intervalo)
export const AVISO_FRACAO_PADRAO = 0.1; // antecedência em horas: 10% do intervalo, quando a preventiva não diz

// Tipos de item, por grupo. Os motorizados têm placa, renavam e combustível; o medidor sugerido vem do tipo.
export const GRUPOS_TIPO = [
  ["Veículos e máquinas", [["carro", "Carro"], ["moto", "Moto"], ["caminhonete", "Caminhonete"], ["caminhao", "Caminhão"],
    ["trator", "Trator"], ["barco", "Barco / jet ski"], ["gerador", "Gerador"], ["maquina", "Máquina"]]],
  ["Esporte e lazer", [["bicicleta", "Bicicleta"], ["esporte", "Equipamento esportivo"], ["piscina", "Piscina"]]],
  ["Casa", [["filtro", "Filtro / purificador de água"], ["ar_condicionado", "Ar-condicionado"], ["eletrodomestico", "Eletrodoméstico"],
    ["casa", "Casa / imóvel"], ["jardim", "Jardim"]]],
  ["Outros", [["equipamento", "Equipamento / ferramenta"], ["eletronico", "Eletrônico"], ["outro", "Outro"]]],
];
export const TIPOS_VEICULO = GRUPOS_TIPO.flatMap(([, l]) => l);
export const MOTORIZADOS = ["carro", "moto", "caminhonete", "caminhao", "trator", "barco", "gerador", "maquina"];
export const ehMotorizado = (v) => MOTORIZADOS.includes(v && v.tipo);
export const MEDIDOR_PADRAO = { carro: "km", moto: "km", caminhonete: "km", caminhao: "km", trator: "horas", barco: "horas", gerador: "horas", maquina: "horas" };
export const medidorPadrao = (tipo) => MEDIDOR_PADRAO[tipo] || "tempo";
export const MEDIDORES = [["tempo", "Somente por tempo (sem leitura)"], ["km", "Por tempo e quilometragem (hodômetro)"],
  ["horas", "Por tempo e horas de uso (horímetro)"], ["ambos", "Por tempo, quilometragem e horas"]];
export const TIPOS_SERVICO = [
  ["preventiva", "Manutenção preventiva"], ["corretiva", "Manutenção corretiva"], ["peca", "Troca de peça"], ["despesa", "Outra despesa"],
];
export const CATEGORIAS_DESPESA = [
  "Combustível", "IPVA e licenciamento", "Seguro", "Pneus", "Lavagem e estética", "Estacionamento e pedágio", "Multas",
  "Acessórios", "Documentação", "Outros",
];
// Preventivas comuns, para começar rápido (o intervalo de cada uma vem do manual do veículo)
export const SUGESTOES_PREVENTIVA = [
  "Troca de óleo do motor e filtro", "Filtro de ar", "Filtro de combustível", "Filtro de cabine (ar-condicionado)",
  "Fluido de freio", "Pastilhas e discos de freio", "Correia dentada", "Líquido de arrefecimento", "Velas de ignição",
  "Alinhamento e balanceamento", "Rodízio de pneus", "Bateria", "Revisão geral", "Relação (corrente, coroa e pinhão)",
  "Óleo hidráulico", "Óleo da transmissão", "Graxa / lubrificação",
];

// Sugestões de atividade para os itens que não são veículos
export const SUGESTOES_OUTROS = [
  "Revisão anual", "Revisão geral", "Troca do refil", "Limpeza dos filtros", "Higienização", "Lubrificação da corrente",
  "Troca de pneus / câmaras", "Pastilhas de freio", "Regulagem de câmbio e freios", "Sangria do freio hidráulico",
  "Limpeza e inspeção", "Troca de pilhas / bateria", "Dedetização", "Limpeza da caixa d'água", "Limpeza de calhas",
  "Revisão do gás", "Recarga do extintor", "Tratamento da água", "Poda e adubação",
];

export const sugestoesPara = (v) => (!v || ehMotorizado(v) ? SUGESTOES_PREVENTIVA : SUGESTOES_OUTROS);

// Planos de manutenção: um conjunto de atividades de um veículo (detalhado, ex.: o plano do manual) ou um item só
// (simples, ex.: "Revisão a cada 5.000 km"). Cada atividade é uma preventiva (veiculos_planos) ligada ao plano.
export const ACOES = [
  ["inspecionar", "Inspecionar / verificar"], ["trocar", "Trocar"], ["limpar", "Limpar"], ["ajustar", "Ajustar"],
  ["lubrificar", "Lubrificar"], ["completar", "Completar nível"], ["revisar", "Revisão completa"], ["outro", "Outro"],
];
export const ROTULO_ACAO = Object.fromEntries(ACOES.map(([k, v]) => [k, v.split(" / ")[0]]));
export const TIPOS_PLANO = [["detalhado", "Detalhado: uma linha por atividade"], ["simples", "Simples: um item só (ex.: revisão a cada 5.000 km)"]];
export const CONTAGENS = [
  ["ultima", "A partir da última vez feita"],
  ["calendario", "Pelo calendário fixo desde o início (revisões de concessionária)"],
];

// Modelos prontos para começar um plano. Elite 125 2025+: Manual do Proprietário Honda Elite 125 (2025), D2203-MAN-1357,
// Tabela de Manutenção p. 47–49 (km) e calendário de revisões (1.000 km ou 6 meses, 6.000 km ou 12 meses e depois a cada
// 6.000 km ou 6 meses). O tempo de cada atividade segue esse calendário: a coluna de 6.000 km é a revisão de 12 meses,
// a de 12.000 km a de 18 meses e assim por diante (cada 6.000 km = 6 meses).
const it = (nome, acao, primeira_km, primeira_meses, intervalo_km, intervalo_meses, observacao = null) =>
  ({ nome, acao, primeira_km, primeira_meses, intervalo_km, intervalo_meses, observacao });
export const MODELOS_PLANO = [
  {
    id: "elite125-2025", nome: "Plano do manual – Honda Elite 125 (2025 em diante)", tipo: "detalhado", contagem: "calendario",
    fonte: "Manual do Proprietário Honda Elite 125 (2025), D2203-MAN-1357, Tabela de Manutenção p. 47–49",
    observacao: "Antes de pilotar: nível de combustível, nível do óleo do motor (completar se preciso), luzes e buzina. " +
      "Uso severo (poeira, lama, chuva, acelerações fortes): filtro de ar e respiro com mais frequência. " +
      "O tempo de cada atividade segue o calendário de revisões do manual (cada 6.000 km = 6 meses; a 1ª de 6.000 km é aos 12 meses).",
    itens: [
      it("Sistema de diagnóstico Honda", "inspecionar", 1000, 6, 6000, 6, "Nota 7: requer habilidade mecânica."),
      it("Linha de combustível", "inspecionar", 6000, 12, 6000, 6),
      it("Acelerador", "inspecionar", 6000, 12, 6000, 6),
      it("Filtro de ar", "trocar", 18000, 24, 18000, 18, "Nota 3: mais frequente com poeira, lama ou umidade."),
      it("Respiro do motor", "limpar", 6000, 12, 6000, 6, "Nota 4: mais frequente com chuva ou acelerações fortes."),
      it("Vela de ignição", "inspecionar", 6000, 12, 12000, 12, "Verifica aos 6.000, 18.000, 30.000 km; troca nos intermediários."),
      it("Vela de ignição", "trocar", 12000, 18, 12000, 12),
      it("Folga das válvulas", "inspecionar", 6000, 12, 6000, 6),
      it("Óleo do motor", "trocar", 1000, 6, 6000, 6, "Notas 5 e 6: verificar o nível antes de pilotar; trocar pelo menos uma vez por ano."),
      it("Tela do filtro de óleo do motor", "limpar", 12000, 18, 12000, 12),
      it("Marcha lenta", "inspecionar", 1000, 6, 6000, 6),
      it("Sistema de controle de emissões evaporativas", "inspecionar", 18000, 24, 18000, 18),
      it("Correia de transmissão", "inspecionar", 12000, 18, 24000, 24, "Verifica aos 12.000 e 36.000 km; troca aos 24.000 km."),
      it("Correia de transmissão", "trocar", 24000, 30, 24000, 24),
      it("Óleo da transmissão final", "trocar", null, 24, null, 24, "A cada 2 anos. Nota 7: requer habilidade mecânica."),
      it("Bateria", "inspecionar", 6000, 12, 6000, 6),
      it("Fluido de freio", "inspecionar", 6000, 12, 6000, 6),
      it("Fluido de freio", "trocar", null, 24, null, 24, "A cada 2 anos. Nota 7: requer habilidade mecânica."),
      it("Pastilhas e sapatas de freio (desgaste)", "inspecionar", 6000, 12, 6000, 6),
      it("Sistema de freio", "inspecionar", 1000, 6, 6000, 6),
      it("Trava do freio traseiro (funcionamento)", "inspecionar", 6000, 12, 6000, 6),
      it("Facho do farol", "inspecionar", 6000, 12, 6000, 6),
      it("Sapatas da embreagem (desgaste)", "inspecionar", 12000, 18, 12000, 12, "Nota 7: requer habilidade mecânica."),
      it("Cavalete lateral", "inspecionar", 6000, 12, 6000, 6),
      it("Suspensões", "inspecionar", 6000, 12, 6000, 6),
      it("Porcas, parafusos e fixações", "inspecionar", 1000, 6, 12000, 12, "Verifica aos 1.000 km e depois a cada 12.000 km."),
      it("Rodas e pneus", "inspecionar", 6000, 12, 6000, 6, "Nota 7: requer habilidade mecânica."),
      it("Rolamentos da coluna de direção", "inspecionar", 12000, 18, 12000, 12, "Nota 7: requer habilidade mecânica."),
    ],
  },
  {
    id: "elite125-2025-simples", nome: "Revisão periódica Honda Elite 125 (2025 em diante)", tipo: "simples", contagem: "calendario",
    fonte: "Manual do Proprietário Honda Elite 125 (2025): revisões aos 1.000 km ou 6 meses, 6.000 km ou 12 meses e depois a cada 6.000 km ou 6 meses",
    observacao: "Dar baixa a cada revisão feita na concessionária.",
    itens: [it("Revisão periódica na concessionária", "revisar", 1000, 6, 6000, 6)],
  },
  {
    id: "bike-anual", nome: "Revisão anual da bike", tipo: "simples", contagem: "ultima", fonte: null,
    observacao: "Só por tempo: dar baixa a cada revisão. Antes de pedalar: pneus calibrados, freios e corrente lubrificada.",
    itens: [it("Revisão anual da bike", "revisar", null, null, null, 12)],
  },
  {
    id: "bike-detalhado", nome: "Bike – plano detalhado (exemplo)", tipo: "detalhado", contagem: "ultima", fonte: null,
    observacao: "Exemplo para ajustar ao uso. Uso intenso ou com chuva pede intervalos menores.",
    itens: [
      it("Revisão completa (oficina)", "revisar", null, null, null, 12),
      it("Corrente", "lubrificar", null, null, null, 1),
      it("Pneus e câmaras", "inspecionar", null, null, null, 3),
      it("Pastilhas / sapatas de freio", "inspecionar", null, null, null, 3),
      it("Câmbio e freios", "ajustar", null, null, null, 6),
    ],
  },
  {
    id: "filtro-agua", nome: "Filtro de água – troca do refil", tipo: "simples", contagem: "ultima", fonte: null,
    observacao: "Confira no manual do filtro: o intervalo comum é de 6 meses (ou antes, se a vazão cair ou o gosto mudar).",
    itens: [it("Troca do refil do filtro de água", "trocar", null, null, null, 6)],
  },
  {
    id: "ar-condicionado", nome: "Ar-condicionado – limpeza e higienização", tipo: "detalhado", contagem: "ultima", fonte: null,
    observacao: "Intervalos de referência para uso residencial; uso contínuo pede limpeza mais frequente.",
    itens: [
      it("Filtros de ar", "limpar", null, null, null, 1),
      it("Higienização completa (técnico)", "limpar", null, null, null, 6),
      it("Revisão do aparelho e do gás", "inspecionar", null, null, null, 12),
    ],
  },
  {
    id: "anual-generico", nome: "Revisão anual", tipo: "simples", contagem: "ultima", fonte: null, observacao: null,
    itens: [it("Revisão anual", "revisar", null, null, null, 12)],
  },
  {
    id: "simples-5000", nome: "Manutenção preventiva 5.000 km", tipo: "simples", contagem: "ultima", fonte: null,
    observacao: "Ajuste o intervalo ao manual do veículo.",
    itens: [it("Manutenção preventiva 5.000 km", "revisar", null, null, 5000, 6)],
  },
  {
    id: "basico-detalhado", nome: "Plano básico (exemplo detalhado)", tipo: "detalhado", contagem: "ultima", fonte: null,
    observacao: "Exemplo para editar: troque os intervalos pelos do manual do veículo.",
    itens: [
      it("Óleo do motor", "trocar", null, null, 5000, 12),
      it("Filtro de óleo", "trocar", null, null, 10000, 12),
      it("Filtro de ar", "trocar", null, null, 10000, 12),
      it("Fluido de freio", "trocar", null, null, null, 24),
      it("Pneus e calibragem", "inspecionar", null, null, 5000, 6),
    ],
  },
];

const DIA = 86400000;
// Medidor: tempo (só datas, sem leitura), km, horas ou ambos. Sem item escolhido, os campos de km aparecem.
const usaKm = (v) => !v || !v.medidor || v.medidor === "km" || v.medidor === "ambos";
const usaHoras = (v) => !!v && (v.medidor === "horas" || v.medidor === "ambos");
const usaLeitura = (v) => !v || v.medidor !== "tempo";
export { usaKm, usaHoras, usaLeitura };

export function hojeISO(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}
export const diasEntre = (de, ate) => Math.round((Date.parse(ate + "T00:00:00Z") - Date.parse(de + "T00:00:00Z")) / DIA);
export const somarDias = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + Math.round(n) * DIA).toISOString().slice(0, 10);
export function somarMeses(iso, meses) {
  const inteiros = Math.floor(meses);
  const [a, m, d] = iso.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + inteiros, 1));
  const fimMes = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, fimMes));
  const base = alvo.toISOString().slice(0, 10);
  return meses > inteiros ? somarDias(base, (meses - inteiros) * 30.4) : base;
}
export const dataBR = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");
const n = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
export const numBR = (v, casas = 0) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas }));
export const kmBR = (v) => (v == null ? "—" : `${numBR(v)} km`);
export const horasBR = (v) => (v == null ? "—" : `${numBR(v, 1)} h`);
const plural = (q, um, varios) => `${numBR(q)} ${Math.abs(q) === 1 ? um : varios}`;
export const textoDias = (d) => (d === 0 ? "hoje" : d > 0 ? `em ${plural(d, "dia", "dias")}` : `há ${plural(-d, "dia", "dias")}`);

// Todas as leituras de um veículo: os marcadores e os km/horas anotados nos serviços, da mais antiga para a mais nova
export function leiturasDo(veiculoId, marcadores = [], servicos = []) {
  const de = (x) => x.veiculo_id === veiculoId && x.data && (n(x.km) != null || n(x.horas) != null);
  return [
    ...marcadores.filter(de).map((m) => ({ data: m.data, km: n(m.km), horas: n(m.horas), origem: "marcador", id: m.id })),
    ...servicos.filter(de).map((s) => ({ data: s.data, km: n(s.km), horas: n(s.horas), origem: "servico", id: s.id })),
  ].sort((a, b) => a.data.localeCompare(b.data) || (a.km ?? 0) - (b.km ?? 0));
}

// Leitura atual: a última data com leitura e os maiores km e horas já anotados (hodômetro e horímetro só sobem)
export function leituraAtual(leituras) {
  if (!leituras.length) return null;
  const maior = (campo) => {
    const vals = leituras.filter((l) => l[campo] != null);
    if (!vals.length) return { valor: null, data: null };
    const top = vals.reduce((a, b) => (b[campo] >= a[campo] ? b : a));
    return { valor: top[campo], data: top.data };
  };
  const km = maior("km"), horas = maior("horas");
  return { data: leituras[leituras.length - 1].data, km: km.valor, kmData: km.data, horas: horas.valor, horasData: horas.data };
}

// Uso médio por dia (km/dia e h/dia), com as leituras do último ano (precisa de pelo menos 14 dias entre a primeira e a última)
export function ritmo(leituras, hoje = hojeISO()) {
  const recentes = leituras.filter((l) => diasEntre(l.data, hoje) <= 400);
  const calc = (campo) => {
    const vals = recentes.filter((l) => l[campo] != null);
    if (vals.length < 2) return null;
    const a = vals[0], b = vals[vals.length - 1];
    const dias = diasEntre(a.data, b.data);
    if (dias < 14 || b[campo] <= a[campo]) return null;
    return (b[campo] - a[campo]) / dias;
  };
  return { kmDia: calc("km"), horasDia: calc("horas") };
}

// Marcador: ok · atualizar (passou de 75 dias) · atrasado (passou de 3 meses) · sem (nenhuma leitura)
export function situacaoMarcador(atual, hoje = hojeISO()) {
  if (!atual) return { estado: "sem", dias: null, texto: "Nenhuma leitura de km/horas ainda" };
  const dias = diasEntre(atual.data, hoje);
  const limite = somarDias(atual.data, PRAZO_MARCADOR);
  if (dias > PRAZO_MARCADOR) return { estado: "atrasado", dias, limite, texto: `Última leitura há ${plural(dias, "dia", "dias")}: passou dos 3 meses` };
  if (dias >= AVISO_MARCADOR) return { estado: "atualizar", dias, limite, texto: `Leitura vence ${textoDias(diasEntre(hoje, limite))} (${dataBR(limite)})` };
  return { estado: "ok", dias, limite, texto: `Última leitura há ${plural(dias, "dia", "dias")}` };
}

// Última vez que a preventiva foi feita: o serviço mais recente ligado a ela ou, sem serviço, a informada no cadastro
// Sem nenhuma das duas, vale o início do plano de manutenção (data, km e horas de quando o veículo começou a contar;
// sem data, a de aquisição do veículo): a primeira vez é contada a partir dele.
export function ultimaDoPlano(plano, servicos = [], programa = null, veiculo = null) {
  const feitos = servicos.filter((s) => s.veiculo_id === plano.veiculo_id && (s.planos || []).includes(plano.id))
    .sort((a, b) => b.data.localeCompare(a.data) || (n(b.km) ?? 0) - (n(a.km) ?? 0));
  if (feitos.length) return { data: feitos[0].data, km: n(feitos[0].km), horas: n(feitos[0].horas), servico: feitos[0], vezes: feitos.length };
  if (plano.ultima_data || n(plano.ultima_km) != null || n(plano.ultima_horas) != null)
    return { data: plano.ultima_data || null, km: n(plano.ultima_km), horas: n(plano.ultima_horas), servico: null, vezes: 0 };
  const ini = inicioDoPrograma(programa, veiculo);
  if (ini) return { ...ini, servico: null, vezes: 0, inicio: true };
  return null;
}
// Referência da última vez feita: a reprogramação (adiada_para) vale enquanto a última vez continuar a mesma; com uma
// nova baixa, o vencimento volta à regra normal do plano.
export const refUltima = (u) => (u ? `${u.data || ""}|${u.km ?? ""}|${u.horas ?? ""}` : "");
export const reprogramacaoValida = (plano, ultima) => !!(plano.adiada_para && plano.adiada_ref != null && plano.adiada_ref === refUltima(ultima));

export function inicioDoPrograma(programa, veiculo = null) {
  if (!programa) return null;
  const data = programa.inicio_data || (veiculo && veiculo.aquisicao) || null;
  const km = n(programa.inicio_km), horas = n(programa.inicio_horas);
  return data || km != null || horas != null ? { data, km, horas } : null;
}

// Próximo vencimento num critério (meses, km ou horas). Contando da última vez: última + intervalo (da primeira vez, se
// ainda não foi feita: início + "1ª vez"). Pelo calendário fixo: a próxima data/marca da sequência início + 1ª vez +
// k × intervalo depois da última vez feita. Feita pouco antes da marca (até 25% do intervalo, no máximo a folga: 45 dias,
// 1.000 km ou 25 h), ela já vale para aquela marca.
export const FOLGA_CALENDARIO = { meses: 1.5, km: 1000, horas: 25 };
export function proximoAlvo({ base, inicio = null, primeira = null, intervalo, calendario = false, somar, folgaMax = Infinity }) {
  const prim = primeira ?? intervalo;
  if (base.inicio) return somar(base.valor, prim);
  if (!calendario || inicio == null) return somar(base.valor, intervalo);
  const folga = somar(base.valor, Math.min(intervalo * 0.25, folgaMax));
  let alvo = somar(inicio, prim);
  for (let k = 1; k < 2000 && !(alvo > folga); k++) alvo = somar(inicio, prim + k * intervalo);
  return alvo;
}

const ORDEM = { vencida: 3, proxima: 2, ok: 1, sem: 0 };
export const avisoKm = (p) => n(p.aviso_km) ?? (n(p.intervalo_km) ? Math.min(AVISO_KM_PADRAO, Math.round(n(p.intervalo_km) / 2)) : null);
export const avisoHoras = (p) => n(p.aviso_horas) ?? (n(p.intervalo_horas) ? Math.round(n(p.intervalo_horas) * AVISO_FRACAO_PADRAO * 10) / 10 : null);
export const avisoDias = (p) => n(p.aviso_dias) ?? AVISO_DIAS_PADRAO;

// Situação de uma preventiva: a última, a próxima (data, km, horas), quanto falta em cada critério e o estado
// (vencida · proxima · ok · sem = falta informar quando foi feita). Vale o critério que vencer primeiro.
export function situacaoPlano(plano, veiculo, { servicos = [], atual = null, uso = {}, hoje = hojeISO(), programa = null } = {}) {
  const ultima = ultimaDoPlano(plano, servicos, programa, veiculo);
  const r = { plano, programa, ultima, proxima: {}, criterios: [], estado: "sem", previsao: null };
  const cal = !!programa && programa.contagem === "calendario";
  const ini = inicioDoPrograma(programa, veiculo) || {};
  const alvo = (campo, valor, inicio, intervalo, somar) => proximoAlvo({ base: { valor, inicio: ultima.inicio }, inicio, calendario: cal,
    primeira: n(plano[`primeira_${campo}`]), intervalo, somar, folgaMax: FOLGA_CALENDARIO[campo] });
  const somaNum = (a, b) => Math.round((a + b) * 10) / 10;
  if (!ultima) {
    r.texto = "Informe quando foi feita pela última vez";
    return r;
  }
  const meses = n(plano.intervalo_meses), ikm = usaKm(veiculo) ? n(plano.intervalo_km) : null, ih = usaHoras(veiculo) ? n(plano.intervalo_horas) : null;
  const est = (falta, aviso) => (falta <= 0 ? "vencida" : falta <= aviso ? "proxima" : "ok");
  let dataNormal = meses && ultima.data ? alvo("meses", ultima.data, ini.data || null, meses, somarMeses) : null;
  // Reprogramada: a data escolhida substitui o prazo por tempo até a próxima baixa (o km e as horas continuam valendo)
  if (reprogramacaoValida(plano, ultima)) r.reprogramada = { para: plano.adiada_para, antes: dataNormal, motivo: plano.adiada_motivo || null, em: plano.adiada_em || null };
  const data = r.reprogramada ? r.reprogramada.para : dataNormal;
  if (data) {
    const falta = diasEntre(hoje, data);
    r.proxima.data = data;
    const verbo = r.reprogramada ? "reprogramada para" : falta < 0 ? "venceu em" : "vence em";
    r.criterios.push({ tipo: "tempo", falta, estado: est(falta, avisoDias(plano)), quando: data,
      texto: `${verbo} ${dataBR(data)} (${textoDias(falta)})${r.reprogramada && r.reprogramada.antes ? `, era ${dataBR(r.reprogramada.antes)}` : ""}` });
  }
  if (ikm && ultima.km != null) {
    const alvoKm = alvo("km", ultima.km, ini.km ?? null, ikm, somaNum);
    r.proxima.km = alvoKm;
    if (atual && atual.km != null) {
      const falta = alvoKm - atual.km;
      const quando = uso.kmDia && falta > 0 ? somarDias(hoje, falta / uso.kmDia) : null;
      r.criterios.push({ tipo: "km", falta, estado: est(falta, avisoKm(plano)), quando,
        texto: falta <= 0 ? `passou ${kmBR(-falta)} dos ${kmBR(alvoKm)}` : `faltam ${kmBR(falta)} (aos ${kmBR(alvoKm)})` });
    }
  }
  if (ih && ultima.horas != null) {
    const alvoH = alvo("horas", ultima.horas, ini.horas ?? null, ih, somaNum);
    r.proxima.horas = alvoH;
    if (atual && atual.horas != null) {
      const falta = alvoH - atual.horas;
      const quando = uso.horasDia && falta > 0 ? somarDias(hoje, falta / uso.horasDia) : null;
      r.criterios.push({ tipo: "horas", falta, estado: est(falta, avisoHoras(plano)), quando,
        texto: falta <= 0 ? `passou ${horasBR(-falta)} das ${horasBR(alvoH)}` : `faltam ${horasBR(falta)} (às ${horasBR(alvoH)})` });
    }
  }
  if (!r.criterios.length) {
    r.texto = ultima.km == null && ikm ? "Informe a quilometragem da última vez" : ultima.horas == null && ih ? "Informe as horas da última vez"
      : "Lance uma leitura de km/horas para calcular";
    return r;
  }
  // O critério que manda: o pior estado e, no empate, o que acontece primeiro (data prevista)
  const peso = (c) => (c.quando ? diasEntre(hoje, c.quando) : c.tipo === "tempo" ? c.falta : Infinity);
  const principal = [...r.criterios].sort((a, b) => ORDEM[b.estado] - ORDEM[a.estado] || peso(a) - peso(b))[0];
  r.estado = principal.estado;
  r.principal = principal;
  const datas = r.criterios.map((c) => c.quando).filter(Boolean).sort();
  r.previsao = datas[0] || null; // data prevista da próxima (pelo tempo ou pelo ritmo de uso)
  r.texto = `${{ tempo: "Tempo", km: "Km", horas: "Horas" }[principal.tipo]}: ${principal.texto}`;
  return r;
}

export const ROTULO_ESTADO = { vencida: "Vencida", proxima: "Próxima", ok: "Em dia", sem: "Sem base" };
export const CLASSE_ESTADO = { vencida: "s-vencida", proxima: "s-vencendo", ok: "s-ativa", sem: "s-sem-data" };
export const ROTULO_MARCADOR = { atrasado: "Leitura atrasada", atualizar: "Atualizar leitura", ok: "Leitura em dia", sem: "Sem leitura", nao: "Só por tempo" };
export const CLASSE_MARCADOR = { atrasado: "s-vencida", atualizar: "s-vencendo", ok: "s-ativa", sem: "s-sem-data", nao: "s-ativa" };

// Quadro completo de um veículo: leituras, leitura atual, ritmo de uso, marcador e preventivas
// (programas = planos de manutenção; uma atividade de plano desativado não conta)
export function quadroVeiculo(veiculo, { marcadores = [], planos = [], servicos = [], programas = [], hoje = hojeISO() } = {}) {
  const leituras = leiturasDo(veiculo.id, marcadores, servicos);
  const atual = leituraAtual(leituras);
  const uso = ritmo(leituras, hoje);
  // Só por tempo: não há leitura a lançar nem prazo de 3 meses
  const marcador = usaLeitura(veiculo) ? situacaoMarcador(atual, hoje) : { estado: "nao", dias: null, texto: "Controle só por tempo" };
  const doVeiculo = servicos.filter((s) => s.veiculo_id === veiculo.id);
  const progs = programas.filter((g) => g.veiculo_id === veiculo.id);
  const programaDe = (p) => (p.plano_manutencao_id && progs.find((g) => g.id === p.plano_manutencao_id)) || null;
  const preventivas = planos.filter((p) => p.veiculo_id === veiculo.id && p.ativo !== false && (programaDe(p) || {}).ativo !== false)
    .map((p) => situacaoPlano(p, veiculo, { servicos: doVeiculo, atual, uso, hoje, programa: programaDe(p) }))
    .sort((a, b) => ORDEM[b.estado] - ORDEM[a.estado] || String(a.previsao || "9999").localeCompare(String(b.previsao || "9999")));
  const paradas = progs.filter((g) => g.ativo !== false)
    .map((g) => ({ programa: g, ...proximaParada(preventivas.filter((p) => p.programa && p.programa.id === g.id), hoje) }));
  const estado = veiculo.ativo === false ? "inativo"
    : preventivas.some((p) => p.estado === "vencida") || marcador.estado === "atrasado" ? "vencida"
    : preventivas.some((p) => p.estado === "proxima") || marcador.estado === "atualizar" ? "proxima" : "ok";
  return { veiculo, leituras, atual, uso, marcador, preventivas, paradas, estado };
}

// Próxima parada de um plano de manutenção: o que vence primeiro (pior situação e, no empate, a data prevista) e as
// atividades que vencem junto (até 30 dias ou 1.000 km / 50 h depois dela, ou já vencidas/próximas).
const quandoDe = (s) => [s.proxima.data, s.previsao].filter(Boolean).sort()[0] || null;
export function proximaParada(situacoes, hoje = hojeISO()) {
  const comBase = situacoes.filter((s) => s.estado !== "sem");
  const semBase = situacoes.length - comBase.length;
  if (!comBase.length) return { itens: [], semBase, estado: situacoes.length ? "sem" : "ok", texto: situacoes.length ? "Informe quando foi feita pela última vez" : "Sem atividades" };
  const lider = [...comBase].sort((a, b) => ORDEM[b.estado] - ORDEM[a.estado] || String(quandoDe(a) || "9999").localeCompare(String(quandoDe(b) || "9999"))
    || (a.proxima.km ?? Infinity) - (b.proxima.km ?? Infinity))[0];
  const data = quandoDe(lider), km = lider.proxima.km ?? null, horas = lider.proxima.horas ?? null;
  const limData = data ? somarDias(data, 30) : null;
  const itens = comBase.filter((s) => s === lider || s.estado === "vencida" || (lider.estado !== "ok" && s.estado === "proxima")
    || (limData && quandoDe(s) && quandoDe(s) <= limData) || (km != null && s.proxima.km != null && s.proxima.km <= km + 1000)
    || (horas != null && s.proxima.horas != null && s.proxima.horas <= horas + 50));
  const estado = itens.reduce((e, s) => (ORDEM[s.estado] > ORDEM[e] ? s.estado : e), "ok");
  const quando = [data ? `${data < hoje ? "desde" : "até"} ${dataBR(data)}` : "", km != null ? `aos ${kmBR(km)}` : "", horas != null ? `às ${horasBR(horas)}` : ""].filter(Boolean).join(" ou ");
  return { itens, lider, data, km, horas, estado, semBase, texto: `${quando || "—"}: ${itens.length} ${itens.length === 1 ? "atividade" : "atividades"}` };
}

// Alertas (tela e e-mail): preventivas vencidas e próximas, leituras atrasadas ou perto do prazo e veículos sem leitura.
// A chave identifica o aviso (o e-mail não repete a mesma chave): muda quando a preventiva é feita ou há leitura nova.
export function alertasVeiculos(quadros, hoje = hojeISO()) {
  const semana = semanaISO(hoje);
  const lista = [];
  for (const q of quadros) {
    if (q.veiculo.ativo === false) continue;
    const v = q.veiculo;
    if (q.marcador.estado === "atrasado" || q.marcador.estado === "atualizar" || q.marcador.estado === "sem") {
      const base = q.atual ? q.atual.data : "nunca";
      lista.push({ tipo: "marcador", gravidade: q.marcador.estado === "atrasado" ? "vencida" : "proxima", veiculo: v, vence: q.marcador.limite || null,
        titulo: q.marcador.estado === "sem" ? `${v.nome}: lance a primeira leitura de ${medidorTexto(v)}` : `${v.nome}: ${ROTULO_MARCADOR[q.marcador.estado].toLowerCase()} de ${medidorTexto(v)}`,
        texto: q.marcador.texto + ". A leitura precisa ser feita pelo menos a cada 3 meses.",
        chave: `m:${v.id}:${base}:${q.marcador.estado}${q.marcador.estado === "atrasado" ? ":" + semana : ""}` });
    }
    // Atividades de um plano de manutenção viram um aviso só por plano (a parada), com a lista do que fazer
    const porPrograma = new Map();
    for (const p of q.preventivas) {
      if (!p.programa || (p.estado !== "vencida" && p.estado !== "proxima")) continue;
      if (!porPrograma.has(p.programa.id)) porPrograma.set(p.programa.id, []);
      porPrograma.get(p.programa.id).push(p);
    }
    for (const lista2 of porPrograma.values()) {
      const g = lista2[0].programa;
      const gravidade = lista2.some((p) => p.estado === "vencida") ? "vencida" : "proxima";
      const lider = [...lista2].sort((a, b) => ORDEM[b.estado] - ORDEM[a.estado] || String(quandoDe(a) || "9999").localeCompare(String(quandoDe(b) || "9999")))[0];
      const nomes = lista2.map((p) => `${p.plano.acao && p.plano.acao !== "revisar" ? `${ROTULO_ACAO[p.plano.acao] || ""} ` : ""}${p.plano.nome}`.trim());
      const base = lista2.map((p) => `${p.plano.id}/${p.ultima ? `${p.ultima.data || ""}/${p.ultima.km ?? ""}/${p.ultima.horas ?? ""}` : ""}`).sort().join(",");
      lista.push({ tipo: "programa", gravidade, veiculo: v, programa: g, planos: lista2.map((p) => p.plano), vence: quandoDe(lider),
        titulo: lista2.length === 1 && g.tipo === "simples" ? `${v.nome}: ${lista2[0].plano.nome} ${gravidade === "vencida" ? "vencida" : "está próxima"}`
          : `${v.nome}: ${g.nome}, ${lista2.length} ${lista2.length === 1 ? "atividade" : "atividades"} ${gravidade === "vencida" ? (lista2.length === 1 ? "vencida" : "vencidas") : (lista2.length === 1 ? "próxima" : "próximas")}`,
        texto: `${lider.texto}.${lista2.length > 1 || g.tipo !== "simples" ? ` Fazer: ${nomes.slice(0, 8).join(", ")}${nomes.length > 8 ? ` e mais ${nomes.length - 8}` : ""}.` : ""}`,
        chave: `g:${g.id}:${hashTexto(base)}:${gravidade}${gravidade === "vencida" ? ":" + semana : ""}` });
    }
    for (const p of q.preventivas) {
      if (p.programa || (p.estado !== "vencida" && p.estado !== "proxima")) continue;
      const base = p.ultima ? `${p.ultima.data || ""}/${p.ultima.km ?? ""}/${p.ultima.horas ?? ""}` : "";
      lista.push({ tipo: "preventiva", gravidade: p.estado, veiculo: v, plano: p.plano, vence: quandoDe(p),
        titulo: `${v.nome}: ${p.plano.nome} ${p.estado === "vencida" ? "vencida" : "está próxima"}`,
        texto: `${p.texto}.${p.ultima && p.ultima.data ? ` Última em ${dataBR(p.ultima.data)}${p.ultima.km != null ? ` com ${kmBR(p.ultima.km)}` : ""}${p.ultima.horas != null ? ` e ${horasBR(p.ultima.horas)}` : ""}.` : ""}`,
        chave: `p:${p.plano.id}:${base}:${p.estado}${p.estado === "vencida" ? ":" + semana : ""}` });
    }
  }
  return lista.sort((a, b) => ORDEM[b.gravidade] - ORDEM[a.gravidade]);
}
// Resumo curto de um texto (as chaves dos avisos guardadas no banco ficam pequenas)
export function hashTexto(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export const medidorTexto = (v) => (v.medidor === "horas" ? "horas" : v.medidor === "ambos" ? "km e horas" : v.medidor === "tempo" ? "só tempo" : "km");

// Semana do ano (AAAA-Www): o lembrete do que está vencido sai uma vez por semana
export function semanaISO(iso) {
  const d = new Date(iso + "T00:00:00Z");
  const dia = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dia + 3);
  const primeira = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const semana = 1 + Math.round(((d - primeira) / DIA - 3 + ((primeira.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

// Despesas: total por veículo, por tipo/categoria e por mês, num período (datas AAAA-MM-DD, inclusive)
export function resumoDespesas(servicos, { de = null, ate = null } = {}) {
  const dentro = servicos.filter((s) => n(s.valor) && (!de || s.data >= de) && (!ate || s.data <= ate));
  const somar = (chave) => {
    const m = new Map();
    for (const s of dentro) m.set(chave(s), (m.get(chave(s)) || 0) + n(s.valor));
    return [...m.entries()].map(([k, v]) => ({ chave: k, total: Math.round(v * 100) / 100 })).sort((a, b) => b.total - a.total);
  };
  return {
    total: Math.round(dentro.reduce((t, s) => t + n(s.valor), 0) * 100) / 100,
    n: dentro.length,
    porVeiculo: somar((s) => s.veiculo_id),
    porCategoria: somar(categoriaDe),
    porMes: somar((s) => s.data.slice(0, 7)).sort((a, b) => a.chave.localeCompare(b.chave)),
  };
}
export const categoriaDe = (s) => (s.tipo === "despesa" ? s.categoria || "Outros" : (TIPOS_SERVICO.find(([k]) => k === s.tipo) || [, "Serviço"])[1]);

// Custo por km rodado no período (quando há leituras de km no começo e no fim)
export function custoPorKm(total, leituras, de, ate) {
  const km = leituras.filter((l) => l.km != null && (!de || l.data >= de) && (!ate || l.data <= ate));
  if (km.length < 2) return null;
  const rodado = Math.max(...km.map((l) => l.km)) - Math.min(...km.map((l) => l.km));
  return rodado > 0 ? total / rodado : null;
}

// Quadros e alertas de todos os veículos que a pessoa vê (início e tarefas pendentes)
export async function carregarAlertasVeiculos(armazem, hoje = hojeISO()) {
  const ler = (nome) => armazem.colecao(nome).listar();
  const [veiculos, marcadores, planos, servicos, programas] = await Promise.all([
    ...["veiculos", "veiculos_marcadores", "veiculos_planos", "veiculos_servicos"].map(ler),
    ler("veiculos_planos_manutencao").catch(() => []), // antes de rodar o SQL dos planos de manutenção
  ]);
  const quadros = veiculos.filter((v) => v.ativo !== false).map((v) => quadroVeiculo(v, { marcadores, planos, servicos, programas, hoje }));
  return { quadros, alertas: alertasVeiculos(quadros, hoje) };
}

// Categoria do gasto nas Finanças pessoais pelo tipo do item: veículo → Transporte; bike e esporte → Saúde (Academia e
// esporte); eletrônico → Eletrônicos; casa, filtro, ar-condicionado, eletrodoméstico, jardim, piscina, equipamento e
// outros → Casa (Manutenção e reparos). "Outros" não serve: lá o lançamento fica "a classificar".
export function categoriaFinancas(v, s) {
  const tipo = v && v.tipo;
  if (!v || MOTORIZADOS.includes(tipo)) return { categoria: "Transporte", subcategoria: subcategoriaFinancas(s) };
  if (tipo === "bicicleta" || tipo === "esporte") return { categoria: "Saúde", subcategoria: "Academia e esporte" };
  if (tipo === "eletronico") return { categoria: "Eletrônicos", subcategoria: "Celular e informática" };
  return { categoria: "Casa", subcategoria: "Manutenção e reparos" };
}
export function subcategoriaFinancas(s) {
  if (s.tipo !== "despesa") return "Manutenção do carro";
  return { "Combustível": "Combustível", "Estacionamento e pedágio": "Estacionamento", "Pneus": "Manutenção do carro",
    "Lavagem e estética": "Manutenção do carro", "Acessórios": "Manutenção do carro" }[s.categoria] || s.categoria || "Manutenção do carro";
}
