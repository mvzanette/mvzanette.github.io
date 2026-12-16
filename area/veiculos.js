// Área restrita – Manutenções (antes "Veículos pessoais"): cadastro dos itens (veículos, bike, filtro de água...), marcadores (leituras de km e horas), manutenção preventiva
// (por tempo, km ou horas, o que vencer primeiro), serviços e troca de peças, despesas e notas fiscais anexadas.
// As contas ficam em veiculos-regras.js (as mesmas da rotina de e-mails); o banco guarda só o que foi lançado.
import { abrirPagina, hashGuardado } from "./sessao.js";
import { pode } from "./modulos.js";
import * as V from "./veiculos-regras.js";
import { $, $$, esc, moeda, avisar, opcoes, prepararDialogos, numeroDigitado, baixarCsv } from "./ui.js";

let armazem, perfil;
let veiculos = [], marcadores = [], planos = [], servicos = [], anexos = [], donos = new Map(), pessoas = [];
let programas = []; // planos de manutenção (cada um com as suas atividades em planos)
let quadros = [], alertas = [];
let filtroVeiculo = ""; // "" = todos
let aba = "geral";
const hoje = V.hojeISO();
const col = (nome) => armazem.colecao(nome);

const veiculoDe = (id) => veiculos.find((v) => v.id === id);
const nomeVeiculo = (id) => (veiculoDe(id) || {}).nome || "—";
const ativos = () => veiculos.filter((v) => v.ativo !== false);
const noFiltro = (x) => !filtroVeiculo || (x.veiculo_id || x.id) === filtroVeiculo;
const rotuloTipo = (lista, k) => (lista.find(([v]) => v === k) || [, k])[1];
const anexosDe = (filtro) => anexos.filter(filtro);
const numeroOuNull = (v) => numeroDigitado(v);
const num1 = (v) => (v == null ? "" : String(v).replace(".", ","));
const etiqueta = (classe, texto, detalhe = "") => `<span class="etiqueta ${classe}">${esc(texto)}${detalhe ? `<small>${esc(detalhe)}</small>` : ""}</span>`;

// ---------------------------------------------------------------- carregar e calcular
async function recarregar() {
  [veiculos, marcadores, planos, servicos, anexos, programas] = await Promise.all([
    col("veiculos").listar(), col("veiculos_marcadores").listar(), col("veiculos_planos").listar(),
    col("veiculos_servicos").listar(), col("veiculos_anexos").listar(),
    col("veiculos_planos_manutencao").listar().catch(() => []), // antes de rodar o SQL dos planos de manutenção
  ]);
  programas.sort((a, b) => (a.ativo === false) - (b.ativo === false) || a.nome.localeCompare(b.nome, "pt-BR"));
  veiculos.sort((a, b) => (a.ativo === false) - (b.ativo === false) || a.nome.localeCompare(b.nome, "pt-BR"));
  servicos.sort((a, b) => b.data.localeCompare(a.data) || String(b.criado_em || "").localeCompare(String(a.criado_em || "")));
  if (filtroVeiculo && !veiculoDe(filtroVeiculo)) filtroVeiculo = "";
  calcular();
  renderTudo();
}

function calcular() {
  quadros = veiculos.map((v) => V.quadroVeiculo(v, { marcadores, planos, servicos, programas, hoje }));
  alertas = V.alertasVeiculos(quadros, hoje);
}
const quadroDe = (id) => quadros.find((q) => q.veiculo.id === id);

// Nome do dono (só aparece quando há veículos de mais de uma pessoa: o administrador ou o casal)
const nomePessoa = (id) => donos.get(id) || "outra pessoa";
const meu = (v) => v.perfil_id === perfil.id || perfil.papel === "adm";
const deQuem = (v) => {
  const outros = (v.compartilhado_com || []).filter((id) => id !== perfil.id);
  const partes = [v.perfil_id !== perfil.id ? `de ${nomePessoa(v.perfil_id)}` : "", outros.length ? `com ${outros.map(nomePessoa).join(", ")}` : ""].filter(Boolean);
  return partes.length ? ` <small class="dica">${esc(partes.join(" · "))}</small>` : "";
};

function renderTudo() {
  const vazio = !veiculos.length;
  $("#veic-vazio").hidden = !vazio;
  $("#veic-tela").hidden = vazio;
  for (const id of ["#btn-leitura", "#btn-servico", "#btn-despesa"]) $(id).hidden = vazio;
  const comLeitura = veiculos.some((v) => v.ativo !== false && V.usaLeitura(v));
  $("#btn-leitura").hidden = vazio || !comLeitura;
  $("#tab-marcadores").hidden = !comLeitura;
  if (vazio) return;
  renderFiltro();
  renderFaixa();
  renderGeral();
  renderPreventivas();
  renderMarcadores();
  renderServicos();
  renderDespesas();
  renderVeiculos();
}

function renderFiltro() {
  const lista = ativos();
  $("#veic-filtro").hidden = lista.length < 2 && !filtroVeiculo;
  $("#veic-filtro").innerHTML = [["", "Todos"], ...lista.map((v) => [v.id, v.nome])]
    .map(([id, nome]) => `<button type="button" class="pilula" data-veiculo="${esc(id)}"${id === filtroVeiculo ? ' aria-current="page"' : ""}>${esc(nome)}</button>`).join("");
}

function renderFaixa() {
  const lista = alertas.filter((a) => noFiltro(a.veiculo));
  const venc = lista.filter((a) => a.gravidade === "vencida").length;
  const prox = lista.length - venc;
  $("#veic-faixa").hidden = !lista.length;
  if (!lista.length) return;
  $("#veic-faixa").innerHTML = `<p><b>${venc ? `${venc} ${venc === 1 ? "aviso vencido" : "avisos vencidos"}` : ""}${venc && prox ? " e " : ""}${prox ? `${prox} ${prox === 1 ? "aviso próximo" : "avisos próximos"}` : ""}.</b>
    ${esc(lista.slice(0, 3).map((a) => a.titulo).join(" · "))}${lista.length > 3 ? " …" : ""}</p>
    <button class="btn-link" type="button" data-ir="geral">Ver os avisos</button>`;
}

// ---------------------------------------------------------------- visão geral
function kpi(rotulo, valor, detalhe = "", classe = "", acao = "") {
  const tag = acao ? "button" : "div";
  return `<${tag} class="kpi${classe ? ` ${classe}` : ""}${acao ? " kpi-botao" : ""}"${acao ? ` type="button" data-ir="${acao}"` : ""}>
    <span class="kpi-rotulo">${rotulo}</span><strong class="kpi-valor">${valor}</strong>${detalhe ? `<span class="kpi-detalhe">${detalhe}</span>` : ""}</${tag}>`;
}

function renderGeral() {
  const qs = quadros.filter((q) => q.veiculo.ativo !== false && noFiltro(q.veiculo));
  const prev = qs.flatMap((q) => q.preventivas);
  const venc = prev.filter((p) => p.estado === "vencida").length;
  const prox = prev.filter((p) => p.estado === "proxima").length;
  const leit = qs.filter((q) => q.marcador.estado === "atrasado" || q.marcador.estado === "sem").length;
  const ano = V.resumoDespesas(servicos.filter(noFiltro), { de: `${hoje.slice(0, 4)}-01-01`, ate: hoje });
  $("#geral-kpis").innerHTML = [
    kpi("Itens", qs.length, filtroVeiculo ? "selecionado" : "ativos", "", "veiculos"),
    kpi("Preventivas vencidas", venc, venc ? "fazer o quanto antes" : "nenhuma", venc ? "kpi-alerta" : "", "preventivas"),
    kpi("Preventivas próximas", prox, prox ? "dentro da antecedência do aviso" : "nenhuma", "", "preventivas"),
    ...(qs.some((q) => V.usaLeitura(q.veiculo)) ? [kpi("Leituras atrasadas", leit, leit ? "mais de 3 meses sem km/horas" : "todas em dia", leit ? "kpi-alerta" : "", "marcadores")] : []),
    kpi(`Gasto em ${hoje.slice(0, 4)}`, moeda(ano.total), `${ano.n} ${ano.n === 1 ? "lançamento" : "lançamentos"}`, "", "despesas"),
  ].join("");

  $("#geral-cards").innerHTML = qs.map((q) => {
    const v = q.veiculo;
    const comLeitura = V.usaLeitura(v);
    const leitura = q.atual ? [V.usaKm(v) && q.atual.km != null ? V.kmBR(q.atual.km) : "", V.usaHoras(v) && q.atual.horas != null ? V.horasBR(q.atual.horas) : ""].filter(Boolean).join(" · ") : "";
    const avulsas = q.preventivas.filter((p) => !p.programa).slice(0, Math.max(0, 4 - q.paradas.length));
    const linhasPrev = [
      ...q.paradas.map((pa) => `<li><span>${esc(pa.programa.nome)}<small>Próxima ${esc(pa.texto)}</small></span>${etiqueta(V.CLASSE_ESTADO[pa.estado], V.ROTULO_ESTADO[pa.estado])}</li>`),
      ...avulsas.map((p) => `<li><span>${esc(p.plano.nome)}<small>${esc(p.texto)}</small></span>${etiqueta(V.CLASSE_ESTADO[p.estado], V.ROTULO_ESTADO[p.estado])}</li>`),
    ];
    return `<article class="veic-card estado-${q.estado}">
      <header><div><h3>${esc(v.nome)}</h3><p>${esc([rotuloTipo(V.TIPOS_VEICULO, v.tipo), v.marca, v.modelo, v.ano].filter(Boolean).join(" · "))}${v.placa ? ` · <b>${esc(v.placa)}</b>` : ""}</p>${deQuem(v)}</div>
        ${comLeitura ? etiqueta(V.CLASSE_MARCADOR[q.marcador.estado], V.ROTULO_MARCADOR[q.marcador.estado]) : ""}</header>
      ${comLeitura ? `<div class="veic-leitura"><strong>${leitura || "Sem leitura"}</strong><span>${q.atual ? `em ${V.dataBR(q.atual.data)}` : "lance a primeira leitura"}${q.uso.kmDia ? ` · ~${V.numBR(q.uso.kmDia * 30)} km/mês` : ""}${q.uso.horasDia ? ` · ~${V.numBR(q.uso.horasDia * 30, 1)} h/mês` : ""}</span></div>`
        : '<div class="veic-leitura"><strong>Só por tempo</strong><span>sem leitura de km ou horas</span></div>'}
      ${linhasPrev.length ? `<ul class="veic-prev">${linhasPrev.join("")}</ul>`
        : '<p class="dica">Nenhum plano de manutenção ou preventiva cadastrada.</p>'}
      <footer>
        ${comLeitura ? `<button class="btn btn-primary" type="button" data-leitura="${esc(v.id)}">Lançar leitura</button>` : ""}
        <button class="btn ${comLeitura ? "btn-claro" : "btn-primary"}" type="button" data-servico-veiculo="${esc(v.id)}">Registrar serviço</button>
        <button class="btn-link" type="button" data-programa-veiculo="${esc(v.id)}">Novo plano</button>
      </footer>
    </article>`;
  }).join("") || '<p class="vazio">Nenhum item ativo.</p>';

  const lista = alertas.filter((a) => noFiltro(a.veiculo));
  $("#geral-alertas").innerHTML = lista.length ? `<ul class="veic-alertas">${lista.map((a) => `<li class="veic-alerta g-${a.gravidade}">
      <div><b>${esc(a.titulo)}</b><p>${esc(a.texto)}</p></div>
      ${a.tipo === "marcador" ? `<button class="btn btn-claro" type="button" data-leitura="${esc(a.veiculo.id)}">Lançar leitura</button>`
        : a.tipo === "programa" ? `<span class="linha-acoes"><button class="btn btn-claro" type="button" data-baixa="${esc(a.planos.map((p) => p.id).join(","))}" data-baixa-programa="${esc(a.programa.id)}">Dar baixa (registrar serviço)</button>
          <button class="btn btn-claro" type="button" data-reprogramar="${esc(a.planos.map((p) => p.id).join(","))}" data-reprogramar-programa="${esc(a.programa.id)}">Reprogramar</button></span>`
        : `<span class="linha-acoes"><button class="btn btn-claro" type="button" data-feita="${esc(a.plano.id)}">Registrar que foi feita</button>
          <button class="btn btn-claro" type="button" data-reprogramar="${esc(a.plano.id)}">Reprogramar</button></span>`}
    </li>`).join("")}</ul>` : '<p class="dica veic-ok">Tudo em dia: nenhuma preventiva vencida ou próxima e as leituras estão dentro dos 3 meses.</p>';
}

// ---------------------------------------------------------------- preventivas
const intervaloTexto = (p, v) => [p.intervalo_meses ? `${V.numBR(p.intervalo_meses, 1)} ${Number(p.intervalo_meses) === 1 ? "mês" : "meses"}` : "",
  V.usaKm(v) && p.intervalo_km ? V.kmBR(p.intervalo_km) : "", V.usaHoras(v) && p.intervalo_horas ? V.horasBR(p.intervalo_horas) : ""].filter(Boolean).join(" ou ");
const marcoTexto = (x) => (x ? [x.data ? V.dataBR(x.data) : "", x.km != null ? V.kmBR(x.km) : "", x.horas != null ? V.horasBR(x.horas) : ""].filter(Boolean).join(" · ") : "");

const acaoTexto = (p) => (p.acao ? V.ROTULO_ACAO[p.acao] || p.acao : "");
const nomeAtividade = (p) => `${p.acao && p.acao !== "revisar" ? `${acaoTexto(p)} ` : ""}${p.nome}`.trim();
const NCOL = 7;

function linhaPreventiva(s, v) {
  const p = s.plano;
  if (s.inativa) return `<tr class="clicavel inativa" data-plano="${esc(p.id)}"><td>${esc(p.nome)}</td><td>${esc(acaoTexto(p) || "—")}</td><td>${esc(intervaloTexto(p, v))}</td><td colspan="2" class="dica">Desativada</td><td>${etiqueta("s-baixada", "Inativa")}</td><td></td></tr>`;
  const prox = s.proxima;
  const origem = !s.ultima ? "" : s.ultima.servico ? "pelo serviço registrado" : s.ultima.inicio ? "início do plano (ainda não feita)" : "informada no cadastro";
  return `<tr class="clicavel" tabindex="0" data-plano="${esc(p.id)}">
    <td><b>${esc(p.nome)}</b>${p.observacao ? `<br><small class="dica">${esc(p.observacao)}</small>` : ""}</td>
    <td>${esc(acaoTexto(p) || "—")}</td>
    <td>${esc(intervaloTexto(p, v))}${primeiraTexto(p, v) ? `<br><small class="dica">1ª vez: ${esc(primeiraTexto(p, v))}</small>` : ""}</td>
    <td>${s.ultima ? `${esc(marcoTexto(s.ultima)) || "—"}<br><small class="dica">${origem}</small>` : '<span class="dica">—</span>'}</td>
    <td>${esc(marcoTexto(prox)) || "—"}${s.reprogramada ? `<br><small class="veic-reprog">reprogramada${s.reprogramada.antes ? `, era ${V.dataBR(s.reprogramada.antes)}` : ""}${s.reprogramada.motivo ? ` · ${esc(s.reprogramada.motivo)}` : ""}</small>` : ""}${s.previsao && !(prox.data === s.previsao) ? `<br><small class="dica">previsão: ${V.dataBR(s.previsao)}</small>` : ""}</td>
    <td>${etiqueta(V.CLASSE_ESTADO[s.estado], V.ROTULO_ESTADO[s.estado], s.texto)}</td>
    <td class="acao-cel"><button class="btn btn-claro" type="button" data-feita="${esc(p.id)}">Feita</button>
      ${s.ultima ? `<br><button class="btn-link" type="button" data-reprogramar="${esc(p.id)}">Reprogramar</button>` : ""}</td></tr>`;
}
const primeiraTexto = (p, v) => [p.primeira_meses ? `${V.numBR(p.primeira_meses, 1)} ${Number(p.primeira_meses) === 1 ? "mês" : "meses"}` : "",
  V.usaKm(v) && p.primeira_km ? V.kmBR(p.primeira_km) : "", V.usaHoras(v) && p.primeira_horas ? V.horasBR(p.primeira_horas) : ""].filter(Boolean).join(" ou ");
const contagemTexto = (g) => (g.contagem === "calendario" ? `calendário fixo desde ${[g.inicio_data ? V.dataBR(g.inicio_data) : "", g.inicio_km != null ? V.kmBR(g.inicio_km) : ""].filter(Boolean).join(" · ") || "o início"}` : "conta da última vez feita");

function renderPreventivas() {
  const filtro = $("#filtro-prev").value;
  const ordem = (a, b) => (a.plano.ordem ?? 999) - (b.plano.ordem ?? 999);
  const html = quadros.filter((q) => noFiltro(q.veiculo)).map((q) => {
    const v = q.veiculo;
    const blocos = [];
    for (const g of programas.filter((x) => x.veiculo_id === v.id)) {
      const ativas = q.preventivas.filter((s) => s.programa && s.programa.id === g.id);
      const inativas = planos.filter((p) => p.plano_manutencao_id === g.id && (p.ativo === false || g.ativo === false)).map((p) => ({ plano: p, inativa: true }));
      const linhas = [...ativas.filter((s) => !filtro || s.estado === filtro), ...(filtro ? [] : inativas.sort(ordem))];
      if (filtro && !linhas.length) continue;
      const pa = q.paradas.find((x) => x.programa.id === g.id);
      const ids = pa ? pa.itens.map((s) => s.plano.id) : [];
      blocos.push(`<tr class="veic-plano-cab${g.ativo === false ? " inativa" : ""}"><td colspan="${NCOL}"><div class="veic-plano-linha">
        <div><b>${esc(g.nome)}</b> <small class="dica">${g.tipo === "simples" ? "plano simples" : `${ativas.length + inativas.length} atividades`} · ${esc(contagemTexto(g))}${g.ativo === false ? " · desativado" : ""}</small>
          ${pa && g.ativo !== false ? `<br><span class="veic-parada">Próxima ${esc(pa.texto)}${pa.semBase ? ` · ${pa.semBase} sem base` : ""}</span>` : ""}</div>
        <span class="linha-acoes">${pa && pa.estado !== "sem" ? etiqueta(V.CLASSE_ESTADO[pa.estado], V.ROTULO_ESTADO[pa.estado]) : ""}
          ${ids.length ? `<button class="btn btn-claro" type="button" data-baixa="${esc(ids.join(","))}" data-baixa-programa="${esc(g.id)}">Dar baixa</button>
            <button class="btn btn-claro" type="button" data-reprogramar="${esc(ids.join(","))}" data-reprogramar-programa="${esc(g.id)}">Reprogramar</button>` : ""}
          <button class="btn-link" type="button" data-programa="${esc(g.id)}">Editar plano</button></span></div></td></tr>`
        + linhas.map((s) => linhaPreventiva(s, v)).join(""));
    }
    const avulsasInat = planos.filter((p) => p.veiculo_id === v.id && !p.plano_manutencao_id && p.ativo === false).map((p) => ({ plano: p, inativa: true }));
    const avulsas = [...q.preventivas.filter((s) => !s.programa && (!filtro || s.estado === filtro)), ...(filtro ? [] : avulsasInat)];
    if (avulsas.length) blocos.push((blocos.length ? `<tr class="veic-plano-cab"><td colspan="${NCOL}"><b>Preventivas avulsas</b> <small class="dica">fora de um plano</small></td></tr>` : "")
      + avulsas.map((s) => linhaPreventiva(s, v)).join(""));
    if (!blocos.length) return "";
    return `<tr class="veic-grupo"><th colspan="${NCOL}">${esc(v.nome)}${v.ativo === false ? " (inativo)" : ""}</th></tr>` + blocos.join("");
  }).join("");
  $("#tab-prev tbody").innerHTML = html;
  $("#vazio-prev").hidden = !!html;
}

// ---------------------------------------------------------------- marcadores
function renderMarcadores() {
  const qs = quadros.filter((q) => noFiltro(q.veiculo) && q.veiculo.ativo !== false && V.usaLeitura(q.veiculo));
  $("#tab-marc tbody").innerHTML = qs.map((q) => {
    const v = q.veiculo, a = q.atual;
    const uso = [q.uso.kmDia ? `${V.numBR(q.uso.kmDia * 30)} km/mês` : "", q.uso.horasDia ? `${V.numBR(q.uso.horasDia * 30, 1)} h/mês` : ""].filter(Boolean).join(" · ") || "—";
    return `<tr><td><b>${esc(v.nome)}</b>${deQuem(v)}</td><td>${a ? V.dataBR(a.data) : "—"}</td>
      <td class="num">${V.usaKm(v) && a ? V.numBR(a.km) : "—"}</td><td class="num">${V.usaHoras(v) && a ? V.numBR(a.horas, 1) : "—"}</td>
      <td>${uso}</td><td>${q.marcador.limite ? V.dataBR(q.marcador.limite) : "hoje"}</td>
      <td>${etiqueta(V.CLASSE_MARCADOR[q.marcador.estado], V.ROTULO_MARCADOR[q.marcador.estado], q.marcador.texto)}</td>
      <td class="acao-cel"><button class="btn btn-primary" type="button" data-leitura="${esc(v.id)}">Lançar</button></td></tr>`;
  }).join("");
  const todas = quadros.filter((q) => noFiltro(q.veiculo)).flatMap((q) => q.leituras.map((l) => ({ ...l, veiculo: q.veiculo })))
    .sort((a, b) => b.data.localeCompare(a.data)).slice(0, 300);
  $("#tab-leituras tbody").innerHTML = todas.map((l) => `<tr><td>${V.dataBR(l.data)}</td><td>${esc(l.veiculo.nome)}</td>
    <td class="num">${l.km == null ? "—" : V.numBR(l.km)}</td><td class="num">${l.horas == null ? "—" : V.numBR(l.horas, 1)}</td>
    <td>${l.origem === "servico" ? "Anotada no serviço" : esc((marcadores.find((m) => m.id === l.id) || {}).observacao || "Leitura")}</td>
    <td class="acao-cel">${l.origem === "marcador" ? `<button class="btn-link" type="button" data-editar-leitura="${esc(l.id)}">Editar</button>` : `<button class="btn-link" type="button" data-servico="${esc(l.id)}">Ver serviço</button>`}</td></tr>`).join("");
  $("#vazio-leituras").hidden = todas.length > 0;
}

// ---------------------------------------------------------------- serviços e despesas
const clipe = (servicoId) => {
  const n = anexos.filter((a) => a.servico_id === servicoId).length;
  return n ? `<span class="veic-clipe" title="${n} ${n === 1 ? "arquivo" : "arquivos"}">📎 ${n}</span>` : '<span class="dica">—</span>';
};
const kmHoras = (s) => [s.km != null ? V.kmBR(s.km) : "", s.horas != null ? V.horasBR(s.horas) : ""].filter(Boolean).join("<br>") || "—";

function servicosFiltrados() {
  const termo = $("#busca-serv").value.trim().toLowerCase();
  const tipo = $("#filtro-tipo").value, ano = $("#filtro-ano").value;
  return servicos.filter((s) => noFiltro(s) && (!tipo || s.tipo === tipo) && (!ano || s.data.startsWith(ano)) && (!termo
    || [s.descricao, s.fornecedor, s.nota, s.observacao, s.categoria, (s.itens || []).map((i) => i.descricao).join(" ")].join(" ").toLowerCase().includes(termo)));
}

function renderServicos() {
  const tipoAtual = $("#filtro-tipo").value, anoAtual = $("#filtro-ano").value;
  $("#filtro-tipo").innerHTML = `<option value="">Todos os tipos</option>${opcoes(V.TIPOS_SERVICO, tipoAtual)}`;
  const anos = [...new Set(servicos.map((s) => s.data.slice(0, 4)))].sort().reverse();
  $("#filtro-ano").innerHTML = `<option value="">Todos os anos</option>${opcoes(anos, anoAtual)}`;
  const lista = servicosFiltrados();
  $("#tab-serv tbody").innerHTML = lista.map((s) => {
    const cumpridas = (s.planos || []).map((id) => planos.find((p) => p.id === id)).filter(Boolean).map(nomeAtividade);
    const itens = (s.itens || []).map((i) => `${i.qtd && i.qtd !== 1 ? `${V.numBR(i.qtd, 2)}× ` : ""}${i.descricao}`);
    return `<tr class="clicavel" tabindex="0" data-servico="${esc(s.id)}">
      <td>${V.dataBR(s.data)}</td>
      <td><b>${esc(s.descricao)}</b>${filtroVeiculo ? "" : `<br><small class="dica">${esc(nomeVeiculo(s.veiculo_id))}</small>`}
        ${cumpridas.length ? `<br><small class="ok-texto">✓ ${esc(cumpridas.join(", "))}</small>` : ""}${itens.length ? `<br><small class="dica">${esc(itens.join(" · "))}</small>` : ""}</td>
      <td><span class="tipo veic-tipo-${esc(s.tipo)}">${esc(s.tipo === "despesa" ? s.categoria || "Despesa" : rotuloTipo(V.TIPOS_SERVICO, s.tipo))}</span></td>
      <td class="num">${kmHoras(s)}</td><td>${esc(s.fornecedor || "—")}${s.nota ? `<br><small class="dica">NF ${esc(s.nota)}</small>` : ""}</td>
      <td class="num">${s.valor != null ? moeda(s.valor) : "—"}</td><td>${clipe(s.id)}</td></tr>`;
  }).join("");
  $("#vazio-serv").hidden = lista.length > 0;
}

const PERIODOS = () => {
  const ano = Number(hoje.slice(0, 4));
  const anos = [...new Set(servicos.map((s) => Number(s.data.slice(0, 4))))].filter((a) => a < ano - 1).sort((a, b) => b - a);
  return [["ano", `Este ano (${ano})`], ["12m", "Últimos 12 meses"], ["anterior", `Ano passado (${ano - 1})`], ...anos.map((a) => [String(a), String(a)]), ["tudo", "Tudo"]];
};
function intervaloPeriodo(p) {
  const ano = Number(hoje.slice(0, 4));
  if (p === "ano") return { de: `${ano}-01-01`, ate: hoje };
  if (p === "12m") return { de: V.somarDias(hoje, -365), ate: hoje };
  if (p === "anterior") return { de: `${ano - 1}-01-01`, ate: `${ano - 1}-12-31` };
  if (/^\d{4}$/.test(p)) return { de: `${p}-01-01`, ate: `${p}-12-31` };
  return { de: null, ate: null };
}

function barras(lista, rotulo) {
  if (!lista.length) return '<p class="dica">Nada no período.</p>';
  const max = Math.max(...lista.map((x) => x.total));
  const total = lista.reduce((t, x) => t + x.total, 0);
  return `<ul class="barras">${lista.map((x) => `<li><span class="barra-rotulo">${esc(rotulo(x.chave))}</span>
    <span class="barra-trilho"><span class="barra serie-1" style="width:${Math.max(2, (x.total / max) * 100)}%"></span>
    <span class="barra-valor">${moeda(x.total)} <small>${Math.round((x.total / total) * 100)}%</small></span></span></li>`).join("")}</ul>`;
}
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const mesTexto = (am) => `${MESES[Number(am.slice(5, 7)) - 1]}/${am.slice(2, 4)}`;

function despesasDoPeriodo() {
  const { de, ate } = intervaloPeriodo($("#periodo").value);
  return { de, ate, lista: servicos.filter((s) => noFiltro(s) && s.valor != null && (!de || s.data >= de) && (!ate || s.data <= ate)) };
}

function renderDespesas() {
  const atual = $("#periodo").value || "ano";
  $("#periodo").innerHTML = opcoes(PERIODOS(), atual);
  const { de, ate, lista } = despesasDoPeriodo();
  const r = V.resumoDespesas(lista);
  const meses = r.porMes.length || 1;
  const leituras = quadros.filter((q) => noFiltro(q.veiculo)).flatMap((q) => (filtroVeiculo ? q.leituras : []));
  const porKm = filtroVeiculo ? V.custoPorKm(r.total, leituras, de, ate) : null;
  const servicosVal = lista.filter((s) => s.tipo !== "despesa").reduce((t, s) => t + Number(s.valor), 0);
  $("#desp-kpis").innerHTML = [
    kpi("Total no período", moeda(r.total), `${r.n} ${r.n === 1 ? "lançamento" : "lançamentos"}`, "kpi-destaque"),
    kpi("Manutenção", moeda(servicosVal), "preventiva, corretiva e peças"),
    kpi("Outras despesas", moeda(r.total - servicosVal), "combustível, IPVA, seguro..."),
    kpi("Média por mês", moeda(r.total / meses), `em ${meses} ${meses === 1 ? "mês com gasto" : "meses com gasto"}`),
    ...(filtroVeiculo && V.usaKm(veiculoDe(filtroVeiculo)) ? [kpi("Custo por km", porKm ? moeda(porKm) : "—", porKm ? "no período, pelas leituras" : "precisa de leituras no período")] : []),
    ...(!filtroVeiculo && ativos().length > 1 ? [kpi("Por item", r.porVeiculo.slice(0, 2).map((x) => `${esc(nomeVeiculo(x.chave))}`).join(" · ") || "—",
      r.porVeiculo.slice(0, 2).map((x) => moeda(x.total)).join(" · "))] : []),
  ].join("");
  $("#desp-cat").innerHTML = barras(r.porCategoria, (k) => k);
  $("#desp-mes").innerHTML = barras(r.porMes, mesTexto);
  $("#tab-desp tbody").innerHTML = lista.map((s) => `<tr class="clicavel" tabindex="0" data-servico="${esc(s.id)}">
    <td>${V.dataBR(s.data)}</td><td><b>${esc(s.descricao)}</b>${filtroVeiculo ? "" : `<br><small class="dica">${esc(nomeVeiculo(s.veiculo_id))}</small>`}${s.fornecedor ? `<br><small class="dica">${esc(s.fornecedor)}</small>` : ""}</td>
    <td>${esc(V.categoriaDe(s))}</td><td class="num">${moeda(Number(s.valor))}</td><td>${clipe(s.id)}</td></tr>`).join("");
  $("#vazio-desp").hidden = lista.length > 0;
}

function renderVeiculos() {
  $("#tab-veic tbody").innerHTML = veiculos.map((v) => {
    const q = quadroDe(v.id);
    const docs = anexos.filter((a) => a.veiculo_id === v.id && !a.servico_id).length;
    const nPrev = planos.filter((p) => p.veiculo_id === v.id && p.ativo !== false).length;
    return `<tr class="clicavel${v.ativo === false ? " inativa" : ""}" tabindex="0" data-veiculo-editar="${esc(v.id)}">
      <td><b>${esc(v.nome)}</b>${deQuem(v)}<br><small class="dica">${esc(rotuloTipo(V.TIPOS_VEICULO, v.tipo))}${v.ano ? ` · ${esc(v.ano)}` : ""}</small></td>
      <td>${esc(v.placa || v.chassi || "—")}</td><td>${esc([v.marca, v.modelo].filter(Boolean).join(" ") || "—")}</td>
      <td>${esc(V.medidorTexto(v))}</td><td class="num">${nPrev}</td><td class="num">${docs}</td>
      <td>${v.ativo === false ? etiqueta("s-baixada", "Inativo") : etiqueta(V.CLASSE_ESTADO[q.estado] || "s-ativa", q.estado === "vencida" ? "Pede atenção" : q.estado === "proxima" ? "Próximo aviso" : "Em dia")}</td></tr>`;
  }).join("");
}

// ---------------------------------------------------------------- abas
function irPara(nome) {
  aba = nome;
  for (const b of $$("#veic-abas [role=tab]")) {
    const sel = b.dataset.aba === nome;
    b.setAttribute("aria-selected", String(sel));
    b.tabIndex = sel ? 0 : -1;
    $(`#${b.getAttribute("aria-controls")}`).hidden = !sel;
  }
  if (location.hash.slice(1) !== nome) history.replaceState(null, "", nome === "geral" ? location.pathname + location.search : `#${nome}`);
}

// ---------------------------------------------------------------- anexos (notas fiscais, fotos, documentos)
const tamanho = (b) => (b > 1048576 ? `${(b / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
function blocoAnexos(lista, titulo, dica) {
  return `<fieldset class="bloco"><legend>${titulo}</legend>
    ${lista.length ? `<ul class="lista-arquivos">${lista.map((a) => `<li><span>📎 <b>${esc(a.nome)}</b> <small class="dica">${a.tamanho ? tamanho(a.tamanho) : ""}${a.descricao ? ` · ${esc(a.descricao)}` : ""}</small></span>
      <span class="linha-acoes"><button class="btn-link" type="button" data-anexo-abrir="${esc(a.id)}">Abrir</button>
      <button class="btn-link perigo" type="button" data-anexo-apagar="${esc(a.id)}">Apagar</button></span></li>`).join("")}</ul>` : ""}
    <label class="veic-arquivos">Anexar arquivos <small>(PDF, foto ou XML da NF-e, até 20 MB cada; dá para escolher vários)</small>
      <input type="file" name="arquivos" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.xml,application/pdf,image/*,text/xml,application/xml"></label>
    <p class="dica">${dica}</p></fieldset>`;
}
function ligarAnexos(form, depois) {
  form.addEventListener("click", async (e) => {
    const abrir = e.target.closest("[data-anexo-abrir]");
    const apagar = e.target.closest("[data-anexo-apagar]");
    if (abrir) {
      const a = anexos.find((x) => x.id === abrir.dataset.anexoAbrir);
      const janela = window.open("", "_blank");
      try {
        const url = await armazem.veiculos.urlAnexo(a.caminho);
        if (janela) janela.location = url; else location.href = url;
      } catch (err) {
        if (janela) janela.close();
        avisar("Não foi possível abrir: " + err.message);
      }
    }
    if (apagar) {
      const a = anexos.find((x) => x.id === apagar.dataset.anexoApagar);
      if (!confirm(`Apagar o arquivo ${a.nome}?`)) return;
      try {
        await armazem.veiculos.apagarAnexo(a.caminho).catch(() => {});
        await col("veiculos_anexos").remover(a.id);
        anexos = anexos.filter((x) => x.id !== a.id);
        apagar.closest("li").remove();
        avisar("Arquivo apagado.");
        depois && depois();
      } catch (err) {
        avisar("Não foi possível apagar: " + err.message);
      }
    }
  });
}
// Envia os arquivos escolhidos e grava cada um ligado ao veículo (e ao serviço). Devolve quantos falharam.
async function enviarArquivos(arquivos, { veiculo, servicoId = null }) {
  let falhas = 0;
  for (const arq of arquivos) {
    try {
      const caminho = await armazem.veiculos.enviarAnexo(veiculo.id, arq);
      await col("veiculos_anexos").salvar({ perfil_id: veiculo.perfil_id, veiculo_id: veiculo.id, servico_id: servicoId, nome: arq.name.slice(0, 200),
        caminho, tamanho: arq.size, tipo: arq.type || null });
    } catch (err) {
      falhas += 1;
      avisar(`${arq.name}: ${err.message}`);
    }
  }
  return falhas;
}
async function apagarArquivosDe(filtro) {
  for (const a of anexos.filter(filtro)) await armazem.veiculos.apagarAnexo(a.caminho).catch(() => {});
}

// Compartilhar: só o dono (ou o administrador) escolhe, entre as pessoas que têm o módulo
const podeCompartilhar = (v) => !v.id || meu(v);
const pessoasParaCompartilhar = (v) => pessoas.filter((x) => x.id !== (v.perfil_id || perfil.id));

// Tipos e modelos de plano em grupos (<optgroup>)
const tiposAgrupados = (atual) => V.GRUPOS_TIPO.map(([g, l]) => `<optgroup label="${esc(g)}">${opcoes(l, atual)}</optgroup>`).join("");
const modeloOutros = (m) => /^(bike|filtro|ar-|anual)/.test(m.id);
const modelosAgrupados = () => [["Veículos", (m) => !modeloOutros(m)], ["Outros itens", modeloOutros]]
  .map(([g, f]) => `<optgroup label="${g}">${opcoes(V.MODELOS_PLANO.filter(f).map((m) => [m.id, m.nome]), "")}</optgroup>`).join("");

// ---------------------------------------------------------------- diálogo: item (veículo, bike, filtro...)
function abrirVeiculo(id) {
  const existente = veiculoDe(id);
  const v = existente ? { ...existente } : { tipo: "carro", medidor: "km", ativo: true };
  const docs = existente ? anexos.filter((a) => a.veiculo_id === v.id && !a.servico_id) : [];
  const dlg = $("#dlg-veiculo");
  dlg.innerHTML = `<form id="form-veiculo">
    <div class="dlg-cab"><h2 id="titulo-veiculo">${existente ? esc(v.nome) : "Novo item"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <div class="campos">
        <label class="c3">Nome / apelido<input name="nome" value="${esc(v.nome)}" required maxlength="80" placeholder="Ex.: Hilux, Moto, Bike, Filtro da cozinha"></label>
        <label class="c3">Tipo<select name="tipo">${tiposAgrupados(v.tipo)}</select></label>
        <label class="c2">Marca<input name="marca" value="${esc(v.marca)}" maxlength="60"></label>
        <label class="c2">Modelo<input name="modelo" value="${esc(v.modelo)}" maxlength="80"></label>
        <label class="c2">Ano<input name="ano" value="${esc(v.ano)}" maxlength="20" placeholder="2022/2023"></label>
        <label class="c2 so-motor">Placa<input name="placa" value="${esc(v.placa)}" maxlength="20"></label>
        <label class="c2">Chassi / nº de série<input name="chassi" value="${esc(v.chassi)}" maxlength="40"></label>
        <label class="c2 so-motor">Renavam<input name="renavam" value="${esc(v.renavam)}" maxlength="30"></label>
        <label class="c3">Controle<select name="medidor">${opcoes(V.MEDIDORES, v.medidor)}</select></label>
        <label class="c3 so-motor">Combustível<input name="combustivel" value="${esc(v.combustivel)}" maxlength="30" list="lista-combustivel"></label>
        <datalist id="lista-combustivel"><option>Flex</option><option>Gasolina</option><option>Etanol</option><option>Diesel</option><option>Elétrico</option><option>Híbrido</option><option>GNV</option></datalist>
        <label class="c3">Data de aquisição / instalação<input type="date" name="aquisicao" value="${esc(v.aquisicao)}"></label>
        <label class="c3 veic-check"><input type="checkbox" name="ativo"${v.ativo !== false ? " checked" : ""}> Em uso (desmarque quando vender ou deixar de usar: o histórico fica guardado e os avisos param)</label>
        <label class="c6">Observações<textarea name="observacao" rows="2" maxlength="2000">${esc(v.observacao)}</textarea></label>
        ${existente ? "" : `<label class="c3 campo-km">Leitura de hoje: km<input name="km0" inputmode="decimal" placeholder="opcional"></label>
        <label class="c3 campo-horas">Leitura de hoje: horas<input name="horas0" inputmode="decimal" placeholder="opcional"></label>`}
        <p class="c6 dica" id="dica-medidor"></p>
      </div>
      ${podeCompartilhar(v) ? `<fieldset class="bloco"><legend>Quem mais vê e lança neste item</legend>
        <div class="opcoes veic-opcoes">${pessoasParaCompartilhar(v).map((x) => `<label><input type="checkbox" name="compartilhado_com" value="${esc(x.id)}"${(v.compartilhado_com || []).includes(x.id) ? " checked" : ""}> ${esc(x.nome)}</label>`).join("")
          || '<span class="dica">Ninguém mais tem o módulo Manutenções. Libere em Usuários e permissões.</span>'}</div>
        <p class="dica">As pessoas marcadas veem o item, lançam leituras, serviços e despesas e recebem os avisos por e-mail. Só o dono altera o cadastro e o compartilhamento.</p></fieldset>`
        : `<p class="dica">Item de ${esc(nomePessoa(v.perfil_id))}, compartilhado com você. Só o dono altera o cadastro.</p>`}
      ${existente ? blocoAnexos(docs, "Documentos", "Manual, nota de compra, garantia, CRLV, apólice do seguro. As notas de cada serviço ficam no próprio serviço.")
        : '<p class="dica">Depois de salvar, anexe os documentos (manual, nota, garantia) e cadastre o plano de manutenção.</p>'}
    </div>
    <div class="dlg-rodape">
      ${existente && meu(v) ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-veiculo">Excluir</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar</button>
    </div>
  </form>`;
  const form = $("#form-veiculo", dlg);
  if (existente) ligarAnexos(form, () => renderVeiculos());
  // O tipo sugere o controle (veículo: km ou horas; o resto: só por tempo) enquanto a pessoa não escolher outro
  let medidorEscolhido = !!existente;
  const temDadosMotor = !!(existente && (v.placa || v.renavam || v.combustivel));
  const ajustarItem = () => {
    const motor = V.ehMotorizado({ tipo: form.tipo.value });
    $$(".so-motor", form).forEach((x) => (x.hidden = !motor && !temDadosMotor));
    const med = { medidor: form.medidor.value };
    $$(".campo-km", form).forEach((x) => (x.hidden = !V.usaKm(med)));
    $$(".campo-horas", form).forEach((x) => (x.hidden = !V.usaHoras(med)));
    $("#dica-medidor", form).textContent = med.medidor === "tempo"
      ? "Só por tempo: as preventivas contam em meses a partir da última vez feita (ex.: revisão anual da bike, refil do filtro a cada 6 meses). Não há leitura para lançar."
      : "Com leitura: as preventivas vencem pelo que vier primeiro (tempo, km ou horas) e o site pede uma leitura a cada 3 meses.";
  };
  form.tipo.addEventListener("change", () => { if (!medidorEscolhido) form.medidor.value = V.medidorPadrao(form.tipo.value); ajustarItem(); });
  form.medidor.addEventListener("change", () => { medidorEscolhido = true; ajustarItem(); });
  ajustarItem();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const dados = { ...v, perfil_id: v.perfil_id || perfil.id };
    for (const c of ["nome", "tipo", "marca", "modelo", "ano", "placa", "chassi", "renavam", "medidor", "combustivel", "aquisicao", "observacao"])
      dados[c] = String(f.get(c) || "").trim() || null;
    if (dados.placa) dados.placa = dados.placa.toUpperCase();
    dados.ativo = f.get("ativo") === "on";
    if (podeCompartilhar(v)) dados.compartilhado_com = f.getAll("compartilhado_com").filter((id) => id !== dados.perfil_id);
    if (!dados.nome) return avisar("Informe o nome do item.");
    if (!V.ehMotorizado(dados) && !temDadosMotor) dados.placa = dados.renavam = dados.combustivel = null;
    const km0 = V.usaKm(dados) ? numeroOuNull(f.get("km0")) : null, h0 = V.usaHoras(dados) ? numeroOuNull(f.get("horas0")) : null;
    try {
      const salvo = existente && !meu(v) ? v : await col("veiculos").salvar(dados); // compartilhado: só anexa documentos
      if (!existente && (km0 != null || h0 != null)) await col("veiculos_marcadores").salvar({ perfil_id: salvo.perfil_id, veiculo_id: salvo.id, data: hoje, km: km0, horas: h0, observacao: "Leitura do cadastro" });
      const arquivos = existente ? [...(form.arquivos?.files || [])] : [];
      if (arquivos.length) await enviarArquivos(arquivos, { veiculo: salvo });
      avisar(existente ? "Item salvo." : "Item cadastrado. Agora monte o plano de manutenção dele.");
      dlg.close();
      await recarregar();
      if (!existente) { filtroVeiculo = salvo.id; renderTudo(); irPara("preventivas"); abrirPrograma(null, salvo.id); }
    } catch (err) {
      avisar("Não foi possível salvar: " + err.message);
    }
  });
  $("#btn-excluir-veiculo", form)?.addEventListener("click", async () => {
    const nServ = servicos.filter((s) => s.veiculo_id === v.id).length;
    if (!confirm(`Excluir ${v.nome} e todo o histórico dele (${nServ} serviços e despesas, leituras, preventivas e arquivos)? Se só vendeu ou deixou de usar, prefira desmarcar "Em uso".`)) return;
    try {
      await apagarArquivosDe((a) => a.veiculo_id === v.id);
      await col("veiculos").remover(v.id);
      dlg.close();
      avisar("Item excluído.");
      await recarregar();
    } catch (err) {
      avisar("Não foi possível excluir: " + err.message);
    }
  });
  dlg.showModal();
}

// ---------------------------------------------------------------- diálogo: leitura (marcador)
const selVeiculo = (atual, { soAtivos = true, soLeitura = false } = {}) =>
  opcoes((soAtivos ? veiculos.filter((v) => v.ativo !== false || v.id === atual) : veiculos)
    .filter((v) => !soLeitura || V.usaLeitura(v) || v.id === atual).map((v) => [v.id, v.nome]), atual);

function abrirLeitura(veiculoId, leituraId = null) {
  const m = leituraId ? marcadores.find((x) => x.id === leituraId) : null;
  const comLeitura = ativos().filter(V.usaLeitura);
  const vid = (m && m.veiculo_id) || veiculoId || (comLeitura.some((v) => v.id === filtroVeiculo) ? filtroVeiculo : (comLeitura[0] || {}).id);
  if (!vid) return avisar("Nenhum item com leitura de km ou horas. Os itens só por tempo não têm leitura.");
  const dlg = $("#dlg-leitura");
  dlg.innerHTML = `<form id="form-leitura">
    <div class="dlg-cab"><h2 id="titulo-leitura">${m ? "Editar leitura" : "Lançar leitura"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <div class="campos">
        <label class="c4">Item<select name="veiculo_id" required>${selVeiculo(vid, { soLeitura: true })}</select></label>
        <label class="c2">Data<input type="date" name="data" value="${esc((m && m.data) || hoje)}" max="${hoje}" required></label>
        <label class="c3 campo-km">Hodômetro (km)<input name="km" inputmode="decimal" value="${esc(num1(m && m.km))}" autocomplete="off"></label>
        <label class="c3 campo-horas">Horímetro (horas)<input name="horas" inputmode="decimal" value="${esc(num1(m && m.horas))}" autocomplete="off"></label>
        <label class="c6">Observação<input name="observacao" value="${esc(m && m.observacao)}" maxlength="300" placeholder="opcional"></label>
      </div>
      <p class="dica" id="leitura-anterior"></p>
    </div>
    <div class="dlg-rodape">
      ${m ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-leitura">Excluir</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar leitura</button>
    </div>
  </form>`;
  const form = $("#form-leitura", dlg);
  const ajustar = () => {
    const v = veiculoDe(form.veiculo_id.value);
    const q = v && quadroDe(v.id);
    $(".campo-km", form).hidden = !V.usaKm(v);
    $(".campo-horas", form).hidden = !V.usaHoras(v);
    $("#leitura-anterior", form).textContent = q && q.atual
      ? `Última leitura: ${V.dataBR(q.atual.data)}${q.atual.km != null && V.usaKm(v) ? ` · ${V.kmBR(q.atual.km)}` : ""}${q.atual.horas != null && V.usaHoras(v) ? ` · ${V.horasBR(q.atual.horas)}` : ""}.`
      : "Primeira leitura deste item.";
  };
  form.veiculo_id.addEventListener("change", ajustar);
  ajustar();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = veiculoDe(form.veiculo_id.value);
    const km = V.usaKm(v) ? numeroOuNull(form.km.value) : null, horas = V.usaHoras(v) ? numeroOuNull(form.horas.value) : null;
    if (km == null && horas == null) return avisar(`Informe ${V.medidorTexto(v) === "horas" ? "as horas" : "a quilometragem"}.`);
    if ((km != null && km < 0) || (horas != null && horas < 0)) return avisar("A leitura não pode ser negativa.");
    const q = quadroDe(v.id);
    const outras = q.leituras.filter((l) => !(l.origem === "marcador" && l.id === (m && m.id)) && l.data <= form.data.value);
    const maxKm = Math.max(-1, ...outras.map((l) => l.km ?? -1)), maxH = Math.max(-1, ...outras.map((l) => l.horas ?? -1));
    if ((km != null && km < maxKm) || (horas != null && horas < maxH))
      if (!confirm(`A leitura está menor que uma anterior (${km != null && km < maxKm ? V.kmBR(maxKm) : V.horasBR(maxH)}). O hodômetro foi trocado ou houve erro de digitação? Salvar assim mesmo?`)) return;
    try {
      await col("veiculos_marcadores").salvar({ ...(m || {}), perfil_id: v.perfil_id, veiculo_id: v.id, data: form.data.value, km, horas, observacao: form.observacao.value.trim() || null });
      avisar("Leitura salva.");
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível salvar: " + err.message);
    }
  });
  $("#btn-excluir-leitura", form)?.addEventListener("click", async () => {
    if (!confirm("Excluir esta leitura?")) return;
    await col("veiculos_marcadores").remover(m.id).catch((err) => avisar(err.message));
    dlg.close();
    await recarregar();
  });
  dlg.showModal();
  (V.usaKm(veiculoDe(form.veiculo_id.value)) ? form.km : form.horas).focus();
}

// ---------------------------------------------------------------- diálogo: preventiva
const selPrograma = (veiculoId, atual) => `<option value="">Avulsa (fora de um plano)</option>${opcoes(programas.filter((g) => g.veiculo_id === veiculoId).map((g) => [g.id, g.nome]), atual || "")}`;

function abrirPlano(id, veiculoId = null) {
  const existente = planos.find((p) => p.id === id);
  const p = existente ? { ...existente } : { veiculo_id: veiculoId || filtroVeiculo || (ativos()[0] || {}).id, ativo: true };
  const dlg = $("#dlg-plano");
  dlg.innerHTML = `<form id="form-plano">
    <div class="dlg-cab"><h2 id="titulo-plano">${existente ? esc(p.nome) : "Nova preventiva"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <div class="campos">
        <label class="c3">Item<select name="veiculo_id" required>${selVeiculo(p.veiculo_id)}</select></label>
        <label class="c3">O que fazer<input name="nome" value="${esc(p.nome)}" required maxlength="120" list="lista-sugestoes" placeholder="Ex.: Troca de óleo do motor e filtro"></label>
        <datalist id="lista-sugestoes"></datalist>
        <label class="c3">Plano de manutenção<select name="plano_manutencao_id">${selPrograma(p.veiculo_id, p.plano_manutencao_id)}</select></label>
        <label class="c3">Ação<select name="acao"><option value="">—</option>${opcoes(V.ACOES, p.acao || "")}</select></label>
      </div>
      <fieldset class="bloco"><legend>A cada (vale o que vencer primeiro)</legend>
        <div class="campos">
          <label class="c2">Meses<input name="intervalo_meses" inputmode="decimal" value="${esc(num1(p.intervalo_meses))}" placeholder="ex.: 12"></label>
          <label class="c2 campo-km">Quilômetros<input name="intervalo_km" inputmode="decimal" value="${esc(num1(p.intervalo_km))}" placeholder="ex.: 10000"></label>
          <label class="c2 campo-horas">Horas de uso<input name="intervalo_horas" inputmode="decimal" value="${esc(num1(p.intervalo_horas))}" placeholder="ex.: 250"></label>
        </div>
      </fieldset>
      <fieldset class="bloco"><legend>1ª vez, se for diferente do intervalo (ex.: óleo aos 1.000 km e depois a cada 6.000 km)</legend>
        <div class="campos">
          <label class="c2">Meses<input name="primeira_meses" inputmode="decimal" value="${esc(num1(p.primeira_meses))}"></label>
          <label class="c2 campo-km">Quilômetros<input name="primeira_km" inputmode="decimal" value="${esc(num1(p.primeira_km))}"></label>
          <label class="c2 campo-horas">Horas de uso<input name="primeira_horas" inputmode="decimal" value="${esc(num1(p.primeira_horas))}"></label>
        </div>
        <p class="dica">Conta a partir do início do plano de manutenção, enquanto ainda não houver uma baixa.</p>
      </fieldset>
      <fieldset class="bloco"><legend>Avisar com antecedência</legend>
        <div class="campos">
          <label class="c2">Dias antes<input name="aviso_dias" inputmode="numeric" value="${esc(p.aviso_dias ?? "")}" placeholder="${V.AVISO_DIAS_PADRAO}"></label>
          <label class="c2 campo-km">Km antes<input name="aviso_km" inputmode="decimal" value="${esc(num1(p.aviso_km))}" placeholder="2.000 km"></label>
          <label class="c2 campo-horas">Horas antes<input name="aviso_horas" inputmode="decimal" value="${esc(num1(p.aviso_horas))}" placeholder="10% do intervalo"></label>
        </div>
        <p class="dica">Em branco: ${V.AVISO_DIAS_PADRAO} dias, 2.000 km (ou metade do intervalo, se ele for menor que 4.000 km) e 10% do intervalo em horas.</p>
      </fieldset>
      <fieldset class="bloco"><legend>Última vez feita (antes de registrar aqui)</legend>
        <div class="campos">
          <label class="c2">Data<input type="date" name="ultima_data" value="${esc(p.ultima_data)}" max="${hoje}"></label>
          <label class="c2 campo-km">Km<input name="ultima_km" inputmode="decimal" value="${esc(num1(p.ultima_km))}"></label>
          <label class="c2 campo-horas">Horas<input name="ultima_horas" inputmode="decimal" value="${esc(num1(p.ultima_horas))}"></label>
        </div>
        <p class="dica" id="plano-ultima"></p>
      </fieldset>
      <div class="campos veic-mt">
        <label class="c6">Observações (óleo, peça, especificação do manual)<textarea name="observacao" rows="2" maxlength="1000">${esc(p.observacao)}</textarea></label>
        <label class="c6 veic-check"><input type="checkbox" name="ativo"${p.ativo !== false ? " checked" : ""}> Ativa (desmarque para parar de avisar sem perder o histórico)</label>
      </div>
    </div>
    <div class="dlg-rodape">
      ${existente ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-plano">Excluir</button><button class="btn btn-claro" type="button" id="btn-plano-feita">Registrar que foi feita</button><button class="btn btn-claro" type="button" id="btn-plano-reprog">Reprogramar</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar</button>
    </div>
  </form>`;
  const form = $("#form-plano", dlg);
  const ajustar = () => {
    const v = veiculoDe(form.veiculo_id.value);
    $$(".campo-km", form).forEach((x) => (x.hidden = !V.usaKm(v)));
    $$(".campo-horas", form).forEach((x) => (x.hidden = !V.usaHoras(v)));
    $("#lista-sugestoes", form).innerHTML = V.sugestoesPara(v).map((x) => `<option>${esc(x)}</option>`).join("");
    const ult = existente && V.ultimaDoPlano(existente, servicos);
    $("#plano-ultima", form).textContent = ult && ult.servico
      ? `Já existe serviço registrado com esta preventiva (${V.dataBR(ult.data)}): ele é que vale como a última vez.`
      : "Informe a data e a leitura da última troca para o site calcular a próxima. Depois, cada serviço registrado com esta preventiva passa a valer.";
  };
  form.veiculo_id.addEventListener("change", () => { form.plano_manutencao_id.innerHTML = selPrograma(form.veiculo_id.value, ""); ajustar(); });
  ajustar();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const v = veiculoDe(f.get("veiculo_id"));
    const dados = { ...p, veiculo_id: v.id, perfil_id: v.perfil_id, nome: String(f.get("nome") || "").trim(), observacao: String(f.get("observacao") || "").trim() || null,
      ativo: f.get("ativo") === "on", ultima_data: f.get("ultima_data") || null };
    for (const c of ["intervalo_meses", "intervalo_km", "intervalo_horas", "aviso_km", "aviso_horas", "ultima_km", "ultima_horas"]) dados[c] = numeroOuNull(f.get(c));
    // Campos dos planos de manutenção: só vão ao banco quando usados (assim a preventiva avulsa salva mesmo antes do SQL deles)
    const extras = { plano_manutencao_id: f.get("plano_manutencao_id") || null, acao: f.get("acao") || null,
      primeira_meses: numeroOuNull(f.get("primeira_meses")), primeira_km: V.usaKm(v) ? numeroOuNull(f.get("primeira_km")) : null,
      primeira_horas: V.usaHoras(v) ? numeroOuNull(f.get("primeira_horas")) : null };
    for (const [c, val] of Object.entries(extras)) if (val != null || c in p) dados[c] = val;
    if ([extras.primeira_meses, extras.primeira_km, extras.primeira_horas].some((x) => x != null && x <= 0)) return avisar("A 1ª vez precisa ser maior que zero.");
    dados.aviso_dias = numeroOuNull(f.get("aviso_dias")) == null ? null : Math.round(numeroOuNull(f.get("aviso_dias")));
    if (!V.usaKm(v)) dados.intervalo_km = dados.aviso_km = dados.ultima_km = null;
    if (!V.usaHoras(v)) dados.intervalo_horas = dados.aviso_horas = dados.ultima_horas = null;
    if (!dados.nome) return avisar("Informe o que fazer.");
    if (!dados.intervalo_meses && !dados.intervalo_km && !dados.intervalo_horas) return avisar("Informe pelo menos um intervalo: meses, km ou horas.");
    if ([dados.intervalo_meses, dados.intervalo_km, dados.intervalo_horas].some((x) => x != null && x <= 0)) return avisar("Os intervalos precisam ser maiores que zero.");
    try {
      await col("veiculos_planos").salvar(dados);
      avisar("Preventiva salva.");
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível salvar: " + err.message);
    }
  });
  $("#btn-excluir-plano", form)?.addEventListener("click", async () => {
    if (!confirm(`Excluir a preventiva ${p.nome}? Os serviços já registrados continuam no histórico. Para só parar os avisos, desmarque "Ativa".`)) return;
    try {
      await col("veiculos_planos").remover(p.id);
      dlg.close();
      avisar("Preventiva excluída.");
      await recarregar();
    } catch (err) {
      avisar("Não foi possível excluir: " + err.message);
    }
  });
  $("#btn-plano-feita", form)?.addEventListener("click", () => { dlg.close(); abrirServico(null, { planoId: p.id }); });
  $("#btn-plano-reprog", form)?.addEventListener("click", () => { dlg.close(); abrirReprogramar([p.id]); });
  dlg.showModal();
}

// ---------------------------------------------------------------- diálogo: reprogramar preventiva (adiar ou mudar a data)
// A nova data fica em cada atividade (adiada_para) junto com a referência da última vez feita (adiada_ref): vale até a
// próxima baixa. Só muda o prazo por tempo; o km e as horas continuam valendo.
function abrirReprogramar(ids, programaId = null) {
  const sits = quadros.flatMap((q) => q.preventivas).filter((s) => ids.includes(s.plano.id) && s.ultima);
  if (!sits.length) return avisar("Informe primeiro quando foi feita pela última vez: sem isso não há data para reprogramar.");
  const programa = programaId ? programas.find((g) => g.id === programaId) : sits[0].programa;
  const v = veiculoDe(sits[0].plano.veiculo_id);
  const datas = [...new Set(sits.map((s) => s.proxima.data).filter(Boolean))].sort();
  const algumaReprog = sits.some((s) => s.reprogramada);
  const kmAtivo = sits.some((s) => s.proxima.km != null || s.proxima.horas != null);
  const dlg = $("#dlg-reprog");
  dlg.innerHTML = `<form id="form-reprog">
    <div class="dlg-cab"><h2 id="titulo-reprog">Reprogramar preventiva</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <p><b>${esc(v.nome)}</b>${programa ? ` · ${esc(programa.nome)}` : ""}</p>
      <p>Data atual: <b>${datas.length ? datas.map(V.dataBR).join(", ") : "sem prazo por tempo"}</b>.</p>
      <div class="campos">
        <label class="c3">Nova data<input type="date" name="para" min="${hoje}" required value="${esc(algumaReprog ? sits.find((s) => s.reprogramada).reprogramada.para : "")}"></label>
        <label class="c3">Motivo (opcional)<input name="motivo" maxlength="300" placeholder="Ex.: viagem, oficina sem horário"></label>
      </div>
      <fieldset class="bloco"><legend>Atividades reprogramadas (${sits.length})</legend>
        <div class="veic-reprog-lista">${sits.map((s) => `<label><input type="checkbox" name="ids" value="${esc(s.plano.id)}" checked>
          <span>${esc(nomeAtividade(s.plano))} <small class="dica">${s.proxima.data ? V.dataBR(s.proxima.data) : "—"}${s.reprogramada ? " (já reprogramada)" : ""}</small></span></label>`).join("")}</div>
      </fieldset>
      <p class="dica">A nova data vale até a próxima baixa. Depois que o serviço for registrado, o próximo vencimento volta a seguir o plano${programa && programa.contagem === "calendario" ? " (calendário da concessionária)" : ""}.${kmAtivo ? " O limite por km continua valendo." : ""}</p>
    </div>
    <div class="dlg-rodape">
      ${algumaReprog ? '<button class="btn btn-claro esquerda" type="button" id="btn-desfazer-reprog">Desfazer reprogramação</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Reprogramar</button>
    </div>
  </form>`;
  const form = $("#form-reprog", dlg);
  const gravar = async (lista, valores) => {
    for (const s of lista) await col("veiculos_planos").salvar({ ...s.plano, ...valores(s) });
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const para = f.get("para");
    const escolhidas = sits.filter((s) => f.getAll("ids").includes(s.plano.id));
    if (!para || para < hoje) return avisar("Escolha uma data de hoje em diante.");
    if (!escolhidas.length) return avisar("Marque pelo menos uma atividade.");
    const antes = [...new Set(escolhidas.map((s) => s.proxima.data).filter(Boolean))].sort().map(V.dataBR).join(", ") || "sem data";
    if (!confirm(`Reprogramar ${escolhidas.length === 1 ? "1 atividade" : `${escolhidas.length} atividades`} de ${antes} para ${V.dataBR(para)}?\n\nOs avisos passam a contar da nova data até a próxima baixa.`)) return;
    try {
      const motivo = String(f.get("motivo") || "").trim() || null;
      await gravar(escolhidas, (s) => ({ adiada_para: para, adiada_ref: V.refUltima(s.ultima), adiada_motivo: motivo, adiada_em: hoje }));
      avisar(`Reprogramada para ${V.dataBR(para)}.`);
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível reprogramar: " + err.message);
    }
  });
  $("#btn-desfazer-reprog", form)?.addEventListener("click", async () => {
    const lista = sits.filter((s) => s.reprogramada);
    if (!confirm(`Desfazer a reprogramação de ${lista.length === 1 ? "1 atividade" : `${lista.length} atividades`}? Volta a valer a data do plano.`)) return;
    try {
      await gravar(lista, () => ({ adiada_para: null, adiada_ref: null, adiada_motivo: null, adiada_em: null }));
      avisar("Reprogramação desfeita.");
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível desfazer: " + err.message);
    }
  });
  dlg.showModal();
}

// ---------------------------------------------------------------- diálogo: plano de manutenção (simples ou detalhado)
function linhaAtividade(a = {}) {
  const c = (nome, val, ph = "") => `<input name="${nome}" inputmode="decimal" value="${esc(num1(val))}" placeholder="${ph}" aria-label="${nome}">`;
  return `<tr class="veic-ativ" data-id="${esc(a.id || "")}">
    <td><input name="a_nome" value="${esc(a.nome)}" maxlength="120" placeholder="Ex.: Óleo do motor" aria-label="Atividade" list="lista-sugestoes-prog"></td>
    <td><select name="a_acao" aria-label="Ação"><option value="">—</option>${opcoes(V.ACOES.map(([k, r]) => [k, r.split(" / ")[0]]), a.acao || "")}</select></td>
    <td>${c("a_meses", a.intervalo_meses, "meses")}</td><td class="campo-km">${c("a_km", a.intervalo_km, "km")}</td><td class="campo-horas">${c("a_horas", a.intervalo_horas, "horas")}</td>
    <td class="veic-prim">${c("a_pmeses", a.primeira_meses, "meses")}</td><td class="veic-prim campo-km">${c("a_pkm", a.primeira_km, "km")}</td><td class="veic-prim campo-horas">${c("a_phoras", a.primeira_horas, "horas")}</td>
    <td><button class="btn-link perigo" type="button" data-tirar-ativ aria-label="Tirar">✕</button></td></tr>`;
}

function abrirPrograma(id, veiculoId = null) {
  const existente = programas.find((g) => g.id === id);
  const vid0 = (existente && existente.veiculo_id) || veiculoId || filtroVeiculo || (ativos()[0] || {}).id;
  const g = existente ? { ...existente } : { veiculo_id: vid0, tipo: "detalhado", contagem: "ultima", ativo: true,
    inicio_data: (veiculoDe(vid0) || {}).aquisicao || null };
  const itens = existente ? planos.filter((p) => p.plano_manutencao_id === g.id).sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999)) : [{}];
  const outros = veiculos.filter((v) => v.ativo !== false && v.id !== g.veiculo_id);
  const dlg = $("#dlg-programa");
  dlg.innerHTML = `<form id="form-programa">
    <div class="dlg-cab"><h2 id="titulo-programa">${existente ? esc(g.nome) : "Novo plano de manutenção"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      ${existente ? "" : `<div class="campos"><label class="c6">Começar de um modelo (opcional)<select name="modelo"><option value="">Em branco</option>${modelosAgrupados()}</select></label></div>`}
      <div class="campos">
        <label class="c2">Item<select name="veiculo_id" required${existente ? " disabled" : ""}>${selVeiculo(g.veiculo_id)}</select></label>
        <label class="c4">Nome do plano<input name="nome" value="${esc(g.nome)}" required maxlength="120" placeholder="Ex.: Plano do manual, Manutenção preventiva 5.000 km"></label>
        <label class="c3">Tipo<select name="tipo">${opcoes(V.TIPOS_PLANO, g.tipo)}</select></label>
        <label class="c3">Como contar o próximo<select name="contagem">${opcoes(V.CONTAGENS, g.contagem)}</select></label>
      </div>
      <fieldset class="bloco"><legend>Início da contagem (entrega, compra ou quando o plano começou)</legend>
        <div class="campos">
          <label class="c2">Data<input type="date" name="inicio_data" value="${esc(g.inicio_data)}"></label>
          <label class="c2 campo-km">Km<input name="inicio_km" inputmode="decimal" value="${esc(num1(g.inicio_km))}" placeholder="ex.: 0"></label>
          <label class="c2 campo-horas">Horas<input name="inicio_horas" inputmode="decimal" value="${esc(num1(g.inicio_horas))}" placeholder="ex.: 0"></label>
        </div>
        <p class="dica">Vale para a atividade que ainda não teve baixa: a 1ª vez conta daqui. No calendário fixo, as próximas datas e marcas também (ex.: revisões aos 1.000 km ou 6 meses e depois a cada 6.000 km ou 6 meses da entrega).</p>
      </fieldset>
      <fieldset class="bloco"><legend id="leg-ativ">Atividades</legend>
        <div class="tabela-wrap"><table class="tabela veic-ativs">
          <thead><tr><th rowspan="2">Atividade</th><th rowspan="2">Ação</th><th colspan="3" class="veic-cab-a">A cada (o que vencer primeiro)</th><th colspan="3" class="veic-prim veic-cab-p">1ª vez, se diferente</th><th rowspan="2"></th></tr>
          <tr><th>Meses</th><th class="campo-km">Km</th><th class="campo-horas">Horas</th><th class="veic-prim">Meses</th><th class="veic-prim campo-km">Km</th><th class="veic-prim campo-horas">Horas</th></tr></thead>
          <tbody id="ativs">${itens.map(linhaAtividade).join("")}</tbody></table></div>
        <datalist id="lista-sugestoes-prog"></datalist>
        <button class="btn btn-claro" type="button" id="btn-ativ">Adicionar atividade</button>
        <p class="dica" id="dica-ativ"></p>
      </fieldset>
      <div class="campos veic-mt">
        <label class="c6">Fonte (manual, página, oficina)<input name="fonte" value="${esc(g.fonte)}" maxlength="300"></label>
        <label class="c6">Observações (o que verificar antes de pilotar, uso severo...)<textarea name="observacao" rows="2" maxlength="2000">${esc(g.observacao)}</textarea></label>
        <label class="c6 veic-check"><input type="checkbox" name="ativo"${g.ativo !== false ? " checked" : ""}> Ativo (desmarque para parar os avisos sem perder o histórico)</label>
      </div>
      ${existente && outros.length ? `<fieldset class="bloco"><legend>Copiar este plano para outro item</legend>
        <div class="campos"><label class="c3">Item<select name="copiar_para">${opcoes(outros.map((v) => [v.id, v.nome]), "")}</select></label>
        <span class="c3 veic-alinhar"><button class="btn btn-claro" type="button" id="btn-copiar-prog">Copiar</button></span></div>
        <p class="dica">Copia as atividades e os intervalos, sem as baixas.</p></fieldset>` : ""}
    </div>
    <div class="dlg-rodape">
      ${existente ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-prog">Excluir</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar</button>
    </div>
  </form>`;
  const form = $("#form-programa", dlg);
  const veic = () => veiculoDe(form.veiculo_id.value);
  const ajustar = () => {
    const v = veic(), simples = form.tipo.value === "simples";
    $$(".campo-km", form).forEach((x) => (x.hidden = !V.usaKm(v)));
    $$(".campo-horas", form).forEach((x) => (x.hidden = !V.usaHoras(v)));
    $(".veic-cab-a", form).colSpan = 1 + (V.usaKm(v) ? 1 : 0) + (V.usaHoras(v) ? 1 : 0);
    $(".veic-cab-p", form).colSpan = 1 + (V.usaKm(v) ? 1 : 0) + (V.usaHoras(v) ? 1 : 0);
    $("#lista-sugestoes-prog", form).innerHTML = V.sugestoesPara(v).map((x) => `<option>${esc(x)}</option>`).join("");
    const n = $$("#ativs tr", form).length;
    $("#btn-ativ", form).hidden = simples && n >= 1;
    $("#leg-ativ", form).textContent = simples ? "O item do plano (dá baixa nele a cada vez)" : `Atividades (${n})`;
    const soTempo = !V.usaLeitura(v);
    $("#dica-ativ", form).textContent = simples
      ? (soTempo ? "Plano simples: um item só, ex.: Revisão anual da bike, a cada 12 meses." : "Plano simples: um item só, ex.: Manutenção preventiva 5.000 km, a cada 5.000 km ou 6 meses.")
      : soTempo ? "Uma linha por atividade: o que fazer, a ação e a cada quantos meses (este item é controlado só por tempo)."
      : "Uma linha por atividade: o que fazer, a ação e a cada quanto. Vale o que vencer primeiro (meses, km ou horas).";
  };
  form.addEventListener("change", (e) => {
    if (e.target.name === "tipo" || e.target.name === "veiculo_id") ajustar();
    if (e.target.name === "modelo" && e.target.value) {
      const m = V.MODELOS_PLANO.find((x) => x.id === e.target.value);
      form.nome.value = m.nome;
      form.tipo.value = m.tipo;
      form.contagem.value = m.contagem;
      form.fonte.value = m.fonte || "";
      form.observacao.value = m.observacao || "";
      if (m.contagem === "calendario" && !form.inicio_km.value && V.usaKm(veic())) form.inicio_km.value = "0";
      $("#ativs", form).innerHTML = m.itens.map(linhaAtividade).join("");
      ajustar();
    }
  });
  $("#btn-ativ", form).addEventListener("click", () => { $("#ativs", form).insertAdjacentHTML("beforeend", linhaAtividade()); $("#ativs tr:last-child input", form).focus(); ajustar(); });
  form.addEventListener("click", (e) => { if (e.target.closest("[data-tirar-ativ]")) { e.target.closest("tr").remove(); ajustar(); } });
  ajustar();

  const lerAtividades = (v) => $$("#ativs tr", form).map((tr, i) => {
    const val = (n) => tr.querySelector(`[name=${n}]`).value;
    const a = { id: tr.dataset.id || null, ordem: i, nome: val("a_nome").trim().slice(0, 120), acao: val("a_acao") || null,
      intervalo_meses: numeroOuNull(val("a_meses")), intervalo_km: V.usaKm(v) ? numeroOuNull(val("a_km")) : null, intervalo_horas: V.usaHoras(v) ? numeroOuNull(val("a_horas")) : null,
      primeira_meses: numeroOuNull(val("a_pmeses")), primeira_km: V.usaKm(v) ? numeroOuNull(val("a_pkm")) : null, primeira_horas: V.usaHoras(v) ? numeroOuNull(val("a_phoras")) : null };
    return a;
  }).filter((a) => a.nome || a.intervalo_meses || a.intervalo_km || a.intervalo_horas);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const v = veic();
    const dados = { ...g, veiculo_id: v.id, perfil_id: v.perfil_id, nome: String(f.get("nome") || "").trim(), tipo: f.get("tipo"), contagem: f.get("contagem"),
      inicio_data: f.get("inicio_data") || null, inicio_km: V.usaKm(v) ? numeroOuNull(f.get("inicio_km")) : null,
      inicio_horas: V.usaHoras(v) ? numeroOuNull(f.get("inicio_horas")) : null, fonte: String(f.get("fonte") || "").trim() || null,
      observacao: String(f.get("observacao") || "").trim() || null, ativo: f.get("ativo") === "on" };
    const ativs = lerAtividades(v);
    if (!dados.nome) return avisar("Informe o nome do plano.");
    if (!ativs.length) return avisar("Inclua pelo menos uma atividade.");
    if (dados.tipo === "simples" && ativs.length > 1) return avisar("O plano simples tem um item só. Mude para Detalhado ou tire as linhas a mais.");
    if (dados.tipo === "simples" && !ativs[0].nome) ativs[0].nome = dados.nome;
    const ruim = ativs.find((a) => !a.nome || (!a.intervalo_meses && !a.intervalo_km && !a.intervalo_horas));
    if (ruim) return avisar(`${ruim.nome || "Atividade sem nome"}: informe o nome e pelo menos um intervalo (meses, km ou horas).`);
    if (ativs.some((a) => [a.intervalo_meses, a.intervalo_km, a.intervalo_horas, a.primeira_meses, a.primeira_km, a.primeira_horas].some((x) => x != null && x <= 0)))
      return avisar("Os intervalos precisam ser maiores que zero.");
    if (dados.contagem === "calendario" && !dados.inicio_data && dados.inicio_km == null && dados.inicio_horas == null)
      return avisar("No calendário fixo, informe o início da contagem (data e/ou km da entrega).");
    const tirar = itens.filter((p) => p.id && !ativs.some((a) => a.id === p.id));
    if (tirar.length && !confirm(`Excluir ${tirar.length === 1 ? "a atividade" : `as ${tirar.length} atividades`} ${tirar.map((p) => p.nome).join(", ")}? As baixas já registradas continuam no histórico dos serviços.`)) return;
    try {
      const salvo = await col("veiculos_planos_manutencao").salvar(dados);
      for (const a of ativs) {
        const antes = a.id ? planos.find((p) => p.id === a.id) || {} : { ativo: true };
        const { id: _, ...resto } = a;
        await col("veiculos_planos").salvar({ ...antes, ...resto, ...(a.id ? { id: a.id } : {}), veiculo_id: v.id, perfil_id: v.perfil_id, plano_manutencao_id: salvo.id });
      }
      for (const p of tirar) await col("veiculos_planos").remover(p.id);
      avisar("Plano de manutenção salvo.");
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível salvar: " + err.message);
    }
  });
  $("#btn-excluir-prog", form)?.addEventListener("click", async () => {
    if (!confirm(`Excluir o plano ${g.nome} e as ${itens.length} atividades dele? Os serviços já registrados continuam no histórico. Para só parar os avisos, desmarque "Ativo".`)) return;
    try {
      for (const p of itens) await col("veiculos_planos").remover(p.id);
      await col("veiculos_planos_manutencao").remover(g.id);
      dlg.close();
      avisar("Plano excluído.");
      await recarregar();
    } catch (err) {
      avisar("Não foi possível excluir: " + err.message);
    }
  });
  $("#btn-copiar-prog", form)?.addEventListener("click", async () => {
    const destino = veiculoDe(form.copiar_para.value);
    if (!destino || !confirm(`Copiar o plano ${g.nome} para ${destino.nome}?`)) return;
    try {
      const { id: _i, criado_em: _c, atualizado_em: _a, ...base } = g;
      const novo = await col("veiculos_planos_manutencao").salvar({ ...base, veiculo_id: destino.id, perfil_id: destino.perfil_id,
        inicio_data: destino.aquisicao || null, inicio_km: null, inicio_horas: null });
      for (const p of itens) {
        if (!p.intervalo_meses && !(V.usaKm(destino) && p.intervalo_km) && !(V.usaHoras(destino) && p.intervalo_horas)) continue;
        await col("veiculos_planos").salvar({ veiculo_id: destino.id, perfil_id: destino.perfil_id, plano_manutencao_id: novo.id, nome: p.nome, acao: p.acao,
          ordem: p.ordem, observacao: p.observacao, ativo: p.ativo !== false, aviso_dias: p.aviso_dias, aviso_km: p.aviso_km, aviso_horas: p.aviso_horas,
          intervalo_meses: p.intervalo_meses, intervalo_km: V.usaKm(destino) ? p.intervalo_km : null, intervalo_horas: V.usaHoras(destino) ? p.intervalo_horas : null,
          primeira_meses: p.primeira_meses, primeira_km: V.usaKm(destino) ? p.primeira_km : null, primeira_horas: V.usaHoras(destino) ? p.primeira_horas : null });
      }
      dlg.close();
      avisar(`Plano copiado para ${destino.nome}. Confira o início da contagem.`);
      await recarregar();
    } catch (err) {
      avisar("Não foi possível copiar: " + err.message);
    }
  });
  dlg.showModal();
}

// ---------------------------------------------------------------- diálogo: serviço, troca de peça ou despesa
function linhaItem(i = {}) {
  return `<div class="veic-item"><input name="item_desc" value="${esc(i.descricao)}" maxlength="120" placeholder="Peça ou serviço (ex.: Filtro de óleo)" aria-label="Peça ou serviço">
    <input name="item_qtd" inputmode="decimal" value="${esc(num1(i.qtd ?? ""))}" placeholder="Qtd." aria-label="Quantidade">
    <input name="item_valor" inputmode="decimal" value="${i.valor != null ? esc(String(i.valor).replace(".", ",")) : ""}" placeholder="Valor total" aria-label="Valor">
    <button class="btn-link perigo" type="button" data-tirar-item aria-label="Tirar">✕</button></div>`;
}

// planoIds + programaId: "Dar baixa" num plano de manutenção (já vem com as atividades da próxima parada marcadas)
function abrirServico(id, { veiculoId = null, planoId = null, planoIds = null, programaId = null, despesa = false } = {}) {
  const existente = servicos.find((s) => s.id === id);
  const plano = planoId && planos.find((p) => p.id === planoId);
  const marcar = planoIds ? planos.filter((p) => planoIds.includes(p.id)) : plano ? [plano] : [];
  const programa = programaId ? programas.find((g) => g.id === programaId) : null;
  const vid = (existente && existente.veiculo_id) || (marcar[0] && marcar[0].veiculo_id) || veiculoId || filtroVeiculo || (ativos()[0] || {}).id;
  const q0 = quadroDe(vid);
  const descricao = programa ? (programa.tipo === "simples" && marcar.length === 1 ? marcar[0].nome : programa.nome) : marcar.length === 1 ? marcar[0].nome : "";
  const s = existente ? { ...existente } : { veiculo_id: vid, data: hoje, tipo: despesa ? "despesa" : "preventiva", planos: marcar.map((p) => p.id), itens: [],
    descricao, km: q0 && q0.atual && q0.atual.data === hoje ? q0.atual.km : null, horas: q0 && q0.atual && q0.atual.data === hoje ? q0.atual.horas : null };
  const docs = existente ? anexos.filter((a) => a.servico_id === s.id) : [];
  const financas = pode(perfil, "financas") && !!armazem.financas;
  const dlg = $("#dlg-servico");
  dlg.innerHTML = `<form id="form-servico">
    <div class="dlg-cab"><h2 id="titulo-servico">${existente ? esc(s.descricao) : despesa ? "Nova despesa" : "Registrar serviço"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <div class="campos">
        <label class="c2">Item<select name="veiculo_id" required>${selVeiculo(s.veiculo_id, { soAtivos: !existente })}</select></label>
        <label class="c2">Tipo<select name="tipo">${opcoes(V.TIPOS_SERVICO, s.tipo)}</select></label>
        <label class="c2">Data<input type="date" name="data" value="${esc(s.data)}" max="${V.somarDias(hoje, 1)}" required></label>
        <label class="c4 descricao">Descrição<input name="descricao" value="${esc(s.descricao)}" required maxlength="200" placeholder="Ex.: Revisão dos 40.000 km"></label>
        <label class="c2">Valor total (R$)<input name="valor" inputmode="decimal" value="${s.valor != null ? esc(String(s.valor).replace(".", ",")) : ""}"></label>
        <label class="c2 so-despesa">Categoria<select name="categoria">${opcoes(V.CATEGORIAS_DESPESA, s.categoria || (V.ehMotorizado(veiculoDe(s.veiculo_id)) ? "Combustível" : "Outros"))}</select></label>
        <label class="c2 campo-km">Km no dia<input name="km" inputmode="decimal" value="${esc(num1(s.km))}"></label>
        <label class="c2 campo-horas">Horas no dia<input name="horas" inputmode="decimal" value="${esc(num1(s.horas))}"></label>
        <span class="c6 veic-quebra" aria-hidden="true"></span>
        <label class="c3">Oficina / loja / posto<input name="fornecedor" value="${esc(s.fornecedor)}" maxlength="120" list="lista-fornecedores"></label>
        <datalist id="lista-fornecedores">${[...new Set(servicos.map((x) => x.fornecedor).filter(Boolean))].map((x) => `<option>${esc(x)}</option>`).join("")}</datalist>
        <label class="c3">Nº da nota fiscal<input name="nota" value="${esc(s.nota)}" maxlength="60"></label>
      </div>
      <fieldset class="bloco nao-despesa" id="bloco-planos"><legend>Preventivas feitas neste serviço</legend><div id="planos-opcoes"></div>
        <p class="dica">As marcadas voltam a contar a partir deste serviço (data, km e horas acima).</p></fieldset>
      <fieldset class="bloco nao-despesa"><legend>Peças e serviços (opcional)</legend>
        <div id="itens">${(s.itens || []).map(linhaItem).join("")}</div>
        <button class="btn btn-claro" type="button" id="btn-item">Adicionar peça ou serviço</button>
        <p class="dica" id="soma-itens"></p></fieldset>
      <div class="campos veic-mt"><label class="c6">Observações<textarea name="observacao" rows="2" maxlength="2000">${esc(s.observacao)}</textarea></label></div>
      ${financas ? `<fieldset class="bloco"><legend>Finanças pessoais</legend>
        ${s.gasto_id ? '<label class="veic-check"><input type="checkbox" name="fin_lancar" checked> Lançado nas minhas Finanças pessoais (ao salvar, o gasto de lá é atualizado; desmarque para tirar)</label>'
          : '<label class="veic-check"><input type="checkbox" name="fin_lancar"> Lançar também como gasto nas minhas Finanças pessoais</label>'}
        <div class="campos veic-mt fin-campos">
          <label class="c2">Pago com<select name="fin_forma">${opcoes([["pix", "Pix"], ["debito", "Débito"], ["cartao", "Cartão de crédito"], ["dinheiro", "Dinheiro"], ["outro", "Outro"]], s.gasto_forma || "pix")}</select></label>
          <label class="c2 fin-parcelas">Parcelas no cartão<input name="fin_parcelas" inputmode="numeric" value="1"></label>
          <label class="c2">Categoria lá<input name="fin_categoria" value="Transporte" disabled></label>
        </div>
        <p class="dica" id="fin-dica"></p></fieldset>` : ""}
      ${blocoAnexos(docs, "Nota fiscal, fotos e documentos", "A nota, o orçamento, fotos da peça trocada ou o XML da NF-e.")}
    </div>
    <div class="dlg-rodape">
      ${existente ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-servico">Excluir</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar</button>
    </div>
  </form>`;
  const form = $("#form-servico", dlg);
  if (existente) ligarAnexos(form, () => { renderServicos(); renderDespesas(); });
  let marcados = new Set(s.planos || []);
  const ajustar = () => {
    const v = veiculoDe(form.veiculo_id.value);
    const desp = form.tipo.value === "despesa";
    $$(".campo-km", form).forEach((x) => (x.hidden = !V.usaKm(v)));
    $$(".campo-horas", form).forEach((x) => (x.hidden = !V.usaHoras(v)));
    $$(".so-despesa", form).forEach((x) => (x.hidden = !desp));
    $$(".nao-despesa", form).forEach((x) => (x.hidden = desp));
    if (form.fin_lancar) {
      $(".fin-campos", form).hidden = !form.fin_lancar.checked;
      $(".fin-parcelas", form).hidden = form.fin_forma.value !== "cartao";
      const cf = V.categoriaFinancas(v, { tipo: form.tipo.value, categoria: form.categoria.value });
      form.fin_categoria.value = [cf.categoria, cf.subcategoria].filter(Boolean).join(" › ");
      $("#fin-dica", form).textContent = V.ehMotorizado(v)
        ? "Entra como gasto na categoria Transporte (subcategoria pelo tipo: combustível, manutenção do carro, IPVA...)."
        : `Entra como gasto em ${form.fin_categoria.value}, pelo tipo do item.`;
    }
    const q = quadroDe(v.id);
    const doVeiculo = planos.filter((p) => p.veiculo_id === v.id && (p.ativo !== false || marcados.has(p.id)))
      .sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999));
    const caixa = (p) => {
      const st = (q.preventivas.find((x) => x.plano.id === p.id) || {}).estado;
      return `<label><input type="checkbox" name="planos" value="${esc(p.id)}"${marcados.has(p.id) ? " checked" : ""}> ${esc(nomeAtividade(p))}${st && st !== "ok" ? ` ${etiqueta(V.CLASSE_ESTADO[st], V.ROTULO_ESTADO[st])}` : ""}</label>`;
    };
    const grupos = [...programas.filter((g) => g.veiculo_id === v.id).map((g) => [g, doVeiculo.filter((p) => p.plano_manutencao_id === g.id)]),
      [null, doVeiculo.filter((p) => !p.plano_manutencao_id || !programas.some((g) => g.id === p.plano_manutencao_id))]].filter(([, l]) => l.length);
    $("#planos-opcoes", form).innerHTML = grupos.length ? grupos.map(([g, lista]) => {
      const pa = g && q.paradas.find((x) => x.programa.id === g.id);
      return `<div class="veic-grupo-prev">${grupos.length > 1 || g ? `<p><b>${esc(g ? g.nome : "Preventivas avulsas")}</b>${g && lista.length > 1 ? ` <span class="linha-acoes">
        ${pa && pa.itens.length ? `<button class="btn-link" type="button" data-marcar="${esc(pa.itens.map((x) => x.plano.id).join(","))}">Marcar as da próxima parada</button>` : ""}
        <button class="btn-link" type="button" data-marcar="${esc(lista.map((p) => p.id).join(","))}">Marcar todas</button>
        <button class="btn-link" type="button" data-desmarcar="${esc(lista.map((p) => p.id).join(","))}">Desmarcar</button></span>` : ""}</p>` : ""}
        <div class="opcoes veic-opcoes">${lista.map(caixa).join("")}</div></div>`;
    }).join("") : '<p class="dica">Este item ainda não tem plano de manutenção nem preventivas cadastradas.</p>';
  };
  const somar = () => {
    const vals = $$(".veic-item", form).map((l) => numeroOuNull(l.querySelector("[name=item_valor]").value)).filter((x) => x != null);
    const total = vals.reduce((t, x) => t + x, 0);
    $("#soma-itens", form).textContent = vals.length ? `Soma das peças e serviços: ${moeda(total)}${numeroOuNull(form.valor.value) == null ? " (vira o valor total se ele ficar em branco)" : ""}.` : "";
    return vals.length ? total : null;
  };
  form.addEventListener("change", (e) => {
    if (e.target.name === "planos") e.target.checked ? marcados.add(e.target.value) : marcados.delete(e.target.value);
    if (["veiculo_id", "tipo", "categoria", "fin_lancar", "fin_forma"].includes(e.target.name)) ajustar();
  });
  form.addEventListener("input", (e) => { if (e.target.name === "item_valor" || e.target.name === "valor") somar(); });
  $("#btn-item", form).addEventListener("click", () => { $("#itens", form).insertAdjacentHTML("beforeend", linhaItem()); $("#itens .veic-item:last-child input", form).focus(); });
  form.addEventListener("click", (e) => {
    if (e.target.closest("[data-tirar-item]")) { e.target.closest(".veic-item").remove(); somar(); }
    const m = e.target.closest("[data-marcar], [data-desmarcar]");
    if (m) {
      const ids = (m.dataset.marcar || m.dataset.desmarcar).split(",");
      for (const x of ids) m.dataset.marcar ? marcados.add(x) : marcados.delete(x);
      ajustar();
    }
  });
  ajustar();
  somar();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const v = veiculoDe(f.get("veiculo_id"));
    const desp = f.get("tipo") === "despesa";
    const itens = desp ? [] : $$(".veic-item", form).map((l) => ({ descricao: l.querySelector("[name=item_desc]").value.trim().slice(0, 120),
      qtd: numeroOuNull(l.querySelector("[name=item_qtd]").value), valor: numeroOuNull(l.querySelector("[name=item_valor]").value) })).filter((i) => i.descricao);
    const dados = { ...s, veiculo_id: v.id, perfil_id: v.perfil_id, tipo: f.get("tipo"), data: f.get("data"),
      categoria: desp ? f.get("categoria") : null, descricao: String(f.get("descricao") || "").trim(),
      km: V.usaKm(v) ? numeroOuNull(f.get("km")) : null, horas: V.usaHoras(v) ? numeroOuNull(f.get("horas")) : null,
      valor: numeroOuNull(f.get("valor")), fornecedor: String(f.get("fornecedor") || "").trim() || null, nota: String(f.get("nota") || "").trim() || null,
      planos: desp ? [] : [...marcados].filter((id) => planos.some((p) => p.id === id && p.veiculo_id === v.id)), itens,
      observacao: String(f.get("observacao") || "").trim() || null };
    if (!dados.descricao) return avisar("Informe a descrição.");
    if (dados.valor == null && itens.some((i) => i.valor != null)) dados.valor = Math.round(itens.reduce((t, i) => t + (i.valor || 0), 0) * 100) / 100;
    if (dados.valor != null && dados.valor < 0) return avisar("O valor não pode ser negativo.");
    if (desp && dados.valor == null) return avisar("Informe o valor da despesa.");
    if (dados.planos.length && dados.km == null && dados.horas == null && planos.some((p) => dados.planos.includes(p.id) && (p.intervalo_km || p.intervalo_horas))
      && !confirm("Sem o km/horas do dia, a próxima troca por quilometragem ou horas não tem de onde contar. Salvar assim mesmo?")) return;
    const arquivos = [...(form.arquivos?.files || [])];
    const lancar = !!(form.fin_lancar && form.fin_lancar.checked);
    if (lancar && !(dados.valor > 0)) return avisar("Para lançar nas Finanças pessoais, informe o valor.");
    try {
      // Finanças pessoais: o gasto antigo sai e entra um novo com os dados atuais (ou só sai, se desmarcou)
      if (s.gasto_id && financas) {
        await armazem.financas.apagarGasto(s.gasto_id).catch(() => {});
        dados.gasto_id = null;
      }
      if (lancar) {
        const forma = form.fin_forma.value;
        const g = await armazem.financas.salvarGasto({ perfil_id: perfil.id, data: dados.data, valor: dados.valor, forma,
          parcelas: forma === "cartao" ? form.fin_parcelas.value : 1, descricao: `${v.nome}: ${dados.descricao}`.slice(0, 120),
          ...V.categoriaFinancas(v, dados), essencial: true,
          observacao: [dados.fornecedor, dados.nota ? `NF ${dados.nota}` : ""].filter(Boolean).join(" · ") || null });
        dados.gasto_id = g.id;
      }
      const salvo = await col("veiculos_servicos").salvar(dados);
      const falhas = arquivos.length ? await enviarArquivos(arquivos, { veiculo: v, servicoId: salvo.id }) : 0;
      if (!falhas) avisar(desp ? "Despesa salva." : "Serviço registrado.");
      dlg.close();
      await recarregar();
    } catch (err) {
      avisar("Não foi possível salvar: " + err.message);
    }
  });
  $("#btn-excluir-servico", form)?.addEventListener("click", async () => {
    if (!confirm(`Excluir "${s.descricao}"${docs.length ? ` e ${docs.length} ${docs.length === 1 ? "arquivo anexado" : "arquivos anexados"}` : ""}?`)) return;
    try {
      await apagarArquivosDe((a) => a.servico_id === s.id);
      if (s.gasto_id && financas && confirm("Apagar também o gasto lançado nas Finanças pessoais?")) await armazem.financas.apagarGasto(s.gasto_id).catch(() => {});
      await col("veiculos_servicos").remover(s.id);
      dlg.close();
      avisar("Excluído.");
      await recarregar();
    } catch (err) {
      avisar("Não foi possível excluir: " + err.message);
    }
  });
  dlg.showModal();
}

// ---------------------------------------------------------------- planilhas
function csvServicos(lista, nome) {
  baixarCsv(nome, ["Data", "Item", "Tipo", "Categoria", "Descrição", "Km", "Horas", "Valor", "Oficina / loja", "Nota fiscal", "Preventivas feitas", "Peças e serviços", "Observações"],
    lista.map((s) => [V.dataBR(s.data), nomeVeiculo(s.veiculo_id), rotuloTipo(V.TIPOS_SERVICO, s.tipo), V.categoriaDe(s), s.descricao, s.km, s.horas,
      s.valor == null ? null : Number(s.valor), s.fornecedor, s.nota, (s.planos || []).map((id) => planos.find((p) => p.id === id)).filter(Boolean).map(nomeAtividade).join(", "),
      (s.itens || []).map((i) => `${i.descricao}${i.valor != null ? ` (${moeda(i.valor)})` : ""}`).join("; "), s.observacao]));
}

// ---------------------------------------------------------------- início
async function iniciar() {
  const sessao = await abrirPagina("veiculos.html");
  if (!sessao) return;
  ({ armazem, perfil } = sessao);
  prepararDialogos();
  pessoas = await armazem.veiculos.pessoas().catch(() => []);
  donos = new Map(pessoas.map((x) => [x.id, x.nome]));
  try {
    await recarregar();
  } catch (err) {
    avisar(err.message);
    $("#conteudo").insertAdjacentHTML("afterbegin", `<p class="cartao erro-geral" role="alert">${esc(err.message)}</p>`);
  }
  $("#conteudo").hidden = false;

  $("#btn-veiculo").addEventListener("click", () => abrirVeiculo(null));
  $("#btn-veiculo-vazio").addEventListener("click", () => abrirVeiculo(null));
  $("#btn-leitura").addEventListener("click", () => abrirLeitura(null));
  $("#btn-servico").addEventListener("click", () => abrirServico(null));
  $("#btn-despesa").addEventListener("click", () => abrirServico(null, { despesa: true }));
  $("#btn-despesa-2").addEventListener("click", () => abrirServico(null, { despesa: true }));
  $("#btn-plano").addEventListener("click", () => abrirPlano(null));
  $("#btn-programa").addEventListener("click", () => abrirPrograma(null));
  $("#filtro-prev").addEventListener("change", renderPreventivas);
  for (const id of ["#busca-serv", "#filtro-tipo", "#filtro-ano"]) $(id).addEventListener(id === "#busca-serv" ? "input" : "change", renderServicos);
  $("#periodo").addEventListener("change", renderDespesas);
  $("#btn-csv-serv").addEventListener("click", () => csvServicos(servicosFiltrados(), "veiculos-servicos.csv"));
  $("#btn-csv-desp").addEventListener("click", () => csvServicos(despesasDoPeriodo().lista, "veiculos-despesas.csv"));

  $("#veic-abas").addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (b) irPara(b.dataset.aba); });
  $("#veic-abas").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const abas = $$("#veic-abas [role=tab]");
    const i = abas.findIndex((b) => b.dataset.aba === aba);
    const prox = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    irPara(prox.dataset.aba);
    prox.focus();
  });

  // Cliques nas listas e cards (um ouvinte só para a tela toda)
  $("#conteudo").addEventListener("click", (e) => {
    const el = (sel) => e.target.closest(sel);
    let x;
    if ((x = el("[data-veiculo]"))) { filtroVeiculo = x.dataset.veiculo; renderTudo(); return; }
    if ((x = el("[data-ir]"))) return irPara(x.dataset.ir);
    if ((x = el("[data-leitura]"))) return abrirLeitura(x.dataset.leitura);
    if ((x = el("[data-editar-leitura]"))) return abrirLeitura(null, x.dataset.editarLeitura);
    if ((x = el("[data-reprogramar]"))) return abrirReprogramar(x.dataset.reprogramar.split(","), x.dataset.reprogramarPrograma || null);
    if ((x = el("[data-baixa]"))) return abrirServico(null, { planoIds: x.dataset.baixa.split(","), programaId: x.dataset.baixaPrograma || null });
    if ((x = el("[data-programa]"))) return abrirPrograma(x.dataset.programa);
    if ((x = el("[data-programa-veiculo]"))) return abrirPrograma(null, x.dataset.programaVeiculo);
    if ((x = el("[data-feita]"))) return abrirServico(null, { planoId: x.dataset.feita });
    if ((x = el("[data-servico-veiculo]"))) return abrirServico(null, { veiculoId: x.dataset.servicoVeiculo });
    if ((x = el("[data-plano-veiculo]"))) return abrirPlano(null, x.dataset.planoVeiculo);
    if ((x = el("[data-servico]"))) return abrirServico(x.dataset.servico);
    if ((x = el("[data-plano]"))) return abrirPlano(x.dataset.plano);
    if ((x = el("[data-veiculo-editar]"))) return abrirVeiculo(x.dataset.veiculoEditar);
  });
  $("#conteudo").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("tr.clicavel")) e.target.click();
  });

  // Link do e-mail de aviso: veiculos.html#reprogramar=<id[,id...]> abre direto a reprogramação
  const pedido = /^#reprogramar=([\w,-]+)/.exec(location.hash || hashGuardado("veiculos.html"));
  if (pedido) {
    irPara("preventivas");
    const ids = pedido[1].split(",");
    const g = programas.find((x) => ids.includes(x.id));
    const alvo = g ? quadros.flatMap((q) => q.paradas).find((pa) => pa.programa.id === g.id) : null;
    abrirReprogramar(alvo ? alvo.itens.map((s) => s.plano.id) : ids, g ? g.id : null);
    return;
  }
  const inicial = location.hash.slice(1);
  if ($$("#veic-abas [role=tab]").some((b) => b.dataset.aba === inicial)) irPara(inicial);
}

iniciar();
