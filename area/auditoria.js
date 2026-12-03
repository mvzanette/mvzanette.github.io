// Auditoria de Fragilidade (area/auditoria.html), dentro de Projetos e Arquivos: o método da planilha PT03.
// Cada auditoria tem os dados da visita, as respostas dos checklists PT01/PT02 e quantas fragilidades forem
// necessárias. Cada fragilidade recebe Criticidade, Prazo e Atuação; o nível (3 a 22) é a soma dos pontos.
// O modelo (critérios, checklists, temas sugeridos e normas) fica em auditoria-modelo.js.
// Tabelas: auditorias e auditorias_fragilidades (supabase/schema.sql).
import { abrirPagina } from "./sessao.js";
import { $, $$, esc, avisar, opcoes, prepararDialogos, baixarCsv } from "./ui.js";
import {
  CRITERIOS, TEXTO_METODO, NIVEL_MAX, pontos, nivel, FAIXAS, faixa, SITUACOES, AVALIACOES, CHECKLISTS, itemChecklist,
  REFERENCIAS, referencia, GRUPOS_TEMA, TEMAS, tema, temasDoItem, origemTema,
} from "./auditoria-modelo.js";

let armazem;
let auditorias = [];
let fragilidades = [];
let atual = null; // id da auditoria aberta
let aba = "fragilidades";
let filtroFaixa = "";
let busca = "";

const dataBR = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const num2 = (n) => String(n || 0).padStart(2, "0");
const rotuloSituacao = (s) => (SITUACOES.find(([v]) => v === s) || SITUACOES[0])[1];
const auditoriaAtual = () => auditorias.find((a) => a.id === atual) || null;
const ordenarAuditorias = (lista) => [...lista].sort((a, b) => String(b.data || "").localeCompare(String(a.data || "")) || String(a.titulo).localeCompare(String(b.titulo), "pt-BR"));
const fragsDa = (id) => fragilidades.filter((f) => f.auditoria_id === id);
// Mais prioritárias primeiro (maior nível), depois pela numeração
const porPrioridade = (lista) => [...lista].sort((a, b) => (nivel(b) ?? -1) - (nivel(a) ?? -1) || (a.numero || 0) - (b.numero || 0));

// Selo do nível: número grande e a faixa (cor pela faixa)
function selo(n, grande = false) {
  const fx = faixa(n);
  return `<span class="aud-nivel ${fx ? `fx-${fx.id}` : "fx-nada"}${grande ? " grande" : ""}" title="${fx ? esc(fx.texto) : "Classifique os três critérios"}">
    <b>${n ?? "–"}</b><small>${fx ? esc(fx.titulo) : "sem nível"}</small></span>`;
}

const listaRefs = (ids, extra) => {
  const itens = (ids || []).map(referencia).filter(Boolean).map((r) => `<span class="aud-ref" title="${esc(`${r.titulo}. ${r.apoio}`)}">${esc(r.sigla)}</span>`);
  if (extra) itens.push(`<span class="aud-ref aud-ref-extra">${esc(extra)}</span>`);
  return itens.join(" ");
};

// ---------------------------------------------------------------------------------------------------------------------
// Tela

function render() {
  const tem = auditorias.length > 0;
  $("#aud-vazio").hidden = tem;
  $("#aud-tela").hidden = !tem;
  if (!tem) {
    $("#aud-metodo-vazio").innerHTML = blocoMetodo();
    return;
  }
  if (!auditoriaAtual()) atual = ordenarAuditorias(auditorias)[0].id;
  const url = new URL(location.href);
  if (url.searchParams.get("a") !== atual) {
    url.searchParams.set("a", atual);
    history.replaceState(null, "", url);
  }
  $("#aud-abas").innerHTML = ordenarAuditorias(auditorias).map((a) => `<a class="pilula" href="?a=${esc(a.id)}" data-auditoria="${esc(a.id)}"${a.id === atual ? ' aria-current="page"' : ""}>${esc(a.titulo)}${a.data ? ` · ${dataBR(a.data)}` : ""}</a>`).join("");
  renderCabecalho();
  $$(".aud-abas-secoes [role=tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === aba)));
  ["fragilidades", "checklist", "matriz", "temas"].forEach((id) => ($(`#painel-${id}`).hidden = id !== aba));
  if (aba === "fragilidades") renderFragilidades();
  else if (aba === "checklist") renderChecklist();
  else if (aba === "matriz") renderMatriz();
  else renderTemas();
}

function blocoMetodo() {
  return `<div class="aud-metodo">
    <p>${esc(TEXTO_METODO)}</p>
    <div class="aud-metodo-grade">${CRITERIOS.map((c) => `<div><h3>${esc(c.titulo)}</h3><p class="dica">${esc(c.descricao)}</p>
      <ul>${c.opcoes.map(([v, p]) => `<li><span>${esc(v)}</span><b>${p}</b></li>`).join("")}</ul></div>`).join("")}
      <div><h3>Nível da fragilidade</h3><p class="dica">Soma dos pontos, de 3 a ${NIVEL_MAX}.</p>
      <ul>${FAIXAS.map((f, i) => `<li><span class="aud-faixa fx-${f.id}">${esc(f.titulo)}</span><b>${i === 0 ? `${f.min}+` : `${f.min}–${FAIXAS[i - 1].min - 1}`}</b></li>`).join("")}</ul></div>
    </div></div>`;
}

function renderCabecalho() {
  const a = auditoriaAtual();
  const lista = fragsDa(a.id);
  const niveis = lista.map(nivel).filter((n) => n != null);
  const media = niveis.length ? niveis.reduce((x, y) => x + y, 0) / niveis.length : null;
  const conta = Object.fromEntries(FAIXAS.map((f) => [f.id, 0]));
  niveis.forEach((n) => conta[faixa(n).id]++);
  const concluidas = lista.filter((f) => f.situacao === "concluida").length;
  const respondidos = Object.values(a.checklist || {}).filter((r) => r && (r.avaliado || r.avaliacao)).length;
  const totalItens = CHECKLISTS.reduce((t, c) => t + c.secoes.reduce((u, s) => u + s.itens.length, 0), 0);
  const info = [
    a.cliente && `<span><small>Cliente</small>${esc(a.cliente)}</span>`,
    a.local && `<span><small>Local de avaliação</small>${esc(a.local)}</span>`,
    a.data && `<span><small>Data da avaliação</small>${dataBR(a.data)}</span>`,
    (a.avaliador1 || a.avaliador2) && `<span><small>Avaliadores</small>${esc([a.avaliador1, a.avaliador2].filter(Boolean).join(" e "))}</span>`,
    a.operacoes && `<span><small>Operações</small>${esc(a.operacoes)}</span>`,
  ].filter(Boolean).join("");
  $("#aud-cab").innerHTML = `
    <div class="aud-cab-topo">
      <div class="aud-cab-texto">
        <h2>${esc(a.titulo)} ${a.situacao === "concluida" ? '<span class="etiqueta">Concluída</span>' : '<span class="etiqueta aud-em-andamento">Em andamento</span>'}</h2>
        <div class="aud-info">${info || '<span class="dica">Sem cliente, local ou avaliadores. Use “Dados da auditoria”.</span>'}</div>
        ${a.observacao ? `<p class="aud-obs">${esc(a.observacao)}</p>` : ""}
      </div>
      <div class="aud-cab-acoes">
        <button class="btn btn-primary" type="button" data-acao="nova-frag">Adicionar fragilidade</button>
        <button class="btn btn-claro" type="button" data-acao="editar">Dados da auditoria</button>
        <button class="btn btn-claro" type="button" data-acao="planilha">Baixar planilha</button>
        <button class="btn btn-claro" type="button" data-acao="imprimir">Imprimir / PDF</button>
      </div>
    </div>
    <div class="aud-kpis">
      <div class="aud-kpi"><small>Fragilidades</small><b>${lista.length}</b><span>${concluidas ? `${concluidas} concluída${concluidas > 1 ? "s" : ""}` : "nenhuma concluída"}</span></div>
      <div class="aud-kpi"><small>Nível médio</small><b>${media == null ? "–" : media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</b><span>de 3 a ${NIVEL_MAX}</span></div>
      ${FAIXAS.map((f) => `<button type="button" class="aud-kpi aud-kpi-faixa fx-${f.id}" data-faixa="${f.id}"${filtroFaixa === f.id ? ' aria-pressed="true"' : ""}><small>${esc(f.titulo)}</small><b>${conta[f.id]}</b><span>${esc(f.texto)}</span></button>`).join("")}
      <div class="aud-kpi"><small>Checklist</small><b>${respondidos}/${totalItens}</b><span>itens avaliados</span></div>
    </div>`;
}

// ------------------------------------------------------------------ Fragilidades

function renderFragilidades() {
  const a = auditoriaAtual();
  const todas = fragsDa(a.id);
  const termo = busca.trim().toLowerCase();
  const lista = porPrioridade(todas).filter((f) => (!filtroFaixa || faixa(nivel(f))?.id === filtroFaixa)
    && (!termo || `${f.titulo} ${f.estado || ""} ${f.fragilidade || ""} ${f.sugestao || ""} ${f.operacoes || ""} ${f.tema_id || ""}`.toLowerCase().includes(termo)));
  const filtros = `<div class="aud-barra">
      <div class="proj-filtros">
        <button type="button" class="pilula" data-faixa=""${!filtroFaixa ? ' aria-current="page"' : ""}>Todas (${todas.length})</button>
        ${FAIXAS.map((f) => `<button type="button" class="pilula" data-faixa="${f.id}"${filtroFaixa === f.id ? ' aria-current="page"' : ""}>${esc(f.titulo)}</button>`).join("")}
      </div>
      <input type="search" id="aud-busca" placeholder="Buscar nas fragilidades" aria-label="Buscar" value="${esc(busca)}">
    </div>`;
  const vazio = !todas.length
    ? `<div class="aud-vazio-frag"><p>Nenhuma fragilidade ainda. Use <b>Adicionar fragilidade</b> para escolher um dos ${TEMAS.length} temas sugeridos (com descrição e sugestão de melhoria prontas) ou começar em branco. Pelo checklist da visita, cada item tem o botão <b>+ Fragilidade</b> com os temas daquele item.</p>
      <button class="btn btn-primary" type="button" data-acao="nova-frag">Adicionar fragilidade</button></div>`
    : !lista.length ? '<p class="vazio">Nada encontrado com esse filtro ou busca.</p>' : "";
  $("#painel-fragilidades").innerHTML = (todas.length ? filtros : "") + vazio + lista.map(cartaoFragilidade).join("");
}

function cartaoFragilidade(f) {
  const n = nivel(f);
  const itens = (f.itens || []).map(itemChecklist).filter(Boolean);
  return `<article class="aud-frag" data-frag="${esc(f.id)}">
    <div class="aud-frag-lado">${selo(n, true)}<span class="aud-frag-num">Nº ${num2(f.numero)}</span></div>
    <div class="aud-frag-corpo">
      <header>
        <h3>${esc(f.titulo)}</h3>
        <span class="etiqueta aud-sit-${esc(f.situacao || "aberta")}">${esc(rotuloSituacao(f.situacao))}</span>
      </header>
      <p class="aud-frag-meta">${f.tema_id ? `<span>${esc(f.tema_id.startsWith("PT03") ? f.tema_id : "Tema do modelo")}</span>` : ""}${f.grupo ? `<span>${esc(f.grupo)}</span>` : ""}${f.operacoes ? `<span>Operação: ${esc(f.operacoes)}</span>` : ""}${f.responsavel ? `<span>Responsável: ${esc(f.responsavel)}</span>` : ""}${f.prazo_data ? `<span>Até ${dataBR(f.prazo_data)}</span>` : ""}</p>
      <div class="aud-criterios">${CRITERIOS.map((c) => `<span><small>${esc(c.titulo)}</small>${esc(f[c.id] || "–")}${f[c.id] ? ` <b>${pontos(c.id, f[c.id])}</b>` : ""}</span>`).join("")}</div>
      <dl class="aud-textos">
        ${f.estado ? `<dt>Descrição do estado atual</dt><dd>${esc(f.estado)}</dd>` : ""}
        ${f.fragilidade ? `<dt>Descrição da fragilidade</dt><dd>${esc(f.fragilidade)}</dd>` : ""}
        ${f.sugestao ? `<dt>Sugestão de melhoria</dt><dd class="aud-sugestao">${esc(f.sugestao)}</dd>` : ""}
        ${(f.referencias || []).length || f.base_extra ? `<dt>Base técnica</dt><dd>${listaRefs(f.referencias, f.base_extra)}</dd>` : ""}
        ${itens.length ? `<dt>Itens do checklist</dt><dd>${itens.map((i) => `<span class="aud-item">${esc(i.codigo)} ${esc(i.titulo)}</span>`).join(" ")}</dd>` : ""}
        ${f.observacao ? `<dt>Observação</dt><dd>${esc(f.observacao)}</dd>` : ""}
      </dl>
    </div>
    <div class="aud-frag-acoes"><button class="btn btn-claro" type="button" data-editar-frag="${esc(f.id)}">Editar</button></div>
  </article>`;
}

// ------------------------------------------------------------------ Checklist da visita (PT01 e PT02)

function renderChecklist() {
  const a = auditoriaAtual();
  const resp = a.checklist || {};
  const contagemItem = {};
  fragsDa(a.id).forEach((f) => (f.itens || []).forEach((c) => (contagemItem[c] = (contagemItem[c] || 0) + 1)));
  $("#painel-checklist").innerHTML = `<p class="dica">Checklist da visita inicial (PT01-00 e PT02-00). Marque se o processo foi avaliado, a avaliação geral e os comentários. As respostas são salvas sozinhas. Em cada item, <b>+ Fragilidade</b> abre os temas sugeridos para ele.</p>`
    + CHECKLISTS.map((ck) => `<div class="aud-checklist">
      <h2 class="subtitulo-area">${esc(ck.titulo)}</h2>
      <div class="tabela-wrap"><table class="tabela aud-tabela-ck">
        <thead><tr><th>Item</th><th>Processo</th><th>Avaliado?</th><th>Avaliação geral</th><th>Comentários e observações</th><th></th></tr></thead>
        ${ck.secoes.map((s) => `<tbody><tr class="aud-secao"><th colspan="6">${esc(s.n)} · ${esc(s.titulo)}</th></tr>
          ${s.itens.map(([n, titulo]) => {
            const codigo = `${ck.id}-${n}`;
            const r = resp[codigo] || {};
            const qtd = contagemItem[codigo] || 0;
            return `<tr data-item="${esc(codigo)}">
              <td class="aud-ck-n">${esc(n)}</td>
              <td>${esc(titulo)}</td>
              <td><select data-campo="avaliado" aria-label="Avaliado?"><option value="">–</option>${opcoes(["Sim", "Não"], r.avaliado)}</select></td>
              <td><select data-campo="avaliacao" aria-label="Avaliação geral" class="aud-av-${esc((r.avaliacao || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase())}"><option value="">–</option>${opcoes(AVALIACOES, r.avaliacao)}</select></td>
              <td><textarea data-campo="comentario" rows="1" maxlength="1000" aria-label="Comentários">${esc(r.comentario)}</textarea></td>
              <td class="aud-ck-acoes"><button class="btn btn-claro" type="button" data-frag-item="${esc(codigo)}">+ Fragilidade</button>${qtd ? `<small>${plural(qtd, "fragilidade", "fragilidades")}</small>` : ""}</td>
            </tr>`;
          }).join("")}</tbody>`).join("")}
      </table></div></div>`).join("");
}

let tempoChecklist;
function respostaChecklist(codigo, campo, valor) {
  const a = auditoriaAtual();
  a.checklist = { ...(a.checklist || {}) };
  a.checklist[codigo] = { ...(a.checklist[codigo] || {}), [campo]: valor };
  if (!Object.values(a.checklist[codigo]).some(Boolean)) delete a.checklist[codigo];
  clearTimeout(tempoChecklist);
  tempoChecklist = setTimeout(() => salvarAuditoria(a, true), 700);
}

// ------------------------------------------------------------------ Matriz de melhorias

function renderMatriz() {
  const a = auditoriaAtual();
  const lista = porPrioridade(fragsDa(a.id));
  if (!lista.length) {
    $("#painel-matriz").innerHTML = '<p class="vazio">A matriz aparece quando a auditoria tiver fragilidades.</p>';
    return;
  }
  // 1) Matriz de prioridade: Criticidade × Prazo (a atuação soma 1 ou 2)
  const [cCrit, cPrazo] = CRITERIOS;
  const grade = `<div class="aud-bloco">
    <h2 class="subtitulo-area">Matriz de prioridade</h2>
    <p class="dica">Criticidade × Prazo. Cada célula mostra o nível (Operação / Corporativo) e o número das fragilidades que caem nela.</p>
    <div class="tabela-wrap"><table class="aud-grade">
      <thead><tr><th>Criticidade \\ Prazo</th>${cPrazo.opcoes.map(([p]) => `<th>${esc(p)}</th>`).join("")}</tr></thead>
      <tbody>${cCrit.opcoes.map(([c, pc]) => `<tr><th>${esc(c)}</th>${cPrazo.opcoes.map(([p, pp]) => {
        const aqui = lista.filter((f) => f.criticidade === c && f.prazo === p);
        const n1 = pc + pp + 1;
        return `<td class="fx-${faixa(n1).id}${aqui.length ? " tem" : ""}"><span class="aud-grade-nivel">${n1}–${n1 + 1}</span>
          <span class="aud-grade-itens">${aqui.map((f) => `<button type="button" data-editar-frag="${esc(f.id)}" title="${esc(f.titulo)}">Nº ${num2(f.numero)}</button>`).join("")}</span></td>`;
      }).join("")}</tr>`).join("")}</tbody>
    </table></div></div>`;

  // 2) Apontamento × sugestão de melhoria × base técnica
  const tabela = `<div class="aud-bloco">
    <h2 class="subtitulo-area">Apontamentos e sugestões de melhoria</h2>
    <p class="dica">Cada apontamento com a sugestão de melhoria e a base técnica (normas, manuais e recomendações). Passe o mouse sobre uma referência para ver o que ela embasa.</p>
    <div class="tabela-wrap"><table class="tabela aud-tabela-matriz">
      <thead><tr><th>Nº</th><th>Apontamento</th><th>Nível</th><th>Sugestão de melhoria</th><th>Base técnica</th><th>Atuação · prazo</th></tr></thead>
      <tbody>${lista.map((f) => `<tr>
        <td>${num2(f.numero)}</td>
        <td><b>${esc(f.titulo)}</b>${f.estado ? `<br><small class="dica">${esc(f.estado)}</small>` : ""}</td>
        <td>${selo(nivel(f))}</td>
        <td class="aud-sugestao">${esc(f.sugestao || "–")}</td>
        <td>${listaRefs(f.referencias, f.base_extra) || "–"}</td>
        <td>${esc([f.atuacao, f.prazo].filter(Boolean).join(" · ") || "–")}<br><small class="dica">${esc(rotuloSituacao(f.situacao))}${f.responsavel ? ` · ${esc(f.responsavel)}` : ""}</small></td>
      </tr>`).join("")}</tbody>
    </table></div></div>`;

  // 3) Matriz de relação: fragilidades × referências (● onde a referência embasa a sugestão)
  const usadas = Object.keys(REFERENCIAS).filter((id) => lista.some((f) => (f.referencias || []).includes(id)));
  const relacao = usadas.length ? `<div class="aud-bloco">
    <h2 class="subtitulo-area">Matriz de relação: apontamento × referência técnica</h2>
    <div class="tabela-wrap"><table class="aud-relacao">
      <thead><tr><th>Nº · Apontamento</th>${usadas.map((id) => `<th><span title="${esc(REFERENCIAS[id].titulo)}">${esc(REFERENCIAS[id].sigla)}</span></th>`).join("")}</tr></thead>
      <tbody>${lista.map((f) => `<tr><th>${num2(f.numero)} · ${esc(f.titulo)}</th>${usadas.map((id) => `<td>${(f.referencias || []).includes(id) ? "●" : ""}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>
    <h3 class="aud-sub">O que cada referência embasa</h3>
    <ul class="aud-refs-lista">${usadas.map((id) => {
      const r = REFERENCIAS[id];
      const nums = lista.filter((f) => (f.referencias || []).includes(id)).map((f) => num2(f.numero));
      return `<li><b>${esc(r.sigla)}</b> – ${esc(r.titulo)}. <span class="dica">${esc(r.apoio)}</span> <small>Apontamentos: ${nums.join(", ")}</small></li>`;
    }).join("")}</ul>
    <p class="dica">As referências são sugeridas pelo modelo de acordo com o assunto; confirme a edição vigente antes de citar em relatório.</p>
  </div>` : "";
  $("#painel-matriz").innerHTML = grade + tabela + relacao;
}

// ------------------------------------------------------------------ Temas do modelo

function renderTemas() {
  const a = auditoriaAtual();
  const usados = new Set(fragsDa(a.id).map((f) => f.tema_id).filter(Boolean));
  $("#painel-temas").innerHTML = `${blocoMetodo()}
    <p class="dica">${TEMAS.length} temas: as 23 fragilidades do relatório (PT03-01 a 23, com o texto e a classificação originais) e um tema para cada item dos checklists PT01 e PT02. Ao adicionar, tudo pode ser ajustado.</p>`
    + GRUPOS_TEMA.map((g) => {
      const doGrupo = TEMAS.filter((t) => t.grupo === g);
      if (!doGrupo.length) return "";
      return `<div class="aud-bloco"><h2 class="subtitulo-area">${esc(g)} <small>${doGrupo.length}</small></h2>
        ${doGrupo.map((t) => `<details class="aud-tema">
          <summary>${selo(nivel(t))}<span><b>${esc(t.titulo)}</b><small>${esc(origemTema(t))} · ${esc([t.criticidade, t.prazo, t.atuacao].join(" · "))}</small></span>
            ${usados.has(t.id) ? '<span class="etiqueta">Na auditoria</span>' : `<button class="btn btn-claro" type="button" data-usar-tema="${esc(t.id)}">Adicionar</button>`}</summary>
          <dl class="aud-textos">
            <dt>Descrição do estado atual</dt><dd>${esc(t.estado)}</dd>
            <dt>Descrição da fragilidade</dt><dd>${esc(t.fragilidade)}</dd>
            <dt>Sugestão de melhoria</dt><dd class="aud-sugestao">${esc(t.sugestao)}</dd>
            <dt>Base técnica</dt><dd>${listaRefs(t.refs)}</dd>
            <dt>Itens do checklist</dt><dd>${t.itens.map(itemChecklist).filter(Boolean).map((i) => `<span class="aud-item">${esc(i.codigo)} ${esc(i.titulo)}</span>`).join(" ")}</dd>
          </dl></details>`).join("")}</div>`;
    }).join("");
}

// ---------------------------------------------------------------------------------------------------------------------
// Auditoria: criar, editar e excluir

async function salvarAuditoria(a, silencioso = false) {
  try {
    const salvo = await armazem.colecao("auditorias").salvar(a);
    auditorias = auditorias.filter((x) => x.id !== salvo.id).concat({ ...salvo, checklist: salvo.checklist || {} });
    if (!silencioso) render();
    else renderCabecalho();
    return salvo;
  } catch (err) {
    avisar("Não foi possível salvar: " + err.message);
    return null;
  }
}

function abrirAuditoria(id) {
  const a = auditorias.find((x) => x.id === id) || { situacao: "andamento", data: new Date().toISOString().slice(0, 10), checklist: {} };
  const existente = !!a.id;
  const dlg = $("#dlg-auditoria");
  dlg.innerHTML = `<form id="form-auditoria">
    <div class="dlg-cab"><h2 id="titulo-auditoria">${existente ? "Dados da auditoria" : "Nova auditoria de fragilidade"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
    <div class="dlg-corpo">
      <div class="campos">
        <label class="c4">Título<input name="titulo" value="${esc(a.titulo)}" required maxlength="160" placeholder="Ex.: Auditoria da manutenção – Frota de caminhões"></label>
        <label class="c2">Situação<select name="situacao">${opcoes([["andamento", "Em andamento"], ["concluida", "Concluída"]], a.situacao)}</select></label>
        <label class="c3">Cliente / empresa<input name="cliente" value="${esc(a.cliente)}" maxlength="160"></label>
        <label class="c3">Local de avaliação<input name="local" value="${esc(a.local)}" maxlength="160"></label>
        <label class="c2">Data da avaliação<input name="data" type="date" value="${esc(a.data)}"></label>
        <label class="c2">Avaliador 01<input name="avaliador1" value="${esc(a.avaliador1)}" maxlength="120"></label>
        <label class="c2">Avaliador 02<input name="avaliador2" value="${esc(a.avaliador2)}" maxlength="120"></label>
        <label class="c6">Operações avaliadas<input name="operacoes" value="${esc(a.operacoes)}" maxlength="300" placeholder="Ex.: Congonhas, Arcos, Volta Redonda e Itaguaí"></label>
        <label class="c6">Observações<textarea name="observacao" rows="3" maxlength="3000" placeholder="Escopo, frotas, contexto da visita">${esc(a.observacao)}</textarea></label>
      </div>
    </div>
    <div class="dlg-rodape">
      ${existente ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-auditoria">Excluir auditoria</button>' : ""}
      <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
      <button class="btn btn-primary" type="submit">${existente ? "Salvar" : "Criar auditoria"}</button>
    </div>
  </form>`;
  const form = $("#form-auditoria", dlg);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    const salvo = await salvarAuditoria({ ...a, ...dados, checklist: a.checklist || {} });
    if (!salvo) return;
    atual = salvo.id;
    dlg.close();
    render();
    avisar(existente ? "Auditoria salva." : "Auditoria criada. Agora adicione as fragilidades.");
  });
  const excluir = $("#btn-excluir-auditoria", dlg);
  if (excluir) excluir.addEventListener("click", async () => {
    const n = fragsDa(a.id).length;
    if (!confirm(`Excluir a auditoria “${a.titulo}”?${n ? `\n\nAs ${plural(n, "fragilidade", "fragilidades")} dela também serão apagadas, sem volta.` : ""}`)) return;
    try {
      for (const f of fragsDa(a.id)) await armazem.colecao("auditorias_fragilidades").remover(f.id);
      await armazem.colecao("auditorias").remover(a.id);
      auditorias = auditorias.filter((x) => x.id !== a.id);
      fragilidades = fragilidades.filter((f) => f.auditoria_id !== a.id);
      atual = null;
      dlg.close();
      render();
      avisar("Auditoria excluída.");
    } catch (err) {
      avisar("Não foi possível excluir: " + err.message);
    }
  });
  dlg.showModal();
}

// ---------------------------------------------------------------------------------------------------------------------
// Fragilidade: escolher o tema sugerido, classificar (nível ao vivo), sugestão e base técnica

function opcoesTemas(selecionado, doItem) {
  const usados = new Set(fragsDa(atual).map((f) => f.tema_id).filter(Boolean));
  const op = (t) => `<option value="${esc(t.id)}"${t.id === selecionado ? " selected" : ""}>${esc(t.id.startsWith("PT03") ? t.id : "Modelo")} · ${esc(t.titulo)}${usados.has(t.id) ? " (já na auditoria)" : ""}</option>`;
  const doItemHtml = doItem ? `<optgroup label="Temas do item ${esc(doItem)}">${temasDoItem(doItem).map(op).join("")}</optgroup>` : "";
  return `<option value="">Em branco (escrever do zero)</option>${doItemHtml}`
    + GRUPOS_TEMA.map((g) => `<optgroup label="${esc(g)}">${TEMAS.filter((t) => t.grupo === g).map(op).join("")}</optgroup>`).join("");
}

function abrirFragilidade(id, { temaId = "", item = "" } = {}) {
  const existente = fragilidades.find((x) => x.id === id);
  const base = existente || { auditoria_id: atual, situacao: "aberta", referencias: [], itens: item ? [item] : [] };
  let f = { ...base };
  if (!existente && !temaId && item) temaId = temasDoItem(item)[0]?.id || "";
  const aplicarTema = (t) => {
    if (!t) return;
    f = { ...f, tema_id: t.id, titulo: t.titulo, grupo: t.grupo, estado: t.estado, fragilidade: t.fragilidade, sugestao: t.sugestao,
      criticidade: t.criticidade, prazo: t.prazo, atuacao: t.atuacao, referencias: [...t.refs],
      itens: [...new Set([...(item ? [item] : []), ...t.itens])], operacoes: f.operacoes || t.operacoes || auditoriaAtual()?.operacoes || "" };
  };
  if (!existente && temaId) aplicarTema(tema(temaId));
  const dlg = $("#dlg-fragilidade");

  const desenhar = () => {
    const sugeridas = tema(f.tema_id)?.refs || [];
    const refsOrdem = [...new Set([...(f.referencias || []), ...sugeridas, ...Object.keys(REFERENCIAS)])];
    dlg.innerHTML = `<form id="form-frag">
      <div class="dlg-cab"><h2 id="titulo-fragilidade">${existente ? `Fragilidade Nº ${num2(f.numero)}` : "Adicionar fragilidade"}</h2><button class="btn-link" data-fechar type="button">Fechar</button></div>
      <div class="dlg-corpo">
        <div class="campos">
          <label class="c6">Tema sugerido<select name="tema_id" id="frag-tema">${opcoesTemas(f.tema_id, item)}</select>
            <small class="dica">Escolher um tema preenche estado atual, fragilidade, classificação, sugestão de melhoria e base técnica. Tudo pode ser ajustado.</small></label>
          <label class="c4">Título da fragilidade<input name="titulo" value="${esc(f.titulo)}" required maxlength="200"></label>
          <label class="c2">Grupo<select name="grupo"><option value="">–</option>${opcoes(GRUPOS_TEMA, f.grupo)}</select></label>
          <label class="c6">Operações afetadas<input name="operacoes" value="${esc(f.operacoes)}" maxlength="300" placeholder="Ex.: Congonhas, Arcos e Volta Redonda"></label>
          <label class="c6">Descrição do estado atual<textarea name="estado" rows="3" maxlength="3000">${esc(f.estado)}</textarea></label>
          <label class="c6">Descrição da fragilidade<textarea name="fragilidade" rows="4" maxlength="3000">${esc(f.fragilidade)}</textarea></label>
        </div>

        <div class="bloco destaque aud-classificacao">
          <h3>Classificação e nível da fragilidade</h3>
          <div class="aud-class-grade">
            <table class="aud-tab-class"><thead><tr><th>Critério</th><th>Classificação</th><th class="num">Nº</th></tr></thead>
            <tbody>${CRITERIOS.map((c) => `<tr><th title="${esc(c.descricao)}">${esc(c.titulo)}</th>
              <td><select name="${c.id}" required><option value="">–</option>${opcoes(c.opcoes.map(([v, p]) => [v, `${v} (${p})`]), f[c.id])}</select></td>
              <td class="num" data-pontos="${c.id}">${pontos(c.id, f[c.id]) ?? "–"}</td></tr>`).join("")}</tbody>
            <tfoot><tr><th colspan="2">Nível da fragilidade</th><td class="num" id="frag-soma">${nivel(f) ?? "–"}</td></tr></tfoot></table>
            <div id="frag-selo">${selo(nivel(f), true)}<p class="dica" id="frag-faixa-texto">${esc(faixa(nivel(f))?.texto || "Classifique os três critérios.")}</p></div>
          </div>
        </div>

        <div class="campos aud-mt">
          <label class="c6">Sugestão de melhoria<textarea name="sugestao" rows="5" maxlength="4000">${esc(f.sugestao)}</textarea></label>
        </div>

        <fieldset class="bloco aud-refs-escolha">
          <legend>Base técnica da sugestão (normas, manuais e recomendações)</legend>
          <div class="aud-refs-opcoes">${refsOrdem.map((rid) => {
            const r = REFERENCIAS[rid];
            return `<label title="${esc(r.apoio)}"><input type="checkbox" name="referencias" value="${esc(rid)}"${(f.referencias || []).includes(rid) ? " checked" : ""}>
              <span><b>${esc(r.sigla)}</b>${sugeridas.includes(rid) ? ' <em>sugerida</em>' : ""}<small>${esc(r.titulo)}</small></span></label>`;
          }).join("")}</div>
          <label class="aud-mt">Outras referências ou conhecimento técnico<input name="base_extra" value="${esc(f.base_extra)}" maxlength="1000" placeholder="Ex.: procedimento interno, boletim do fabricante, experiência de campo"></label>
        </fieldset>

        <fieldset class="bloco">
          <legend>Itens do checklist relacionados</legend>
          <div class="aud-itens-opcoes">${CHECKLISTS.map((ck) => ck.secoes.map((s) => s.itens.map(([n, titulo]) => {
            const codigo = `${ck.id}-${n}`;
            return `<label><input type="checkbox" name="itens" value="${esc(codigo)}"${(f.itens || []).includes(codigo) ? " checked" : ""}> ${esc(codigo)} ${esc(titulo)}</label>`;
          }).join("")).join("")).join("")}</div>
        </fieldset>

        <div class="campos aud-mt">
          <label class="c2">Situação<select name="situacao">${opcoes(SITUACOES, f.situacao || "aberta")}</select></label>
          <label class="c2">Responsável<input name="responsavel" value="${esc(f.responsavel)}" maxlength="120"></label>
          <label class="c2">Prazo para correção<input name="prazo_data" type="date" value="${esc(f.prazo_data)}"></label>
          <label class="c6">Observação<textarea name="observacao" rows="2" maxlength="2000">${esc(f.observacao)}</textarea></label>
        </div>
      </div>
      <div class="dlg-rodape">
        ${existente ? '<button class="btn btn-perigo esquerda" type="button" id="btn-excluir-frag">Excluir</button>' : ""}
        <button class="btn btn-claro" type="button" data-fechar>Cancelar</button>
        ${existente ? "" : '<button class="btn btn-claro" type="submit" value="outra">Salvar e adicionar outra</button>'}
        <button class="btn btn-primary" type="submit" value="salvar">${existente ? "Salvar" : "Adicionar"}</button>
      </div>
    </form>`;
    ligarFormulario();
  };

  // Lê o formulário para f (sem perder o que foi digitado ao trocar de tema)
  const lerForm = (form) => {
    const fd = new FormData(form);
    const dados = Object.fromEntries([...fd.entries()].filter(([k]) => k !== "referencias" && k !== "itens"));
    return { ...f, ...dados, referencias: fd.getAll("referencias"), itens: fd.getAll("itens") };
  };

  const ligarFormulario = () => {
    const form = $("#form-frag", dlg);
    const atualizarNivel = () => {
      const g = lerForm(form);
      CRITERIOS.forEach((c) => ($(`[data-pontos="${c.id}"]`, form).textContent = pontos(c.id, g[c.id]) ?? "–"));
      const n = nivel(g);
      $("#frag-soma", form).textContent = n ?? "–";
      $("#frag-selo", form).innerHTML = `${selo(n, true)}<p class="dica">${esc(faixa(n)?.texto || "Classifique os três critérios.")}</p>`;
    };
    CRITERIOS.forEach((c) => form[c.id].addEventListener("change", atualizarNivel));
    $("#frag-tema", form).addEventListener("change", (e) => {
      const t = tema(e.target.value);
      f = lerForm(form);
      if (!t) {
        f.tema_id = "";
        return;
      }
      const escrito = f.estado || f.fragilidade || f.sugestao;
      if (escrito && f.tema_id !== t.id && !confirm("Trocar pelo texto do tema escolhido? O que já foi escrito nos campos de descrição e sugestão será substituído.")) {
        e.target.value = f.tema_id || "";
        return;
      }
      aplicarTema(t);
      desenhar();
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const outra = e.submitter?.value === "outra";
      const dados = lerForm(form);
      if (!existente) dados.numero = Math.max(0, ...fragsDa(atual).map((x) => x.numero || 0)) + 1;
      try {
        const salvo = await armazem.colecao("auditorias_fragilidades").salvar(dados);
        fragilidades = fragilidades.filter((x) => x.id !== salvo.id).concat(salvo);
        render();
        avisar(existente ? "Fragilidade salva." : `Fragilidade Nº ${num2(salvo.numero)} adicionada · nível ${nivel(salvo) ?? "–"}.`);
        if (outra) abrirFragilidade(null, { item });
        else dlg.close();
      } catch (err) {
        avisar("Não foi possível salvar: " + err.message);
      }
    });
    const excluir = $("#btn-excluir-frag", form);
    if (excluir) excluir.addEventListener("click", async () => {
      if (!confirm(`Excluir a fragilidade Nº ${num2(f.numero)} “${f.titulo}”?`)) return;
      try {
        await armazem.colecao("auditorias_fragilidades").remover(f.id);
        fragilidades = fragilidades.filter((x) => x.id !== f.id);
        dlg.close();
        render();
        avisar("Fragilidade excluída.");
      } catch (err) {
        avisar("Não foi possível excluir: " + err.message);
      }
    });
  };

  desenhar();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

// ---------------------------------------------------------------------------------------------------------------------
// Planilha (CSV para o Excel) e impressão

function baixarPlanilha() {
  const a = auditoriaAtual();
  const nomeRef = (ids) => (ids || []).map((id) => REFERENCIAS[id]?.sigla).filter(Boolean).join("; ");
  const linhas = porPrioridade(fragsDa(a.id)).map((f) => [
    num2(f.numero), f.tema_id || "", f.titulo, f.grupo || "", f.operacoes || "", f.estado || "", f.fragilidade || "",
    f.criticidade || "", pontos("criticidade", f.criticidade) ?? "", f.prazo || "", pontos("prazo", f.prazo) ?? "",
    f.atuacao || "", pontos("atuacao", f.atuacao) ?? "", nivel(f) ?? "", faixa(nivel(f))?.titulo || "",
    f.sugestao || "", [nomeRef(f.referencias), f.base_extra].filter(Boolean).join("; "), (f.itens || []).join("; "),
    rotuloSituacao(f.situacao), f.responsavel || "", dataBR(f.prazo_data), f.observacao || "",
  ]);
  const nome = `auditoria-fragilidade-${String(a.titulo).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").toLowerCase().slice(0, 50)}.csv`;
  baixarCsv(nome, ["Nº", "Tema", "Fragilidade", "Grupo", "Operações", "Estado atual", "Descrição da fragilidade", "Criticidade", "Pts",
    "Prazo", "Pts", "Atuação", "Pts", "Nível", "Faixa", "Sugestão de melhoria", "Base técnica", "Itens do checklist", "Situação",
    "Responsável", "Prazo para correção", "Observação"], linhas);
}

function imprimir() {
  // Imprime as fragilidades e a matriz juntas (a impressão mostra os dois painéis)
  const antes = aba;
  document.body.classList.add("aud-imprimindo");
  renderFragilidades();
  renderMatriz();
  $("#painel-fragilidades").hidden = false;
  $("#painel-matriz").hidden = false;
  const voltar = () => {
    document.body.classList.remove("aud-imprimindo");
    aba = antes;
    render();
    window.removeEventListener("afterprint", voltar);
  };
  window.addEventListener("afterprint", voltar);
  window.print();
}

// ---------------------------------------------------------------------------------------------------------------------

function ligarEventos() {
  $("#btn-nova-auditoria").addEventListener("click", () => abrirAuditoria(null));
  $("#btn-primeira-auditoria").addEventListener("click", () => abrirAuditoria(null));
  $("#aud-abas").addEventListener("click", (e) => {
    const l = e.target.closest("[data-auditoria]");
    if (!l) return;
    e.preventDefault();
    atual = l.dataset.auditoria;
    filtroFaixa = "";
    busca = "";
    render();
  });
  $(".aud-abas-secoes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-aba]");
    if (!b) return;
    aba = b.dataset.aba;
    render();
  });

  // Ações espalhadas pela tela (cabeçalho, painéis)
  $("#aud-tela").addEventListener("click", (e) => {
    const acao = e.target.closest("[data-acao]")?.dataset.acao;
    if (acao === "nova-frag") return abrirFragilidade(null);
    if (acao === "editar") return abrirAuditoria(atual);
    if (acao === "planilha") return baixarPlanilha();
    if (acao === "imprimir") return imprimir();
    const fx = e.target.closest("[data-faixa]");
    if (fx) {
      filtroFaixa = filtroFaixa === fx.dataset.faixa ? "" : fx.dataset.faixa;
      aba = "fragilidades";
      return render();
    }
    const ed = e.target.closest("[data-editar-frag]");
    if (ed) return abrirFragilidade(ed.dataset.editarFrag);
    const it = e.target.closest("[data-frag-item]");
    if (it) return abrirFragilidade(null, { item: it.dataset.fragItem });
    const tm = e.target.closest("[data-usar-tema]");
    if (tm) {
      e.preventDefault(); // não abre/fecha o <details>
      return abrirFragilidade(null, { temaId: tm.dataset.usarTema });
    }
  });
  $("#painel-fragilidades").addEventListener("input", (e) => {
    if (e.target.id !== "aud-busca") return;
    busca = e.target.value;
    const pos = e.target.selectionStart;
    renderFragilidades();
    const campo = $("#aud-busca");
    campo.focus();
    campo.setSelectionRange(pos, pos);
  });

  // Checklist: salva sozinho
  const ck = $("#painel-checklist");
  ck.addEventListener("change", (e) => {
    const campo = e.target.dataset.campo;
    const linha = e.target.closest("[data-item]");
    if (!campo || !linha) return;
    respostaChecklist(linha.dataset.item, campo, e.target.value);
    if (campo === "avaliacao") e.target.className = `aud-av-${e.target.value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}`;
  });
  ck.addEventListener("input", (e) => {
    if (e.target.dataset.campo !== "comentario") return;
    respostaChecklist(e.target.closest("[data-item]").dataset.item, "comentario", e.target.value);
  });
}

async function iniciar() {
  const sessao = await abrirPagina("auditoria.html");
  if (!sessao) return;
  armazem = sessao.armazem;
  atual = new URLSearchParams(location.search).get("a");
  try {
    [auditorias, fragilidades] = await Promise.all([armazem.colecao("auditorias").listar(), armazem.colecao("auditorias_fragilidades").listar()]);
    auditorias = auditorias.map((a) => ({ ...a, checklist: a.checklist || {} }));
  } catch (err) {
    avisar(err.message);
  }
  prepararDialogos();
  ligarEventos();
  render();
  $("#conteudo").hidden = false;
}

iniciar();
