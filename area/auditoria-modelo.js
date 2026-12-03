// Modelo da Auditoria de Fragilidade (area/auditoria.html): o método da planilha PT03, os checklists da visita
// inicial (PT01 e PT02), os temas sugeridos (todas as fragilidades do relatório PT03-01 a 23 e um tema para cada item
// dos checklists) e as referências técnicas que embasam cada sugestão de melhoria.
// Arquivo só de dados e contas, sem tela: a página e os testes usam as mesmas regras.

// ---------------------------------------------------------------------------------------------------------------------
// Método PT03: três critérios, cada classificação vale pontos, e o nível da fragilidade é a soma.
//   Criticidade: Alta 10 · Média 5 · Baixa 1      (o impacto na operação e no desempenho dos equipamentos)
//   Prazo:       Curto 10 · Médio 5 · Longo 1     (o tempo necessário para corrigir)
//   Atuação:     Corporativo 2 · Operação 1       (o tipo de intervenção exigida)
// Nível = de 3 a 22. Quanto maior, mais alta a prioridade de atuação.

export const CRITERIOS = [
  {
    id: "criticidade",
    titulo: "Criticidade",
    descricao: "O impacto que a fragilidade gera na operação e no desempenho dos equipamentos.",
    opcoes: [["Alta", 10], ["Média", 5], ["Baixa", 1]],
  },
  {
    id: "prazo",
    titulo: "Prazo",
    descricao: "O tempo necessário para corrigir a fragilidade.",
    opcoes: [["Curto", 10], ["Médio", 5], ["Longo", 1]],
  },
  {
    id: "atuacao",
    titulo: "Atuação",
    descricao: "O tipo de intervenção exigida para a correção.",
    opcoes: [["Corporativo", 2], ["Operação", 1]],
  },
];

export const TEXTO_METODO =
  "Para otimizar o processo e definir prioridades de atuação, as fragilidades identificadas são classificadas com base em três critérios: "
  + "Criticidade (Alta, Média e Baixa), Prazo (Longo, Médio e Curto) e Atuação (Corporativo ou Operação). "
  + "O nível da fragilidade é a soma dos pontos dos três critérios.";

export const NIVEL_MIN = 3;
export const NIVEL_MAX = 22;

export const pontos = (criterio, valor) => {
  const c = CRITERIOS.find((x) => x.id === criterio);
  const o = c && c.opcoes.find(([v]) => v === valor);
  return o ? o[1] : null;
};

// Nível da fragilidade (a mesma conta da célula E17 da planilha). Sem os três critérios: null.
export function nivel(f) {
  const p = CRITERIOS.map((c) => pontos(c.id, f && f[c.id]));
  return p.some((x) => x == null) ? null : p.reduce((a, b) => a + b, 0);
}

// Faixas de prioridade para leitura rápida do nível. Os resultados possíveis se agrupam naturalmente:
// 21–22 (Alta + Curto), 16–17 (Alta + Médio ou Média + Curto), 11–13 (Alta + Longo, Média + Médio, Baixa + Curto)
// e 3–8 (Média + Longo, Baixa + Médio, Baixa + Longo).
export const FAIXAS = [
  { id: "critica", titulo: "Crítica", min: 18, texto: "Atuar imediatamente: alto impacto e correção rápida." },
  { id: "alta", titulo: "Alta", min: 14, texto: "Programar já: alto impacto ou correção rápida." },
  { id: "media", titulo: "Média", min: 9, texto: "Planejar no ciclo de melhorias." },
  { id: "baixa", titulo: "Baixa", min: 0, texto: "Tratar quando houver oportunidade." },
];
export const faixa = (n) => (n == null ? null : FAIXAS.find((f) => n >= f.min));

export const SITUACOES = [["aberta", "Aberta"], ["andamento", "Em andamento"], ["concluida", "Concluída"]];

// ---------------------------------------------------------------------------------------------------------------------
// Checklists da visita inicial (PT01-00 e PT02-00, versão de 01/09/2024)

export const AVALIACOES = ["Ótimo", "Bom", "Regular"];

export const CHECKLISTS = [
  {
    id: "PT01",
    titulo: "PT01 – Manutenção preventiva, monitoramento e backlogs",
    secoes: [
      {
        n: "1", titulo: "Manutenção Preventiva", itens: [
          ["1.1", "Plano de Manutenção"],
          ["1.2", "Ferramental, dispositivos e equipamentos"],
          ["1.3", "Peças de reposição"],
          ["1.4", "Sistema de manutenção"],
          ["1.5", "Lançamento de horímetros"],
          ["1.6", "Geração do plano"],
          ["1.7", "Programação de execução"],
          ["1.8", "Acuracidade dos serviços"],
          ["1.9", "Cumprimento dos itens do plano"],
          ["1.10", "Oficina e instalações"],
        ],
      },
      {
        n: "2", titulo: "Monitoramento das Condições", itens: [
          ["2.1", "Inspeções dos operadores"],
          ["2.2", "Inspeções dos mecânicos"],
          ["2.3", "Análises de fluidos"],
          ["2.4", "Análises dos parâmetros: códigos de falhas e abusos operacionais"],
          ["2.5", "Identificação dos backlogs"],
        ],
      },
      {
        n: "3", titulo: "Gerenciamento dos backlogs", itens: [
          ["3.1", "Lançamento no sistema de manutenção – Abrir OS"],
          ["3.2", "Priorização do backlog"],
          ["3.3", "Identificação das peças necessárias"],
          ["3.4", "Levantamento do ferramental e dispositivos requeridos"],
          ["3.5", "Aprovisionamento da mão-de-obra"],
          ["3.6", "Pedido das peças e recursos adicionais"],
          ["3.7", "Planejamento do serviço"],
        ],
      },
    ],
  },
  {
    id: "PT02",
    titulo: "PT02 – Reparos e indicadores de performance",
    secoes: [
      {
        n: "1", titulo: "Reparo programado", itens: [
          ["1.1", "Identificação da janela de oportunidade"],
          ["1.2", "Planejar a execução"],
          ["1.3", "Executar os serviços"],
          ["1.4", "Lançar mão-de-obra, peças e materiais utilizados na OS"],
          ["1.5", "Encerrar OS"],
        ],
      },
      {
        n: "2", titulo: "Reparo não programado", itens: [
          ["2.1", "Abrir OS"],
          ["2.2", "Definição da estratégia de realização – campo/oficina/central"],
          ["2.3", "Lançar mão-de-obra, peças e materiais utilizados e encerrar OS"],
          ["2.4", "Análise da falha"],
          ["2.5", "Plano de ação"],
          ["2.6", "Melhoria do processo – Engenharia de Manutenção"],
        ],
      },
      {
        n: "3", titulo: "Indicadores de performance (por frota)", itens: [
          ["3.1", "Disponibilidade física – DF"],
          ["3.2", "Tempo médio entre falhas – MTBF"],
          ["3.3", "Tempo médio de reparo – MTTR"],
          ["3.4", "Efetivo de manutenção – MR (h.h manutenção / hora máquina)"],
          ["3.5", "Principais problemas (Top 5 problems)"],
        ],
      },
    ],
  },
];

// Todos os itens dos checklists, com código único (ex.: "PT01-1.5")
export const ITENS_CHECKLIST = CHECKLISTS.flatMap((ck) =>
  ck.secoes.flatMap((s) => s.itens.map(([n, titulo]) => ({ codigo: `${ck.id}-${n}`, checklist: ck.id, secao: s.titulo, n, titulo }))));
export const itemChecklist = (codigo) => ITENS_CHECKLIST.find((i) => i.codigo === codigo) || null;

// ---------------------------------------------------------------------------------------------------------------------
// Referências técnicas (base das sugestões de melhoria). Os relatórios PT01–PT03 não citam normas: estas são as
// referências usuais de cada assunto. Confira a edição vigente antes de citar em um relatório formal.

export const REFERENCIAS = {
  nbr5462: { sigla: "ABNT NBR 5462", titulo: "Confiabilidade e mantenabilidade – Terminologia", apoio: "Define manutenção preventiva, corretiva e preditiva, falha, disponibilidade, tempo médio entre falhas (MTBF) e tempo médio de reparo (MTTR)." },
  en13306: { sigla: "EN 13306", titulo: "Maintenance – Maintenance terminology", apoio: "Termos e tipos de manutenção, estados do item e tempos (operação, parada, reparo, espera)." },
  iso55001: { sigla: "ABNT NBR ISO 55001", titulo: "Gestão de ativos – Sistemas de gestão – Requisitos", apoio: "Papéis e responsabilidades, competência, requisitos de informação e informação documentada, planejamento e controle operacional, avaliação de desempenho e melhoria contínua." },
  iso9001: { sigla: "ABNT NBR ISO 9001", titulo: "Sistemas de gestão da qualidade – Requisitos", apoio: "Infraestrutura e ambiente de trabalho, recursos de medição e calibração, competência, informação documentada, preservação de materiais, não conformidade e ação corretiva." },
  iso14224: { sigla: "ISO 14224", titulo: "Coleta e intercâmbio de dados de confiabilidade e manutenção de equipamentos", apoio: "Estrutura dos registros de manutenção: equipamento, modo e causa da falha, tempos de parada e de reparo, horas-homem e recursos usados." },
  en15341: { sigla: "EN 15341", titulo: "Maintenance – Maintenance Key Performance Indicators", apoio: "Indicadores técnicos, econômicos e organizacionais da manutenção: disponibilidade, MTBF, MTTR, horas-homem, backlog e custos." },
  smrp: { sigla: "SMRP – Métricas", titulo: "Society for Maintenance & Reliability Professionals – Best Practices Metrics", apoio: "Definições padronizadas de métricas: disponibilidade, MTBF, MTTR, cumprimento da programação, backlog em semanas e trabalho planejado." },
  kardec: { sigla: "Kardec & Nascif", titulo: "KARDEC, A.; NASCIF, J. Manutenção: função estratégica", apoio: "Planejamento e Controle da Manutenção (PCM), programação, gestão do backlog, ordens de serviço, indicadores e organização da manutenção." },
  oem: { sigla: "Manuais do fabricante", titulo: "Manual de Operação e Manutenção (OMM), boletins e procedimentos do fabricante", apoio: "Intervalos de revisão por horímetro, itens de cada revisão, especificação de fluidos, torques, ferramentas especiais e procedimentos de reparo." },
  iso17359: { sigla: "ISO 17359", titulo: "Monitoramento de condição e diagnóstico de máquinas – Diretrizes gerais", apoio: "Escolha das técnicas de monitoramento, limites de alarme, periodicidade, diagnóstico e ação a partir da condição do equipamento." },
  iso4406: { sigla: "ISO 4406", titulo: "Hidráulica – Código de limpeza do fluido (contagem de partículas)", apoio: "Metas de limpeza dos fluidos hidráulicos e de transmissão, usadas na análise de óleo e no controle de contaminação." },
  astmd7720: { sigla: "ASTM D7720", titulo: "Guia para limites estatísticos de alarme na análise de óleo em serviço", apoio: "Como definir e revisar os limites de alerta e de ação dos laudos de análise de óleo." },
  saej1273: { sigla: "SAE J1273", titulo: "Práticas recomendadas para mangueiras hidráulicas e seus conjuntos", apoio: "Armazenamento, limpeza, tampas de proteção, montagem, inspeção e critérios de substituição de mangueiras." },
  iso15143: { sigla: "ISO 15143-3", titulo: "Máquinas de terraplenagem – Troca de dados no local de trabalho – Telemetria", apoio: "Padrão (AEMP 2.0) para obter horímetro, localização, consumo, códigos de falha e alertas das máquinas pela telemetria." },
  iec62740: { sigla: "IEC 62740", titulo: "Análise de causa raiz (RCA)", apoio: "Métodos para investigar a causa raiz de falhas (5 porquês, Ishikawa, árvore de causas) e definir ações que evitem a repetição." },
  iec60812: { sigla: "IEC 60812", titulo: "Análise de modos de falha e efeitos (FMEA/FMECA)", apoio: "Mapeamento dos modos de falha, efeitos e criticidade, base para planos de manutenção e estoque de componentes reserva." },
  saeja1011: { sigla: "SAE JA1011", titulo: "Critérios para processos de Manutenção Centrada em Confiabilidade (RCM)", apoio: "Escolha das tarefas de manutenção pela função, modo de falha e consequência; base para revisar planos e intervalos." },
  nr12: { sigla: "NR-12", titulo: "Segurança no trabalho em máquinas e equipamentos", apoio: "Manutenção, inspeção, reparo e limpeza feitos por profissionais capacitados, com procedimentos, registros e máquinas bloqueadas; capacitação dos trabalhadores." },
  nr22: { sigla: "NR-22", titulo: "Segurança e saúde ocupacional na mineração", apoio: "Inspeção e manutenção de máquinas e veículos de mineração, circulação e transporte, e capacitação de operadores e mantenedores." },
  nr1: { sigla: "NR-1", titulo: "Disposições gerais e Gerenciamento de Riscos Ocupacionais (GRO/PGR)", apoio: "Identificação de perigos e avaliação de riscos das atividades, plano de ação e capacitação." },
  nr11: { sigla: "NR-11", titulo: "Transporte, movimentação, armazenagem e manuseio de materiais", apoio: "Equipamentos de movimentação e içamento de cargas e armazenagem segura de materiais." },
  nr17: { sigla: "NR-17", titulo: "Ergonomia", apoio: "Levantamento e transporte manual de cargas e adaptação das tarefas e postos de trabalho." },
  conama430: { sigla: "CONAMA 430/2011", titulo: "Condições e padrões de lançamento de efluentes", apoio: "Tratamento da água de lavagem com óleo e graxa antes do descarte." },
  nbr14605: { sigla: "ABNT NBR 14605-2", titulo: "Sistema de drenagem oleosa", apoio: "Projeto e instalação de canaletas e separador de água e óleo em áreas de lavagem e abastecimento." },
  carga1010: { sigla: "Política de carga 10/10/20", titulo: "Política de carga útil dos fabricantes de caminhões fora de estrada", apoio: "Média das cargas até a carga nominal; no máximo 10% dos ciclos acima de 110% e nenhum acima de 120% da carga nominal." },
  iso10015: { sigla: "ABNT NBR ISO 10015", titulo: "Gestão da qualidade – Diretrizes para gestão de competências e desenvolvimento de pessoas", apoio: "Levantamento de competências necessárias, trilhas de desenvolvimento e avaliação da eficácia dos treinamentos." },
  tpm5s: { sigla: "5S / TPM", titulo: "Metodologia 5S e Manutenção Produtiva Total (JIPM)", apoio: "Organização e padronização do posto de trabalho, manutenção autônoma pelos operadores e eliminação de perdas." },
};
export const referencia = (id) => REFERENCIAS[id] || null;

// ---------------------------------------------------------------------------------------------------------------------
// Temas sugeridos. "PT03-xx": fragilidades do relatório (texto e classificação como na planilha).
// "M-xx": um tema para cada item dos checklists PT01/PT02 que não tem fragilidade própria no relatório.
// Campos: titulo, grupo, estado (descrição do estado atual), fragilidade, sugestao, criticidade/prazo/atuacao
// (classificação sugerida, pode ser mudada), operacoes (as do relatório), refs (REFERENCIAS) e itens (checklist).

export const GRUPOS_TEMA = [
  "Gestão e procedimentos",
  "Plano e PCM",
  "Monitoramento das condições",
  "Backlog e ordens de serviço",
  "Peças, estoque e almoxarifado",
  "Oficina, ferramental e instalações",
  "Reparo e análise de falhas",
  "Indicadores de performance",
  "Pessoas e competências",
  "Operação dos equipamentos",
];

const OP4 = "Congonhas, Arcos, Volta Redonda e Itaguaí";
const OP3 = "Congonhas, Arcos e Volta Redonda";

export const TEMAS = [
  // ------------------------------------------------------------------ Relatório PT03-01 a PT03-23
  {
    id: "PT03-01", titulo: "Procedimento geral de manutenção", grupo: "Gestão e procedimentos",
    estado: "Não foi identificado um procedimento geral documentado para manutenção.",
    fragilidade: "A ausência de um Procedimento Geral de Manutenção, bem como de procedimentos específicos para a execução das atividades, possibilita a ocorrência de falhas nos processos. Essa lacuna contribui para a ocorrência de erros e inconsistências ao longo do tempo, comprometendo a eficiência operacional e a padronização das práticas.",
    sugestao: "Elaborar um regulamento abrangente para as atividades de manutenção, assegurando que todos os envolvidos compreendam as diretrizes necessárias para alcançar o melhor desempenho e o menor custo operacional das frotas. Além do regulamento, recomenda-se desenvolver Procedimentos Operacionais Padrão (POPs) específicos para cada atividade, padronizando e tornando mais eficientes todas as etapas do processo.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "iso9001", "nr12", "kardec"], itens: ["PT01-1.1", "PT01-1.9"],
  },
  {
    id: "PT03-02", titulo: "Lançamento diário de horímetros", grupo: "Plano e PCM",
    estado: "A ausência do lançamento diário de horímetros impede o monitoramento preciso do uso e desempenho dos equipamentos.",
    fragilidade: "A falta dessa informação compromete a gestão da manutenção preventiva e preditiva, dificultando o planejamento das atividades e a tomada de decisões baseadas no real estado dos ativos, o que pode aumentar os custos e diminuir a vida útil dos equipamentos.",
    sugestao: "Registrar diariamente os horímetros dos equipamentos, garantindo informações precisas sobre o uso e o desgaste. Essa prática permitirá um planejamento mais eficiente das manutenções preventivas, reduzindo falhas e otimizando custos operacionais.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: OP3,
    refs: ["oem", "iso15143", "iso14224", "iso55001"], itens: ["PT01-1.5", "PT01-1.6"],
  },
  {
    id: "PT03-03", titulo: "Análise de fluidos (análise de óleo)", grupo: "Monitoramento das condições",
    estado: "A inexistência de uma análise regular de fluidos dos equipamentos impede a detecção precoce de anomalias e desgastes internos.",
    fragilidade: "A falta dessa prática compromete a identificação de falhas potenciais, aumentando o risco de paradas inesperadas, custos elevados com reparos corretivos e redução da vida útil dos componentes, além de impactar negativamente a confiabilidade operacional.",
    sugestao: "A análise dos fluidos é o “exame de sangue” das máquinas.\nImplementar rotineiramente a análise de óleo nos equipamentos, especialmente naqueles com alta taxa de utilização, estabelecendo procedimentos e periodicidade definidas. Essa prática permitirá a detecção precoce de anomalias, a redução de falhas e custos, bem como o aumento da confiabilidade e da vida útil dos ativos.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Corporativo", operacoes: "",
    refs: ["iso17359", "iso4406", "astmd7720", "oem"], itens: ["PT01-2.3"],
  },
  {
    id: "PT03-04", titulo: "Download dos dados dos equipamentos", grupo: "Monitoramento das condições",
    estado: "O download dos dados dos equipamentos não é realizado de forma regular, impedindo a coleta e análise de informações críticas para a gestão da manutenção.",
    fragilidade: "A ausência desse procedimento limita o monitoramento das condições dos equipamentos, impede a identificação de tendências ou falhas potenciais e dificulta a tomada de decisões informadas, comprometendo a eficiência e a confiabilidade operacional.",
    sugestao: "Estabelecer um centro de controle corporativo para receber e analisar os dados baixados dos equipamentos, bem como os laudos das análises de óleo, fornecendo orientação às operações em caso de anomalias. Além disso, criar uma rotina para efetuar regularmente o download das informações, assegurando um monitoramento constante e mais eficaz.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iso17359", "iso15143", "oem", "iso55001"], itens: ["PT01-2.4"],
  },
  {
    id: "PT03-05", titulo: "Especialistas corporativos em manutenção", grupo: "Pessoas e competências",
    estado: "A ausência de especialistas corporativos resulta em lacunas de conhecimento e competências técnicas especializadas nas áreas críticas de manutenção.",
    fragilidade: "Sem a presença desses profissionais, torna-se mais difícil padronizar processos, implementar melhorias técnicas consistentes e disseminar boas práticas, prejudicando a eficiência operacional e a qualidade da tomada de decisão.",
    sugestao: "Estabelecer um time de especialistas corporativos em manutenção, responsável por padronizar processos, difundir melhores práticas e oferecer suporte técnico especializado. Essa iniciativa fortalecerá a capacidade de implementação de melhorias, elevará a qualidade das decisões e aumentará a eficiência operacional como um todo.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "iso10015", "kardec"], itens: ["PT02-2.6"],
  },
  {
    id: "PT03-06", titulo: "5S, postos de trabalho e Lean na oficina", grupo: "Oficina, ferramental e instalações",
    estado: "A ausência de organização por meio do 5S, da definição clara de postos de trabalho e da aplicação de metodologias Lean na oficina resulta em um ambiente desorganizado e ineficiente.",
    fragilidade: "A falta dessas práticas compromete a produtividade, aumenta o desperdício de recursos e tempo, dificulta a padronização das atividades e reduz a segurança e a qualidade dos processos na oficina.",
    sugestao: "Capacitar os funcionários das operações na metodologia 5S e reavaliar o layout das oficinas, priorizando a organização, a produtividade e o fluxo de trabalho das equipes. Essas ações contribuem para um ambiente mais eficiente, limpo e seguro, reduzindo desperdícios e aumentando a eficácia nas atividades.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["tpm5s", "iso9001", "nr12", "nr17"], itens: ["PT01-1.10"],
  },
  {
    id: "PT03-07", titulo: "Organização e controle de contaminação no almoxarifado", grupo: "Peças, estoque e almoxarifado",
    estado: "Ausência de organização e controle da contaminação nos estoques dos almoxarifados e itens nas oficinas de manutenção.",
    fragilidade: "A desorganização e a falta de controle da contaminação de materiais dificultam o acesso rápido aos itens necessários aos serviços, geram atrasos na execução das manutenções, além de danos aos equipamentos.",
    sugestao: "Capacitar as equipes de manutenção e almoxarifado para compreenderem a importância de se evitar a contaminação de fluidos e peças, especialmente mangueiras hidráulicas. Reforçar a necessidade de manter as peças protegidas e a realização da filtragem dos fluidos assegura a prevenção de anomalias e a melhoria da confiabilidade operacional.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: OP3,
    refs: ["iso4406", "saej1273", "iso9001", "tpm5s"], itens: ["PT01-1.3", "PT01-1.10"],
  },
  {
    id: "PT03-08", titulo: "Sistema de lavagem dos equipamentos", grupo: "Oficina, ferramental e instalações",
    estado: "O sistema de lavagem dos equipamentos carece de melhorias que aumentem a produtividade e eficiência, resultando em um tempo excessivo, como um dia inteiro para lavar um único equipamento.",
    fragilidade: "A baixa eficiência no processo de lavagem gera atrasos na liberação dos equipamentos, impacta o cronograma de manutenção e operação, aumenta os custos operacionais e reduz a produtividade geral da equipe.",
    sugestao: "A lavagem dos equipamentos de produção não deve exceder quatro horas. Para alcançar esse objetivo, recomenda-se o uso de bombas de alta vazão, água quente sob alta pressão e, quando necessário, canhões de água. Além disso, avaliar a implementação de um sistema de lavagem interno nas obras pode agilizar o processo e diminuir os custos operacionais.",
    criticidade: "Alta", prazo: "Longo", atuacao: "Operação", operacoes: OP4,
    refs: ["nbr14605", "conama430", "nr12", "tpm5s"], itens: ["PT01-1.10", "PT02-1.3"],
  },
  {
    id: "PT03-09", titulo: "Análise de falhas", grupo: "Reparo e análise de falhas",
    estado: "Não há um processo de análise de falhas para identificar e tratar problemas recorrentes nos equipamentos.",
    fragilidade: "A ausência dessa análise impede a identificação das causas raízes dos problemas, resultando na repetição de falhas, aumento dos custos de manutenção, maior tempo de parada dos equipamentos e redução da eficiência operacional.",
    sugestao: "Solicitar, sempre que ocorrer uma falha em algum componente, um laudo de análise ao fornecedor, que normalmente o emite mediante requisição. Dessa forma, é possível aprender com as ocorrências e implementar ações preventivas, evitando a repetição do problema.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iec62740", "iso14224", "iec60812", "iso9001"], itens: ["PT02-2.4", "PT02-2.5"],
  },
  {
    id: "PT03-10", titulo: "Integração entre os sistemas", grupo: "Gestão e procedimentos",
    estado: "A ausência de integração entre os sistemas resulta em excesso de digitação de dados, dificultando a baixa correta de peças no estoque, bem como o controle de ordens de serviço e horas-homem.",
    fragilidade: "Sem a comunicação adequada entre os sistemas, ocorrem falhas na rastreabilidade das peças e inconsistências nos registros de manutenção, aumentando o risco de erros, retrabalho e perdas de eficiência. Ao integrar o controle de estoque com as demais informações (OS, HH), é possível obter dados mais confiáveis, reduzir o retrabalho e melhorar a qualidade da gestão da manutenção.",
    sugestao: "Integrar o sistema de manutenção ao sistema de controle de estoque, registros de horas-homem e demais utilizados, reduzindo a necessidade da digitação e possibilitando a rastreabilidade confiável dos materiais e recursos. Essa integração minimiza erros, retrabalho e inconsistências, melhorando a qualidade da informação, a eficiência na gestão da manutenção e reduz o efetivo administrativo.",
    criticidade: "Alta", prazo: "Longo", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "iso14224", "kardec"], itens: ["PT01-1.4", "PT02-1.4", "PT02-2.3"],
  },
  {
    id: "PT03-11", titulo: "Programação fixa da manutenção (PCM)", grupo: "Plano e PCM",
    estado: "As manutenções são programadas com duração de três dias: um dia para lavagem e dois dias para a realização dos serviços.",
    fragilidade: "A programação da manutenção fixada em três dias pode significar um tempo excessivo ou insuficiente, dependendo da lista de pendências dos equipamentos.",
    sugestao: "Implementar nas operações o conceito do PCM – Planejamento e Controle da Manutenção.\nEsta área terá como principais atribuições planejar e programar os serviços que deverão ser realizados, bem como os tempos de parada dos equipamentos, considerando o plano de manutenção e a lista de pendências, devidamente priorizada, com tempo de execução e recursos necessários.",
    criticidade: "Média", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["kardec", "smrp", "iso55001"], itens: ["PT01-1.7", "PT01-3.7", "PT02-1.1", "PT02-1.2"],
  },
  {
    id: "PT03-12", titulo: "Indicadores: disponibilidade das vagas, MTBF e MTTR", grupo: "Indicadores de performance",
    estado: "A disponibilidade física das “vagas” é o indicador de performance atualmente utilizado nas operações.",
    fragilidade: "Apenas o indicador “Disponibilidade Física” dos equipamentos não é capaz de avaliar a performance da estrutura de manutenção de uma organização. Quando se utiliza a “Vaga” para esta medição, as ineficiências podem ser compensadas com a adição de equipamentos reservas, mascarando a real performance das frotas, elevando os custos operacionais.",
    sugestao: "Implementar a medição da Disponibilidade Física dos equipamentos e não apenas das vagas.\nImplementar os indicadores MTBF – Tempo Médio Entre Falhas e MTTR – Tempo Médio de Reparo, para possibilitar a avaliação da qualidade e eficiência da estrutura de manutenção.",
    criticidade: "Média", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["nbr5462", "en15341", "smrp", "iso14224"], itens: ["PT02-3.1", "PT02-3.2", "PT02-3.3"],
  },
  {
    id: "PT03-13", titulo: "Medição da carga dos caminhões", grupo: "Operação dos equipamentos",
    estado: "A medição da carga dos caminhões não é feita de forma regular.",
    fragilidade: "A sobrecarga nos caminhões é extremamente nociva para a integridade do equipamento, resultando em quebras e até em acidentes. Em locais de piso irregular, este problema se potencializa.",
    sugestao: "Implementar a medição da carga dos caminhões, em bases regulares.\nTreinar os operadores sobre a importância de não sobrecarregar os equipamentos.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["carga1010", "oem", "nr22", "iso15143"], itens: ["PT01-2.4"],
  },
  {
    id: "PT03-14", titulo: "Tolerância e acuracidade do plano de manutenção", grupo: "Plano e PCM",
    estado: "A tolerância de 100 horas na execução do plano de manutenção, somada à falta de precisão na elaboração dos planos, gera informações inconsistentes ou incompletas sobre as atividades planejadas, dificultando a definição do momento exato para as intervenções necessárias.",
    fragilidade: "A baixa acuracidade nos planos compromete a eficiência na manutenção, dificulta o cumprimento das rotinas preventivas e corretivas, leva a intervenções fora do momento ideal e aumenta o risco de falhas não planejadas, reduzindo a confiabilidade operacional e elevando custos.",
    sugestao: "Estabelecer um desvio máximo de 10% no intervalo das revisões — por exemplo, uma manutenção prevista para 250 horas deve ocorrer entre 225 e 275 horas. Com o registro diário dos horímetros, torna-se mais fácil monitorar esses parâmetros, garantindo maior precisão e eficiência no cumprimento dos prazos de manutenção.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: OP4,
    refs: ["oem", "saeja1011", "smrp", "kardec"], itens: ["PT01-1.6", "PT01-1.8", "PT01-1.9"],
  },
  {
    id: "PT03-15", titulo: "Mapeamento de falhas e componentes reserva", grupo: "Peças, estoque e almoxarifado",
    estado: "Ainda não há um mapeamento detalhado das falhas e avaliação da necessidade de componentes reserva para agilizar as trocas.",
    fragilidade: "Sem essa análise, fica difícil antecipar demandas e manter peças estratégicas em estoque, resultando em paradas prolongadas, maior tempo de inatividade e ineficiências no processo de manutenção.",
    sugestao: "Realizar um mapeamento completo das falhas e avaliar a necessidade de componentes de reposição, mantendo estoque estratégico para atender às demandas. Essa iniciativa possibilitará trocas mais rápidas, reduzindo o tempo de inatividade e melhorando a eficiência operacional da manutenção.",
    criticidade: "Média", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iec60812", "iso14224", "iso55001", "kardec"], itens: ["PT01-1.3", "PT02-3.5"],
  },
  {
    id: "PT03-16", titulo: "Dispositivos para atividades frequentes", grupo: "Oficina, ferramental e instalações",
    estado: "A ausência de dispositivos adequados, desenvolvidos especialmente para atividades frequentes de manutenção, limita a eficiência e a segurança durante as intervenções.",
    fragilidade: "Sem ferramentas apropriadas, o tempo de execução aumenta e a integridade física da equipe fica mais exposta. Ao desenvolver dispositivos específicos para essas tarefas, é possível realizar a manutenção com mais agilidade e segurança, reduzindo riscos, melhorando a qualidade do serviço e otimizando o uso dos recursos disponíveis.",
    sugestao: "Desenvolver ou adquirir dispositivos específicos para as tarefas de manutenção mais frequentes, como a remoção de tambores de freio dos caminhões. Essa iniciativa garantirá maior agilidade nas intervenções, reduzirá riscos à segurança da equipe e elevará a qualidade e a eficiência das operações.",
    criticidade: "Média", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["nr12", "nr11", "nr17", "oem"], itens: ["PT01-1.2", "PT01-3.4"],
  },
  {
    id: "PT03-17", titulo: "Veículo de apoio para reparos no campo", grupo: "Reparo e análise de falhas",
    estado: "A ausência de um veículo equipado para executar pequenas correções e manutenções no próprio local de operação leva ao deslocamento desnecessário dos equipamentos até a oficina.",
    fragilidade: "Sem um veículo preparado, ocorrem atrasos e custos adicionais decorrentes do transporte dos equipamentos para manutenção. Ao disponibilizar um meio móvel para reparos leves, é possível agilizar intervenções, reduzir tempos de parada e otimizar a eficiência operacional.",
    sugestao: "Disponibilizar um veículo equipado para a realização de correções e manutenções leves diretamente no local de operação, eliminando a necessidade de deslocar os equipamentos até a oficina. Essa iniciativa agiliza as intervenções, reduz o tempo de parada e promove maior eficiência operacional.",
    criticidade: "Baixa", prazo: "Médio", atuacao: "Operação", operacoes: "Congonhas, Arcos e Itaguaí",
    refs: ["nr22", "nr12", "en15341"], itens: ["PT02-2.2"],
  },
  {
    id: "PT03-18", titulo: "Kits de peças por revisão", grupo: "Peças, estoque e almoxarifado",
    estado: "A ausência de kits pré-definidos para cada tipo de manutenção resulta na demora para a separação e organização dos materiais necessários.",
    fragilidade: "A falta de kits específicos pode gerar atrasos na execução das manutenções, aumentar o tempo de parada dos equipamentos e dificultar a logística de peças e ferramentas, comprometendo a eficiência e a qualidade dos serviços.",
    sugestao: "Criar kits pré-montados com as peças necessárias para cada intervalo de manutenção preventiva (250, 500, 1.000 horas, entre outros). Dessa forma, o mecânico recebe um kit completo para cada revisão, agilizando o processo, reduzindo falhas e garantindo maior eficiência na execução das tarefas.",
    criticidade: "Baixa", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["oem", "kardec", "iso9001"], itens: ["PT01-1.3", "PT01-3.3"],
  },
  {
    id: "PT03-19", titulo: "Controle de estoque em planilha", grupo: "Peças, estoque e almoxarifado",
    estado: "O controle do estoque é realizado em uma planilha, sem proteção adequada, padronização ou designação de um responsável pelo seu uso, e não há integração com um sistema mais robusto.",
    fragilidade: "O uso de planilhas sem proteção e padronização aumenta o risco de erros, perda de dados e inconsistências no controle do estoque. A falta de um sistema ou BI limita a rastreabilidade, dificulta a análise de dados em tempo real e compromete a eficiência na gestão dos materiais necessários para manutenção.",
    sugestao: "Integrar o sistema de manutenção ao sistema de controle de estoque, permitindo a baixa instantânea de peças diretamente nas ordens de serviço. Essa integração reduz a possibilidade de erros, aprimora a rastreabilidade dos materiais e agiliza a execução das manutenções.",
    criticidade: "Média", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "iso9001", "iso14224"], itens: ["PT01-1.3", "PT01-3.6"],
  },
  {
    id: "PT03-20", titulo: "Checklist de pré-uso do operador", grupo: "Monitoramento das condições",
    estado: "O checklist de pré-uso do equipamento preenchido pelo operador é voltado basicamente para as condições operacionais, incluindo poucos itens relacionados à manutenção.",
    fragilidade: "As pendências dos equipamentos poderiam ser relatadas juntamente com as das condições operacionais, durante o preenchimento do checklist de pré-uso. Informações importantes podem estar se perdendo, limitando a detecção precoce de problemas, comprometendo a confiabilidade dos equipamentos e aumentando os custos operacionais.",
    sugestao: "Incluir no checklist diário dos operadores itens que avaliem aspectos de manutenção e desempenho dos equipamentos. As anomalias identificadas devem ser imediatamente integradas à lista de backlog, possibilitando uma correção mais ágil e eficaz.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["nr22", "nr12", "tpm5s", "oem"], itens: ["PT01-2.1", "PT01-2.5"],
  },
  {
    id: "PT03-21", titulo: "Apropriação de horas-homem (HH)", grupo: "Backlog e ordens de serviço",
    estado: "Não há registro das horas-homem (HH) alocadas para cada atividade de manutenção corretiva ou preventiva.",
    fragilidade: "A falta dessa apropriação impede a análise precisa da eficiência das equipes, dificulta o controle dos custos e a identificação de gargalos, comprometendo a gestão estratégica da manutenção e o planejamento de recursos.",
    sugestao: "Registrar as horas-homem aplicadas em cada atividade, diretamente no sistema de manutenção. Mesmo que no início haja dificuldades para um lançamento preciso, é importante criar esse hábito, pois a qualidade e a acuracidade dos dados tendem a melhorar continuamente, fortalecendo o controle e o planejamento da manutenção.",
    criticidade: "Baixa", prazo: "Médio", atuacao: "Operação", operacoes: OP4,
    refs: ["iso14224", "en15341", "smrp"], itens: ["PT02-1.4", "PT02-3.4", "PT01-3.5"],
  },
  {
    id: "PT03-22", titulo: "Encerramento das OS e pendências corrigidas", grupo: "Backlog e ordens de serviço",
    estado: "Falhas no lançamento das correções de pendências permitem que atividades já resolvidas permaneçam como abertas no sistema de manutenção.",
    fragilidade: "Essa falha causa distorções no controle das atividades, dificulta o planejamento das manutenções, podendo gerar retrabalhos desnecessários e prejudicando a eficiência na alocação de recursos e na priorização de tarefas.",
    sugestao: "Manter as ordens de serviço atualizadas em tempo real, registrando todas as peças e recursos aplicados, e encerrá-las assim que a manutenção for concluída. Esse procedimento garante rastreabilidade, maior confiabilidade dos dados e eficiência na gestão das atividades de manutenção.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: OP4,
    refs: ["iso14224", "kardec", "iso55001"], itens: ["PT02-1.5", "PT02-2.3", "PT01-3.1"],
  },
  {
    id: "PT03-23", titulo: "Mão-de-obra qualificada e turnover", grupo: "Pessoas e competências",
    estado: "Escassez de mão-de-obra qualificada e elevado turnover nas operações.",
    fragilidade: "A falta de profissionais qualificados afeta diretamente a qualidade dos serviços de manutenção. O turnover elevado gera custos e necessidade de treinamentos frequentes, impactando na produtividade da equipe.",
    sugestao: "Elaborar plano de cargos e salários, considerando as funções necessárias para o cumprimento das atividades de manutenção, com níveis que contemplem a evolução técnica dos profissionais.\nCriar plano de carreira que permita aos funcionários vislumbrar a sua possibilidade de crescimento dentro da organização.",
    criticidade: "Alta", prazo: "Longo", atuacao: "Corporativo", operacoes: "",
    refs: ["iso10015", "iso55001", "nr12"], itens: ["PT01-3.5", "PT02-3.4"],
  },

  // ------------------------------------------------------------------ Temas do modelo para os itens dos checklists
  {
    id: "M-01", titulo: "Plano de manutenção genérico ou desatualizado", grupo: "Plano e PCM",
    estado: "O plano de manutenção não é específico por modelo e aplicação, ou não foi revisado com base no manual do fabricante e no histórico de falhas.",
    fragilidade: "Planos genéricos deixam de prever tarefas necessárias ou mantêm tarefas sem valor, levando a falhas evitáveis, intervenções fora do momento ideal e custo maior do que o necessário.",
    sugestao: "Revisar o plano de manutenção de cada frota a partir do manual do fabricante, das condições de aplicação (severidade, poeira, horas por dia) e do histórico de falhas, definindo tarefas, intervalos por horímetro, peças e tempos padrão. Revisar o plano pelo menos uma vez por ano ou a cada mudança relevante de aplicação.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["oem", "saeja1011", "iec60812", "iso55001"], itens: ["PT01-1.1", "PT01-1.6"],
  },
  {
    id: "M-02", titulo: "Ferramental sem controle e calibração", grupo: "Oficina, ferramental e instalações",
    estado: "O ferramental e os instrumentos (torquímetros, manômetros, multímetros) não têm inventário, controle de empréstimo ou calibração periódica.",
    fragilidade: "Ferramentas faltando ou descalibradas atrasam os serviços e comprometem a qualidade: torques e medições errados levam a falhas prematuras e retrabalho.",
    sugestao: "Inventariar o ferramental por oficina, com responsável e controle de retirada. Definir as ferramentas especiais exigidas pelos procedimentos do fabricante e calibrar periodicamente os instrumentos de medição, mantendo etiqueta e registro de validade.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["iso9001", "oem", "nr12"], itens: ["PT01-1.2", "PT01-3.4"],
  },
  {
    id: "M-03", titulo: "Itens do plano não cumpridos integralmente", grupo: "Plano e PCM",
    estado: "Não há checklist de execução por revisão nem conferência de que todos os itens do plano foram realizados.",
    fragilidade: "Itens esquecidos ou pulados passam despercebidos e geram falhas que a preventiva deveria evitar, além de comprometer garantias e a confiabilidade do histórico.",
    sugestao: "Emitir com cada OS preventiva o checklist dos itens da revisão (com medições e valores de referência), exigir o preenchimento e a assinatura do executante e fazer a conferência pelo supervisor antes do encerramento. Medir o índice de cumprimento dos itens do plano.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["oem", "iso9001", "smrp", "nr12"], itens: ["PT01-1.9", "PT01-1.8"],
  },
  {
    id: "M-04", titulo: "Sistema de manutenção subutilizado", grupo: "Gestão e procedimentos",
    estado: "O sistema de manutenção não concentra o cadastro dos equipamentos, os planos, as OS e o histórico; parte da gestão é feita em planilhas e papel.",
    fragilidade: "Informação espalhada impede a rastreabilidade, a análise do histórico e o cálculo dos indicadores, e torna a gestão dependente de pessoas específicas.",
    sugestao: "Padronizar o uso do sistema de manutenção: cadastro de equipamentos e componentes, planos por horímetro, abertura e encerramento de todas as OS, apontamento de peças e HH. Definir responsáveis, treinar os usuários e auditar periodicamente a qualidade dos dados.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "iso14224", "kardec"], itens: ["PT01-1.4"],
  },
  {
    id: "M-05", titulo: "Programação da execução sem reunião e sem cumprimento medido", grupo: "Plano e PCM",
    estado: "A programação semanal dos serviços não é formalizada com a operação nem acompanhada pelo cumprimento da programação.",
    fragilidade: "Sem programação acordada, os equipamentos não são liberados no momento planejado, os recursos ficam ociosos ou faltam, e a manutenção trabalha de forma reativa.",
    sugestao: "Instituir a reunião semanal de programação entre manutenção e operação, com a lista de serviços, recursos e janelas de parada. Medir o cumprimento da programação (meta usual acima de 90%) e tratar os desvios.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "smrp", "iso55001"], itens: ["PT01-1.7"],
  },
  {
    id: "M-06", titulo: "Inspeções dos mecânicos sem roteiro", grupo: "Monitoramento das condições",
    estado: "As inspeções dos mecânicos não seguem roteiro padronizado nem registram as condições encontradas.",
    fragilidade: "Inspeções sem roteiro dependem da experiência individual, deixam de detectar desgastes e não geram histórico para acompanhar a evolução das anomalias.",
    sugestao: "Criar roteiros de inspeção por modelo (estrutura, material rodante, vazamentos, folgas, elétrica), com critérios de aceitação e registro no sistema. Toda anomalia encontrada deve virar item de backlog com prioridade.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["iso17359", "oem", "nr12", "nr22"], itens: ["PT01-2.2"],
  },
  {
    id: "M-07", titulo: "Códigos de falha e abusos operacionais não tratados", grupo: "Monitoramento das condições",
    estado: "Os códigos de falha e os eventos de abuso operacional registrados pelos equipamentos (sobrevelocidade, superaquecimento, frenagem) não são analisados.",
    fragilidade: "Alertas ignorados evoluem para falhas graves; abusos repetidos reduzem a vida dos componentes e não chegam ao conhecimento da operação para correção.",
    sugestao: "Analisar semanalmente os códigos de falha e os eventos de abuso por equipamento e operador, com retorno à operação (treinamento e reciclagem) e abertura de backlog para os códigos ativos.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["iso15143", "iso17359", "oem", "nr22"], itens: ["PT01-2.4"],
  },
  {
    id: "M-08", titulo: "Backlogs não identificados de forma estruturada", grupo: "Backlog e ordens de serviço",
    estado: "As pendências encontradas por operadores, inspeções, análises de óleo e telemetria não são reunidas numa lista única de backlog.",
    fragilidade: "Pendências se perdem ou só aparecem quando viram quebra, e a programação não tem a lista real de serviços para aproveitar as paradas.",
    sugestao: "Centralizar todas as pendências numa lista única de backlog por equipamento, com origem, descrição, prioridade, peças, tempo estimado e situação. Acompanhar o tamanho do backlog em semanas de mão-de-obra.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "smrp", "iso14224"], itens: ["PT01-2.5"],
  },
  {
    id: "M-09", titulo: "Pendências sem OS aberta no sistema", grupo: "Backlog e ordens de serviço",
    estado: "Parte das pendências e reparos é executada sem a abertura de OS no sistema de manutenção.",
    fragilidade: "Sem OS não há registro de peças, HH, causa e tempo de parada; o histórico fica incompleto e os indicadores ficam distorcidos.",
    sugestao: "Tornar obrigatória a abertura de OS para toda intervenção (programada ou não), inclusive as pequenas, com classificação do tipo de manutenção. Peças só saem do almoxarifado vinculadas a uma OS.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["iso14224", "kardec", "en15341"], itens: ["PT01-3.1", "PT02-2.1"],
  },
  {
    id: "M-10", titulo: "Backlog sem critério de prioridade", grupo: "Backlog e ordens de serviço",
    estado: "Não há critério formal para priorizar o backlog.",
    fragilidade: "A ordem de execução fica a critério de quem programa; serviços críticos para segurança e produção podem esperar enquanto outros menos importantes são feitos.",
    sugestao: "Adotar uma matriz de prioridade (segurança, meio ambiente, produção e custo × urgência) para classificar cada item do backlog, revisada na reunião de programação.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "nr1", "iso55001"], itens: ["PT01-3.2"],
  },
  {
    id: "M-11", titulo: "Peças do backlog não identificadas antes da parada", grupo: "Peças, estoque e almoxarifado",
    estado: "As peças necessárias para os serviços do backlog não são identificadas e reservadas antes da parada do equipamento.",
    fragilidade: "O equipamento para e o serviço não acontece por falta de peça, prolongando o tempo de parada e gerando retrabalho de programação.",
    sugestao: "Identificar, para cada item do backlog, as peças por código (catálogo do fabricante), verificar a disponibilidade e só programar o serviço com as peças reservadas ou com data de chegada confirmada.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "oem", "smrp"], itens: ["PT01-3.3", "PT01-3.6"],
  },
  {
    id: "M-12", titulo: "Mão-de-obra não dimensionada para a programação", grupo: "Pessoas e competências",
    estado: "A mão-de-obra disponível (quantidade e especialidade) não é considerada na programação dos serviços.",
    fragilidade: "A falta de mecânicos ou eletricistas com a especialidade certa atrasa os serviços e estende as paradas; o excesso gera ociosidade e custo.",
    sugestao: "Dimensionar o efetivo por especialidade a partir das horas do plano e do backlog, considerar férias e turnos na programação e acompanhar a relação HH de manutenção por hora máquina.",
    criticidade: "Média", prazo: "Médio", atuacao: "Operação", operacoes: "",
    refs: ["en15341", "smrp", "kardec"], itens: ["PT01-3.5", "PT02-3.4"],
  },
  {
    id: "M-13", titulo: "Pedido de peças e recursos sem prazo e acompanhamento", grupo: "Peças, estoque e almoxarifado",
    estado: "Os pedidos de peças e recursos adicionais (serviços de terceiros, guindaste, transporte) não têm prazo definido nem acompanhamento.",
    fragilidade: "Pedidos atrasados ou esquecidos deixam serviços parados e equipamentos indisponíveis por mais tempo.",
    sugestao: "Registrar os pedidos vinculados à OS, com data necessária, prazo do fornecedor e responsável pelo acompanhamento; revisar os pedidos pendentes na reunião de programação.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "iso9001"], itens: ["PT01-3.6"],
  },
  {
    id: "M-14", titulo: "Serviços sem planejamento prévio", grupo: "Plano e PCM",
    estado: "Os serviços não são planejados antes da execução (sequência, tempos, peças, ferramentas, riscos e procedimentos).",
    fragilidade: "A equipe descobre o que precisa durante o serviço, o que aumenta o tempo de reparo, os riscos e a chance de erro.",
    sugestao: "Planejar cada serviço relevante com pacote de trabalho: escopo, sequência, tempo padrão, peças, ferramentas especiais, procedimento do fabricante e análise de risco. Comparar o tempo real com o planejado.",
    criticidade: "Média", prazo: "Médio", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "oem", "nr12", "nr1"], itens: ["PT01-3.7", "PT02-1.2"],
  },
  {
    id: "M-15", titulo: "Janelas de oportunidade não aproveitadas", grupo: "Plano e PCM",
    estado: "As paradas operacionais (troca de turno, chuva, falta de frente de lavra, preventivas) não são usadas para executar serviços do backlog.",
    fragilidade: "Serviços que caberiam nas paradas acabam exigindo novas paradas, reduzindo a disponibilidade e aumentando o custo.",
    sugestao: "Manter o backlog planejado e pronto (peças e recursos disponíveis) para ser executado nas janelas de oportunidade, com comunicação direta entre operação e manutenção sobre as paradas previstas.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["kardec", "smrp"], itens: ["PT02-1.1"],
  },
  {
    id: "M-16", titulo: "Execução dos serviços sem padrão de qualidade", grupo: "Reparo e análise de falhas",
    estado: "Os serviços são executados sem procedimento padrão, sem conferência de torques e ajustes e sem teste de liberação do equipamento.",
    fragilidade: "A falta de padrão gera falhas logo após a manutenção (falha infantil), retrabalho e riscos à segurança.",
    sugestao: "Executar os serviços segundo os procedimentos do fabricante, com bloqueio de energias, registro de torques e ajustes, limpeza e teste funcional antes da liberação. Medir o retrabalho (falhas em até 7 dias após a intervenção).",
    criticidade: "Alta", prazo: "Médio", atuacao: "Operação", operacoes: "",
    refs: ["oem", "nr12", "iso9001"], itens: ["PT02-1.3"],
  },
  {
    id: "M-17", titulo: "Reparo não programado sem estratégia definida", grupo: "Reparo e análise de falhas",
    estado: "Não há critério para decidir se o reparo não programado é feito no campo, na oficina ou numa central de componentes.",
    fragilidade: "Decisões caso a caso aumentam o tempo de parada, o deslocamento de equipamentos e o custo dos reparos.",
    sugestao: "Definir critérios para o local do reparo (tempo estimado, segurança, recursos necessários) e estruturar o atendimento de campo e a troca de componentes por reserva, com recuperação em oficina ou central.",
    criticidade: "Média", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["kardec", "nr22", "en15341"], itens: ["PT02-2.2"],
  },
  {
    id: "M-18", titulo: "Falhas sem plano de ação acompanhado", grupo: "Reparo e análise de falhas",
    estado: "As causas identificadas nas falhas não geram plano de ação com responsável e prazo.",
    fragilidade: "Sem ação e acompanhamento, as falhas se repetem e o aprendizado se perde.",
    sugestao: "Para cada falha relevante, registrar o plano de ação (o quê, quem, quando) e acompanhar até a verificação da eficácia, conferindo se a falha deixou de se repetir.",
    criticidade: "Alta", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["iso9001", "iec62740", "iso55001"], itens: ["PT02-2.5"],
  },
  {
    id: "M-19", titulo: "Engenharia de manutenção inexistente", grupo: "Gestão e procedimentos",
    estado: "Não há uma função de engenharia de manutenção dedicada à melhoria dos processos, à confiabilidade e à análise de dados.",
    fragilidade: "Sem essa função, a manutenção fica restrita a corrigir falhas, sem atacar as causas, revisar planos ou buscar redução de custos.",
    sugestao: "Criar a função de engenharia de manutenção (corporativa ou por operação) responsável por indicadores, análise de falhas, revisão dos planos, Top 5 problemas e projetos de melhoria.",
    criticidade: "Alta", prazo: "Médio", atuacao: "Corporativo", operacoes: "",
    refs: ["iso55001", "saeja1011", "kardec"], itens: ["PT02-2.6"],
  },
  {
    id: "M-20", titulo: "Efetivo de manutenção (MR) não medido", grupo: "Indicadores de performance",
    estado: "A relação de horas-homem de manutenção por hora máquina trabalhada (MR) não é medida.",
    fragilidade: "Sem esse indicador, não é possível avaliar se o efetivo está dimensionado, comparar operações nem acompanhar ganhos de produtividade.",
    sugestao: "Medir mensalmente o MR por frota (HH de manutenção ÷ horas trabalhadas pelos equipamentos), a partir das HH apropriadas nas OS e dos horímetros, e comparar com referências da frota e do fabricante.",
    criticidade: "Baixa", prazo: "Médio", atuacao: "Operação", operacoes: "",
    refs: ["en15341", "smrp"], itens: ["PT02-3.4"],
  },
  {
    id: "M-21", titulo: "Principais problemas (Top 5) não acompanhados", grupo: "Indicadores de performance",
    estado: "Não há levantamento periódico dos principais problemas por frota (Top 5 em horas paradas, custo ou número de falhas).",
    fragilidade: "Sem foco nos maiores problemas, os esforços de melhoria se dispersam e os maiores ofensores da disponibilidade continuam.",
    sugestao: "Publicar mensalmente o Top 5 de problemas por frota (Pareto de horas paradas e custo por sistema/componente), com análise de causa e plano de ação para cada um.",
    criticidade: "Média", prazo: "Curto", atuacao: "Operação", operacoes: "",
    refs: ["en15341", "iec62740", "iso14224"], itens: ["PT02-3.5"],
  },
  {
    id: "M-22", titulo: "Disponibilidade física sem padrão de cálculo", grupo: "Indicadores de performance",
    estado: "A disponibilidade física é calculada de formas diferentes entre as operações ou sem separar paradas programadas e não programadas.",
    fragilidade: "Indicadores com definições diferentes não podem ser comparados e escondem onde estão as perdas.",
    sugestao: "Padronizar a definição de DF, MTBF e MTTR (horas calendário, horas de manutenção programada e não programada) em todas as operações, com a mesma fonte de dados e periodicidade.",
    criticidade: "Média", prazo: "Curto", atuacao: "Corporativo", operacoes: "",
    refs: ["nbr5462", "en13306", "en15341", "smrp"], itens: ["PT02-3.1", "PT02-3.2", "PT02-3.3"],
  },
];

export const tema = (id) => TEMAS.find((t) => t.id === id) || null;
export const temasDoItem = (codigo) => TEMAS.filter((t) => t.itens.includes(codigo));
export const origemTema = (t) => (t.id.startsWith("PT03") ? `Relatório ${t.id}` : "Modelo");
