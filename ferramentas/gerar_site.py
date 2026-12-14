"""Gera as páginas HTML do site a partir de um só lugar.

Cabeçalho, formulário de contato e rodapé são compartilhados por todas as páginas.
Para alterar um texto, edite este arquivo e rode, na pasta do site:

    python3 ferramentas/gerar_site.py
"""
import hashlib
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

EMAIL = "mvszanette@gmail.com"
WHATS = "5532998111414"
FONE = "(32) 99811-1414"
CREA = "CREA/RNP 1420122860"

# ---------------------------------------------------------------- ícones (traço)
ICON = {
    "menu": '<path d="M4 6h16M4 12h16M4 18h16"/>',
    "down": '<path d="m6 9 6 6 6-6"/>',
    "mail": '<rect x="2" y="4" width="20" height="16" rx="1"/><path d="m22 7-10 6L2 7"/>',
    "phone": '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    "badge": '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/>',
    "forklift": '<path d="M12 12H5a2 2 0 0 0-2 2v5"/><circle cx="13" cy="19" r="2"/><circle cx="5" cy="19" r="2"/><path d="M8 19h3m5-17v17h6M6 12V7c0-1.1.9-2 2-2h3l5 5"/>',
    "gauge": '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    "calendar": '<rect x="3" y="4" width="18" height="18" rx="1"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    "presentation": '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
    "droplet": '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    "fan": '<path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"/><path d="M12 12v.01"/>',
    "snow": '<path d="M2 12h20M12 2v20M4.93 4.93l14.14 14.14M4.93 19.07 19.07 4.93"/>',
    "file": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    "track": '<rect x="2" y="8" width="20" height="8" rx="4"/><circle cx="7" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="17" cy="12" r="1.5"/>',
    "tire": '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
    "filter": '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    "fuel": '<path d="M3 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M2 22h14"/><path d="M15 9h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V8l-3-3"/><path d="M7 7h4"/>',
    "bolt": '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    "factory": '<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1M12 18h1M7 18h1"/>',
    "list": '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    "chart": '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    "plug": '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    "leaf": '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    "truck": '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    "car": '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    "clipboard": '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    "graduation": '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    "compass": '<path d="m12.99 6.74 1.93 3.44"/><path d="M19.14 12a10 10 0 0 1-14.28 0"/><path d="m21 21-2.16-3.84"/><path d="m3 21 8.02-14.26"/><circle cx="12" cy="5" r="2"/>',
    "wallet": '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    "box": '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
}


def icon(nome, cls="i"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICON[nome]}</svg>'


CK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="m7 12.5 3.2 3.2L17 9"/></svg>'


def checks(itens, cls="checks"):
    """Lista com check. Cada item é texto simples ou (título, descrição)."""
    linhas = []
    for item in itens:
        if isinstance(item, tuple):
            corpo = f"<div><strong>{item[0]}</strong><span>{item[1]}</span></div>"
        else:
            corpo = f"<div>{item}</div>"
        linhas.append(f"          <li>{CK}{corpo}</li>")
    return f'<ul class="{cls}">\n' + "\n".join(linhas) + "\n        </ul>"


def faq(itens):
    return "\n".join(
        f"          <details>\n            <summary>{p}</summary>\n            <p>{r}</p>\n          </details>"
        for p, r in itens
    )


# ---------------------------------------------------------------- partes comuns
FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' fill='%23f5b800'/%3E%3Ctext x='16' y='21.5' text-anchor='middle' "
    "font-family='Arial, sans-serif' font-weight='800' font-size='14' fill='%23111214'%3EMZ%3C/text%3E%3C/svg%3E"
)


def versao(caminho):
    """Endereço do arquivo com a versão do conteúdo (?v=...). Quando a imagem, o CSS ou o JS mudam,
    o endereço muda junto e todo visitante baixa o arquivo novo, sem ficar com a cópia antiga do navegador."""
    arquivo = RAIZ / caminho
    if not arquivo.exists():
        return caminho
    return f"{caminho}?v={hashlib.sha1(arquivo.read_bytes()).hexdigest()[:8]}"


def head(titulo, descricao, com_formulario=False, extra="", indexar=True):
    tos = f'\n  <script src="{versao("tos-mecanica.js")}" defer></script>' if com_formulario else ""
    robots = "" if indexar else '\n  <meta name="robots" content="noindex">'
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{titulo}</title>
  <meta name="description" content="{descricao}">{robots}
  <meta property="og:title" content="{titulo}">
  <meta property="og:description" content="{descricao}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <link rel="icon" href="{FAVICON}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@500;600;700;800&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{versao("styles.css")}">
  <script src="{versao("config.js")}"></script>{tos}
  <script src="{versao("main.js")}" defer></script>{extra}
</head>
<body>
"""


# Linhas de projeto: submenu "Projetos" do cabeçalho, rodapé e seções de projetos.html
PROJETOS_MENU = [
    ("gestao-ativos", "Consultoria em gestão de ativos"),
    ("treinamento-linha-amarela", "Treinamento de aplicação e performance – linha amarela"),
    ("projeto-fabricacao", "Projeto e fabricação técnica"),
    ("laudos-projetos", "Laudos e projetos de Engenharia Mecânica"),
    ("eletrificacao", "Eletrificação de frotas"),
    ("indicacao", "Indicação e acompanhamento de serviços técnicos"),
]


def logo(home):
    return f"""<a class="logo" href="{home}" aria-label="Marcos Zanette – Engenharia Mecânica, página inicial">
      <span class="logo-name">Marcos Zanette</span>
      <span class="logo-sub">Engenharia Mecânica</span>
    </a>"""


def header(inicio, contato="#contato"):
    """inicio = "" na página inicial ou "index.html" nas demais."""
    home = inicio or "#top"  # "#top" leva ao início da página
    sub = "\n".join(f'            <a href="projetos.html#{a}">{t}</a>' for a, t in PROJETOS_MENU)
    return f"""
  <header class="site-header">
    <div class="header-top">
      <div class="container">
    {logo(home)}
        <button class="menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu">{icon("menu")}</button>
      </div>
    </div>
    <nav class="nav" id="menu" aria-label="Principal">
      <div class="container">
        <a href="{home}">Página inicial</a>
        <div class="nav-drop">
          <a class="nav-drop-link" href="projetos.html">Projetos</a>
          <div class="nav-sub">
{sub}
            <a class="nav-sub-todos" href="projetos.html">Todos os projetos</a>
          </div>
        </div>
        <a href="{inicio}#equipamentos">Equipamentos atendidos</a>
        <a href="{inicio}#perfil">Sobre o profissional</a>
        <a class="btn btn-primary" href="{contato}">Contato</a>
      </div>
    </nav>
    <div class="header-stripe" aria-hidden="true"></div>
  </header>
"""


UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split()

# Lista curta de serviços. Cada opção leva os códigos TOS (área 16 – Mecânica) que chegam no e-mail.
SERVICOS_FORM = [
    ("Laudo NR-12", [
        ("Laudo NR-12 – equipamento móvel / linha amarela", "16.7.29 16.5.6"),
        ("Laudo NR-12 – caminhão munck", "16.5.9"),
        ("Laudo NR-12 – empilhadeira", "16.5.8"),
        ("Laudo NR-12 – máquinas industriais", "16.7.29 16.7.32"),
    ]),
    ("Laudos mecânicos e eletromecânicos", [
        ("Laudo de equipamento de movimentação de terra", "16.7.4.5"),
        ("Laudo mecânico", "16.7.4"),
        ("Laudo eletromecânico", "16.7.5"),
        ("Laudo de caminhões", "16.5.5.4"),
        ("Laudo de implementos e reboques", "16.5.7 16.5.10"),
        ("Laudo de máquinas e equipamentos industriais", "16.7.32"),
    ]),
    ("Laudo NR-13", [
        ("Laudo NR-13 – vaso de pressão / compressor", "16.3.2 16.3.3 16.3.15"),
        ("Laudo NR-13 – caldeira", "16.2.1.10"),
    ]),
    ("Consultoria em gestão de ativos", [
        ("Consultoria orçamentária de ativos e frotas", "16.5.6 16.5.5"),
        ("Consultoria em gestão de ativos e frotas", "16.5.6 16.5.5"),
        ("Plano de manutenção de frota / equipamentos", "16.5.6 16.7.4"),
        ("Consultoria em manutenção industrial", "16.7.13 16.7.32"),
    ]),
    ("Treinamentos", [
        ("Treinamento de aplicação e performance – linha amarela", "16.5.6 16.5.5"),
        ("Treinamento para gestores de frota", "16.5.6 16.5.5"),
        ("Outro treinamento técnico", "16.5.6 16.5.5"),
    ]),
    ("Projeto e fabricação técnica", [
        ("Projeto de adequação a normas (NR-12 e outras)", "16.7.33 16.7.29"),
        ("Projeto e fabricação de peças, dispositivos e estruturas", "16.1.1.7 16.1.1.15"),
        ("Estudo ou análise técnica", "16.7.4"),
    ]),
    ("Eletrificação de frotas", [
        ("Análise de viabilidade de eletrificação de frota", "16.5.5 16.5.6"),
    ]),
    ("Indicação e acompanhamento de serviços", [
        ("Especificação de insumos", "16.5.6 16.5.5"),
        ("Acompanhamento de serviços técnicos de terceiros", "16.7.13 16.7.32"),
    ]),
    ("Climatização", [
        ("PMOC", "16.2.2"),
        ("Projeto de instalação de ar-condicionado", "16.2.1.4"),
    ]),
    ("Içamento", [
        ("Plano de rigging / içamento", "16.6.3 16.6.7"),
    ]),
    ("ART e outros", [
        ("ART de serviço de engenharia mecânica", ""),
    ]),
]


def opcoes_servico(selecionado=None):
    linhas = [f'<option value="" disabled{"" if selecionado else " selected"}>Selecione o serviço…</option>']
    for grupo, itens in SERVICOS_FORM:
        linhas.append(f'<optgroup label="{grupo}">')
        for nome, tos in itens:
            sel = " selected" if nome == selecionado else ""
            linhas.append(f'  <option data-tos="{tos}"{sel}>{nome}</option>')
        linhas.append("</optgroup>")
    linhas.append('<option data-outro value="Outro serviço (lista do CREA)">Outro serviço – escolher na lista do CREA</option>')
    return "\n".join("                " + l for l in linhas)


def contato(selecionado=None):
    ufs = "\n".join(f"                  <option>{uf}</option>" for uf in UFS)
    return f"""
    <!-- ============ CONTATO ============ -->
    <section class="contact bg-gray" id="contato">
      <div class="container contact-grid">
        <div class="contact-info">
          <h2 class="section-title">Contato</h2>
          <p>Para solicitar uma proposta técnica, clique em “Faça aqui seu orçamento” e preencha o formulário com os dados do serviço e do equipamento.</p>
          <ul class="contact-list">
            <li>{icon("mail")}<div><small>E-mail</small><a href="mailto:{EMAIL}" data-email>{EMAIL}</a></div></li>
            <li>{icon("phone")}<div><small>WhatsApp</small><a href="https://wa.me/{WHATS}" data-whatsapp target="_blank" rel="noopener">{FONE}</a></div></li>
            <li>{icon("badge")}<div><small>Responsável técnico</small>Marcos Zanette – Engenheiro Mecânico<br><span data-config="crea">{CREA}</span></div></li>
          </ul>
        </div>

        <!-- O formulário fica fechado até clicar no título; os links para #contato (botão Contato, Solicitar proposta)
             abrem ele (main.js). O envio grava o pedido na plataforma (Supabase), que manda o e-mail de alerta. -->
        <details class="quote" id="orcamento">
        <summary><h2 class="section-title">Faça aqui seu orçamento {icon("down", "i quote-seta")}</h2></summary>
        <form class="quote-form" id="form-proposta" method="post">
          <noscript><p class="form-aviso">Para enviar pelo site, ative o JavaScript do navegador. Ou fale pelo WhatsApp <a href="https://wa.me/{WHATS}">{FONE}</a> ou pelo e-mail <a href="mailto:{EMAIL}">{EMAIL}</a>.</p></noscript>
          <input type="hidden" name="Código TOS" value="">
          <input type="text" name="_honey" class="honeypot" tabindex="-1" autocomplete="off" aria-hidden="true">

          <div class="form-grid">
            <div class="field">
              <label for="f-nome">Nome</label>
              <input id="f-nome" name="Nome" type="text" autocomplete="name" required>
            </div>
            <div class="field">
              <label for="f-email">E-mail</label>
              <input id="f-email" name="email" type="email" autocomplete="email" required>
            </div>
            <div class="field">
              <label for="f-whats">WhatsApp</label>
              <input id="f-whats" name="WhatsApp" type="tel" autocomplete="tel" inputmode="tel" required>
            </div>
            <div class="field">
              <label for="f-empresa">Empresa <span class="opt">(opcional)</span></label>
              <input id="f-empresa" name="Empresa" type="text" autocomplete="organization">
            </div>
            <div class="field w4">
              <label for="f-cidade">Cidade</label>
              <input id="f-cidade" name="Cidade" type="text" autocomplete="address-level2" required>
            </div>
            <div class="field w2">
              <label for="f-uf">Estado</label>
              <select id="f-uf" name="Estado" required>
                <option value="" disabled selected>UF</option>
{ufs}
              </select>
            </div>
            <div class="field">
              <label for="f-doc">CPF/CNPJ <span class="opt">(opcional)</span></label>
              <input id="f-doc" name="CPF/CNPJ" type="text" inputmode="numeric">
            </div>
            <div class="field">
              <label for="f-qtd">Nº de equipamentos <span class="opt">(opcional)</span></label>
              <input id="f-qtd" name="Quantidade" type="text" inputmode="numeric">
            </div>
            <div class="field full">
              <label for="f-servico">Serviço</label>
              <select id="f-servico" name="Serviço" required>
{opcoes_servico(selecionado)}
              </select>
            </div>
            <div class="tos-box" id="tos-box" hidden>
              <p>Selecione o item na Tabela de Obras e Serviços do CREA (área de Mecânica).</p>
              <div class="field full">
                <label for="tos-subarea">Subárea</label>
                <select id="tos-subarea"></select>
              </div>
              <div class="field full">
                <label for="tos-obra">Obra ou serviço</label>
                <select id="tos-obra"></select>
              </div>
              <div class="field full">
                <label for="tos-complemento">Complemento <span class="opt">(quando houver)</span></label>
                <select id="tos-complemento"></select>
              </div>
            </div>
            <div class="field full">
              <label for="f-equip">Equipamento <span class="opt">(fabricante, modelo e ano – opcional)</span></label>
              <input id="f-equip" name="Equipamento" type="text">
            </div>
            <div class="field full">
              <label for="f-msg">Mensagem <span class="opt">(opcional)</span></label>
              <textarea id="f-msg" name="Mensagem"></textarea>
            </div>
          </div>

          <p class="lgpd">Os dados informados são utilizados exclusivamente para a elaboração e o envio da proposta. Consulte a <a href="politica-de-privacidade.html">Política de Privacidade</a>.</p>
          <p class="form-aviso" id="form-aviso" role="alert" hidden></p>
          <button class="btn btn-primary" type="submit">Enviar solicitação</button>
        </form>
        </details>
      </div>
    </section>
"""


def footer(inicio):
    home = inicio or "#top"  # "#top" leva ao início da página
    return f"""
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          {logo(home)}
          <p>Engenharia mecânica aplicada à manutenção, à segurança e à conformidade legal.</p>
        </div>
        <div>
          <h3>Projetos</h3>
          <ul>
{chr(10).join(f'            <li><a href="projetos.html#{a}">{t}</a></li>' for a, t in PROJETOS_MENU)}
          </ul>
        </div>
        <div>
          <h3>Equipamentos atendidos</h3>
          <ul>
{chr(10).join(f'            <li><a href="{inicio}#equipamentos">{titulo}</a></li>' for _, titulo, _ in EQUIPAMENTOS)}
          </ul>
        </div>
        <div>
          <h3>Contato</h3>
          <p class="footer-call">Vamos conversar?</p>
          <ul class="footer-contact">
            <li><a href="mailto:{EMAIL}?subject=Contato%20pelo%20site" data-email="link">{icon("mail")}Enviar e-mail</a></li>
            <li><a href="https://wa.me/{WHATS}" data-whatsapp="link" target="_blank" rel="noopener">{icon("phone")}WhatsApp</a></li>
          </ul>
        </div>
        <div>
          <h3>Responsável técnico</h3>
          <ul>
            <li>Marcos Zanette</li>
            <li>Engenheiro Mecânico</li>
            <li data-config="crea">{CREA}</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© <span id="ano">2026</span> Marcos Zanette – Engenharia Mecânica</span>
        <span><a href="politica-de-privacidade.html">Política de Privacidade</a> · <a href="area-restrita.html" rel="nofollow">Área restrita</a></span>
      </div>
    </div>
  </footer>

</body>
</html>
"""


# ---------------------------------------------------------------- página inicial
def foto(*opcoes):
    """Primeira foto que existir na pasta do site (a última opção é usada se nenhuma existir)."""
    for caminho in opcoes:
        if (RAIZ / caminho).exists():
            return caminho
    return opcoes[-1]


# Grupos da seção "Equipamentos atendidos" (uma foto só, ao lado da lista)
EQUIPAMENTOS = [
    ("track", "Linha amarela", ["Escavadeira hidráulica", "Pá carregadeira", "Trator de esteiras", "Motoniveladora",
                                "Rolo compactador", "Retroescavadeira", "Minicarregadeira", "Miniescavadeira",
                                "Trator agrícola"]),
    ("truck", "Caminhões linha diesel", ["Caminhão munck", "Caminhão basculante", "Caminhão pipa", "Cavalo mecânico",
                                         "Caminhão cesto aéreo", "Caminhão hidrossemeadura", "Caminhão espargidor",
                                         "Caminhão lubrificante", "Caminhão poliguindaste"]),
    ("car", "Veículos leves e de apoio", ["Picapes e utilitários",
                                          "Veículos de apoio operacional (elétricos, gasolina e diesel)",
                                          "Ônibus e vans"]),
    ("forklift", "Máquinas de movimentação de carga", ["Empilhadeiras", "Plataformas elevatórias", "Talhas",
                                                       "Guinchos", "Paleteiras", "Manipuladores"]),
    ("plug", "Equipamentos de apoio", ["Geradores", "Motobombas", "Compressores de ar", "Torres de iluminação",
                                       "Roçadeiras", "Motosserras"]),
]

# Cards de "Projetos" na página inicial (o Laudo NR-12 aparece antes, em destaque):
# âncora em projetos.html, ícone, título, texto, foto em img/servicos/ e enquadramento da foto no card
AREAS_INICIO = [
    ("gestao-ativos", "chart", "Consultoria em gestão de ativos",
     "Consultoria orçamentária, de gestão e de manutenção de ativos, de um único equipamento a frotas inteiras, do pequeno ao grande porte.",
     "gestao-ativos.webp", "center"),
    ("treinamento-linha-amarela", "graduation", "Treinamento para aplicação e performance de máquinas – linha amarela",
     "Seleção do equipamento para cada aplicação, técnicas de operação, produtividade e consumo de combustível, com teoria e prática em campo.",
     "treinamento-linha-amarela.webp", "center 60%"),
    ("projeto-fabricacao", "compass", "Projeto e fabricação técnica",
     "Adequação a normas, projeto de produtos e dispositivos, estudos e análises técnicas, do desenho à fabricação, com ART.",
     "projeto-fabricacao.webp", "center 60%"),
]

# Linha "Também" abaixo dos cards da página inicial: (link, texto)
TAMBEM_INICIO = [
    ("projetos.html#eletrificacao", "Eletrificação de frotas"),
    ("laudo-nr13.html", "Laudo NR-13"),
    ("projetos.html#refrigeracao", "Laudos e projetos de sistemas de refrigeração"),
    ("projetos.html#treinamentos", "Outros treinamentos técnicos"),
    ("projetos.html#indicacao", "Indicação e acompanhamento de serviços técnicos"),
]

OUTROS = [
    "Instalações de gás",
    "Sistemas de combate a incêndio",
    "Estruturas para eventos",
    "Equipamentos de elevação e içamento",
    "Veículos, reboques e food trucks",
]

# Seção "Experiência": área, tipo de trabalho, escopo e descrição (sem clientes nem dados dos laudos)
EXPERIENCIA = [
    ("Segurança de máquinas", "Laudo de conformidade NR-12", "Máquinas, veículos e equipamentos",
     "Apreciação de riscos com cálculo HRN, matriz de conformidade item a item e recomendações técnicas, com ART."),
    ("Segurança de máquinas", "Laudo de proteção de partes móveis NR-12", "Máquinas, veículos e equipamentos",
     "Avaliação das proteções fixas e móveis, dos intertravamentos e das distâncias de segurança, com as adequações necessárias."),
    ("Vasos de pressão", "Laudo NR-13", "Compressores de ar",
     "Inspeção de segurança do vaso de pressão, dos dispositivos de segurança e da documentação, com ART."),
    ("Estruturas e içamento", "Vistoria e memorial de cálculo", "Trenó de arraste",
     "Inspeção visual e dimensional e memorial de cálculo estrutural de longarinas, cambão e pontos de içamento, com ART."),
    ("Climatização", "PMOC", "Ambientes climatizados",
     "Levantamento de ocupantes, áreas e carga térmica, com rotinas e periodicidade de manutenção conforme a Lei 13.589/2018."),
    ("Perícia", "Parecer técnico", "Falhas e vistorias técnicas",
     "Análise de falhas em equipamentos e veículos, com testes, desmontagem e avaliação das evidências."),
]

PERFIL_ITENS = [
    "Gerente de manutenção",
    "Especialista em equipamentos de linha amarela e caminhões linha diesel",
    "Especialista em confiabilidade e eficiência operacional",
    "Conformidade com a legislação",
]

AMBIENTES = ["Construção civil", "Mineração", "Logística", "Terraplanagem"]

NORMAS_NR12 = [
    "NR-12", "NR-11", "NR-22", "NR-29", "ABNT NBR ISO 12100", "ISO/TR 14121-2", "ABNT NBR 14153",
    "ABNT NBR ISO 13849-1", "ABNT NBR ISO 13850", "ABNT NBR ISO 14118", "ABNT NBR ISO 14119", "ABNT NBR ISO 20474",
]

FAQ_INICIO = [
    ("Quais equipamentos precisam de laudo NR-12?",
     "A NR-12 se aplica a máquinas e equipamentos utilizados no trabalho, incluindo equipamentos móveis como escavadeiras, carregadeiras, caminhões munck e empilhadeiras. O laudo documenta a apreciação de riscos e a conformidade com os requisitos da norma."),
    ("Qual a validade do laudo NR-12?",
     "A NR-12 não define um prazo fixo de validade. O laudo deve ser revisado sempre que houver modificação no equipamento, mudança de aplicação, acidente ou atualização normativa. Para equipamentos críticos, a revisão periódica é uma boa prática."),
    ("O laudo atende às exigências de mobilização de grandes contratantes?",
     "O laudo contempla apreciação de riscos, matriz de conformidade, registro fotográfico e ART, que são os itens normalmente exigidos para a liberação de equipamentos em operações de mineração, portos e óleo e gás."),
    ("O que é ART?",
     "A Anotação de Responsabilidade Técnica, instituída pela Lei 6.496/1977, é o registro no CREA que identifica o profissional responsável por um serviço de engenharia, como laudo, projeto, vistoria ou plano de manutenção."),
    ("Como é definido o valor do serviço?",
     "O valor é definido conforme o tipo de serviço, a quantidade e o tipo de equipamento e a necessidade de deslocamento, e é informado na proposta."),
]

FAQ_PROJETOS = [
    ("A consultoria atende só frotas grandes?",
     "Não. O atendimento vai de um único equipamento a frotas numerosas, de máquinas compactas a equipamentos de grande porte. O escopo é definido conforme o porte, os tipos de equipamento e os objetivos da operação."),
    ("O que é a consultoria orçamentária?",
     "É o planejamento e o acompanhamento do orçamento de manutenção dos ativos: previsão de preventivas, componentes, pneus e reformas, custo por hora trabalhada, custo total de propriedade e análise entre reformar, manter ou substituir o equipamento."),
    ("O treinamento de linha amarela é teórico ou prático?",
     "Os dois. O módulo teórico trata de aplicação, produtividade, consumo e segurança, e a prática é feita em campo, com os equipamentos e na operação do cliente, com certificado de participação."),
    ("O projeto inclui a fabricação?",
     "Pode incluir. O escopo pode ser só o projeto (desenhos, memorial de cálculo e ART) ou seguir com a especificação, o acompanhamento da fabricação, a inspeção e a entrega técnica."),
    ("A análise de eletrificação inclui o projeto elétrico da recarga?",
     "A análise dimensiona a demanda de energia e a infraestrutura de recarga necessária e serve de base para o projeto elétrico, que é elaborado por profissional habilitado em engenharia elétrica."),
    ("A indicação de insumos e serviços tem vínculo com fornecedores?",
     "Não. A indicação é técnica e independente, baseada na aplicação, na severidade da operação, nas recomendações do fabricante e no custo por hora trabalhada."),
]

NR12_RESUMO = [
    "Inspeção em campo e teste de funcionamento",
    "Apreciação de riscos com cálculo HRN",
    "Matriz de conformidade item a item",
    "Laudo com registro fotográfico e ART",
]

NR12_ETAPAS = [
    ("Inspeção em campo", "Checklist do equipamento e teste de funcionamento, com simulação de paradas e emergências."),
    ("Apreciação de riscos", "Identificação dos perigos e cálculo HRN, com categoria de segurança e PLr quando aplicável."),
    ("Matriz de conformidade NR-12", "Verificação item a item dos requisitos aplicáveis ao equipamento."),
    ("Recomendações técnicas", "Medidas de adequação em ordem de prioridade, incluindo as recomendações do fabricante."),
    ("Laudo com ART", "Relatório com registro fotográfico, conclusão técnica e ART registrada no CREA."),
]

NR12_TEXTO = ("Avaliação técnica de conformidade com a NR-12 para equipamentos de linha amarela, caminhões e implementos, "
              "com apreciação de riscos, matriz de conformidade e ART registrada no CREA.")


def foto_perfil():
    """Foto do card "Sobre o profissional" (img/perfil.jpg); sem a foto, mostra o espaço reservado."""
    if (RAIZ / "img" / "perfil.jpg").exists():
        return f'<div class="profile-midia"><img src="{versao("img/perfil.jpg")}" alt="Marcos Zanette, engenheiro mecânico" loading="lazy"></div>'
    return '<div class="profile-midia photo" role="img" aria-label="Foto do profissional"></div>'


def destaque_nr12(itens, extra="", contato="#contato"):
    """Bloco escuro de destaque do Laudo NR-12 (página inicial e página de projetos)."""
    return f"""<article class="nr12-bloco" id="laudo-nr12">
          <div class="nr12-bloco-img photo" style="--photo:url('{versao("img/servicos/laudo-nr12.jpg")}') 55% 62% / cover no-repeat" role="img" aria-label="Pás carregadeiras de linha amarela"></div>
          <div class="nr12-bloco-corpo">
            <span class="selo">Destaque</span>
            <h3>Laudo NR-12 para equipamentos móveis</h3>
            <p>{NR12_TEXTO} Atende às exigências de fiscalização e aos requisitos de mobilização de grandes contratantes.</p>
            {checks(itens)}{extra}
            <div class="feature-actions">
              <a class="btn btn-primary" href="{contato}">Solicitar proposta</a>
              <a class="link-arrow" href="laudo-nr12.html">Conheça o laudo NR-12</a>
            </div>
          </div>
        </article>"""


def pagina_inicial():
    jsonld = json.dumps({
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "name": "Marcos Zanette – Engenharia Mecânica",
        "description": "Consultoria em gestão de ativos, treinamento de aplicação e performance de máquinas de linha amarela, projeto e fabricação técnica, laudo NR-12 para equipamentos móveis, laudos NR-13, PMOC e ART.",
        "telephone": "+55-32-99811-1414",
        "email": EMAIL,
        "address": {"@type": "PostalAddress", "addressLocality": "Juiz de Fora", "addressRegion": "MG", "addressCountry": "BR"},
        "areaServed": "BR",
    }, ensure_ascii=False, indent=2)
    extra = '\n  <script type="application/ld+json">\n' + jsonld + "\n  </script>"

    areas = "\n".join(
        f"""          <article class="svc">
            <div class="svc-img" style="--photo:url('{versao(f"img/servicos/{foto_}")}') {pos} / cover no-repeat">
              <span class="svc-icon">{icon(ic)}</span>
            </div>
            <div class="svc-body">
              <h3>{titulo}</h3>
              <p>{texto}</p>
              <a class="link-arrow" href="projetos.html#{ancora}">Saiba mais</a>
            </div>
          </article>"""
        for ancora, ic, titulo, texto, foto_, pos in AREAS_INICIO
    )
    grupos = "\n".join(
        f"""            <div class="equip-grupo">
              <h3>{icon(ic)}{titulo}</h3>
              <ul>
{chr(10).join(f"                <li>{i}</li>" for i in itens)}
              </ul>
            </div>"""
        for ic, titulo, itens in EQUIPAMENTOS
    )
    casos = "\n".join(
        f"""          <article class="resumo-bloco">
            <h3>{titulo}</h3>
            <p class="resumo-meta">{area} · {escopo}</p>
            <p>{texto}</p>
          </article>"""
        for area, titulo, escopo, texto in EXPERIENCIA
    )
    faq_blocos = "\n".join(
        f"""          <article class="resumo-bloco">
            <h3>{p}</h3>
            <p>{r}</p>
          </article>"""
        for p, r in FAQ_INICIO
    )
    perfil_itens = "\n".join(f"            <li>{i}</li>" for i in PERFIL_ITENS)
    ambientes = "\n".join(f"          <li>{a}</li>" for a in AMBIENTES)
    foto_equip = versao(foto("img/equipamentos.jpg", "img/servicos/insumos.jpg"))

    return head(
        "Soluções em Engenharia Mecânica | Laudo NR-12 e Gestão de Frotas",
        "Laudo NR-12 para equipamentos móveis, consultoria em gestão de ativos, treinamento de máquinas de linha amarela, projeto e fabricação técnica, laudos NR-13, PMOC e ART. Engenheiro mecânico especialista em linha amarela e caminhões linha diesel.",
        com_formulario=True, extra=extra,
    ) + header("") + f"""
  <main>
    <!-- ============ TOPO ============ -->
    <section class="band hero" id="inicio" style="--band-img:url('{versao("img/hero.jpg")}')">
      <div class="container">
        <h1>Soluções em Engenharia Mecânica</h1>
        <p class="band-lead">Soluções especializadas em engenharia mecânica para ativos, equipamentos móveis e instalações industriais, com foco em segurança, confiabilidade e desempenho operacional.</p>
        <p class="band-lead">Atuamos na elaboração de laudos técnicos, planos de manutenção, inspeções, consultoria em engenharia e treinamentos técnicos, atendendo equipamentos de linha amarela, caminhões, veículos leves e de apoio.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <!-- ============ NÚMEROS ============ -->
    <section class="stats" id="numeros" aria-label="Números">
      <div class="container">
        <div class="stats-grid">
          <div class="stat"><strong>10</strong><span>Anos de atuação</span></div>
          <div class="stat"><strong>+700</strong><span>Equipamentos sob gestão</span></div>
          <div class="stat"><strong>+200</strong><span>Laudos emitidos</span></div>
          <div class="stat"><strong>4</strong><span>Setores atendidos</span></div>
        </div>
        <div class="scope">
          <p><b>Equipamentos</b>Linha amarela · Caminhões linha diesel · Veículos leves e de apoio · Movimentação de carga · Equipamentos de apoio</p>
          <p><b>Setores</b>Mineração · Portos · Óleo e gás · Construção</p>
        </div>
      </div>
    </section>

    <!-- ============ PROJETOS (resumo; o detalhamento fica em projetos.html) ============ -->
    <section id="projetos">
      <div class="container">
        <h2 class="section-title">Projetos</h2>
        <p class="section-intro">Laudos, projetos, consultoria e treinamentos em engenharia mecânica, com foco na segurança e na conformidade legal de equipamentos, frotas e instalações.</p>
        {destaque_nr12(NR12_RESUMO)}
        <div class="svc-grid">
{areas}
        </div>
        <div class="proj-mais">
          <p><b>Também:</b> {" · ".join(f'<a href="{l}">{t}</a>' for l, t in TAMBEM_INICIO)}</p>
          <a class="btn btn-dark" href="projetos.html">Ver todos os projetos</a>
        </div>
      </div>
    </section>

    <!-- ============ EQUIPAMENTOS ============ -->
    <section class="bg-gray" id="equipamentos">
      <div class="container">
        <div class="equip-layout">
          <div class="equip-foto photo" style="--photo:url('{foto_equip}') center / cover no-repeat" role="img" aria-label="Equipamentos de linha amarela"></div>
          <div>
            <h2 class="section-title">Equipamentos atendidos</h2>
            <p class="section-intro">Laudos, inspeções, planos de manutenção e consultoria para equipamentos móveis, caminhões, veículos, máquinas de movimentação de carga e equipamentos de apoio.</p>
            <div class="equip-grupos">
{grupos}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ SOBRE O PROFISSIONAL ============ -->
    <!-- Seções escuras em duas colunas: rótulo, título condensado em caixa alta e barra amarela à esquerda; blocos à direita. -->
    <section class="resumo" id="perfil">
      <div class="container resumo-grid">
        <div class="resumo-lado">
          <p class="resumo-rotulo">Sobre o profissional</p>
          <h2 class="resumo-titulo">Marcos Zanette</h2>
          <p class="resumo-texto">Engenheiro Mecânico · <span data-config="crea">{CREA}</span></p>
          <div class="resumo-anos"><strong>10</strong><span>Anos de atuação<br>na área</span></div>
          <span class="resumo-barra" aria-hidden="true"></span>
        </div>
        <div class="resumo-perfil">
          {foto_perfil()}
          <ul class="resumo-itens">
{perfil_itens}
          </ul>
        </div>
      </div>
    </section>

    <!-- ============ EXPERIÊNCIA ============ -->
    <!-- Apenas descrições do tipo de trabalho: os laudos são confidenciais e não devem ser publicados. -->
    <section class="resumo resumo-divisa" id="experiencia">
      <div class="container resumo-grid">
        <div class="resumo-lado">
          <p class="resumo-rotulo">Experiência</p>
          <h2 class="resumo-titulo">Laudos, vistorias e pareceres técnicos</h2>
          <p class="resumo-texto">Principais laudos, vistorias e pareceres técnicos já realizados.</p>
          <h3 class="resumo-subrotulo">Ambientes de atuação</h3>
          <ul class="resumo-chips">
{ambientes}
          </ul>
          <span class="resumo-barra" aria-hidden="true"></span>
        </div>
        <div class="resumo-blocos">
{casos}
        </div>
      </div>
    </section>

    <!-- ============ PERGUNTAS FREQUENTES ============ -->
    <section class="resumo resumo-divisa" id="duvidas">
      <div class="container resumo-grid">
        <div class="resumo-lado">
          <p class="resumo-rotulo">Dúvidas</p>
          <h2 class="resumo-titulo">Perguntas frequentes</h2>
          <p class="resumo-texto">Não encontrou a sua dúvida? Fale direto com o engenheiro responsável.</p>
          <a class="btn btn-primary" href="#contato">Falar com o engenheiro</a>
          <span class="resumo-barra" aria-hidden="true"></span>
        </div>
        <div class="resumo-blocos">
{faq_blocos}
        </div>
      </div>
    </section>
{contato()}
  </main>
""" + footer("")


# ---------------------------------------------------------------- página de projetos
LAUDOS = [
    ("laudo-nr13", "gauge", "Laudo NR-13",
     ["Vasos de pressão e compressores", "Autoclaves e caldeiras", "Inspeção de segurança com ART"],
     ("laudo-nr13.html", "Saiba mais")),
    ("laudos-mecanicos", "wrench", "Laudos mecânicos e eletromecânicos",
     ["Avaliação técnica de equipamentos e componentes", "Laudos de condição e de análise de falhas", "Sistemas mecânicos e eletromecânicos, com ART"],
     None),
    ("refrigeracao", "snow", "Laudos e projetos de sistemas de refrigeração",
     ["PMOC conforme a Lei 13.589/2018", "Projeto de instalação de ar-condicionado com cálculo de carga térmica", "Laudos técnicos de sistemas de climatização"],
     ("pmoc.html", "PMOC")),
    ("pareceres", "file", "Vistorias, pareceres e memoriais de cálculo",
     ["Vistorias técnicas e pareceres", "Perícia em equipamentos e veículos", "Memoriais de cálculo estrutural e de içamento"],
     None),
]


def painel(ancora, ic, titulo, itens, link=None, nota=""):
    link_html = f'\n            <a class="link-arrow" href="{link[0]}">{link[1]}</a>' if link else ""
    ancora_html = f' id="{ancora}"' if ancora else ""
    return f"""          <div class="panel"{ancora_html}>
            <div class="service-icon">{icon(ic)}</div>
            <h3>{titulo}</h3>
            {checks(itens)}{nota}{link_html}
          </div>"""


def pagina_projetos():
    normas = "\n".join(f"          <li>{n}</li>" for n in NORMAS_NR12)
    quando = """
            <h4 class="nr12-bloco-sub">Quando o laudo é exigido</h4>
            <ul class="nr12-bloco-tags">
              <li>Mobilização em contratantes</li>
              <li>Fiscalização do trabalho</li>
              <li>Locação de equipamentos</li>
              <li>Compra e venda</li>
              <li>Auditorias e certificações</li>
              <li>Modificações e acidentes</li>
            </ul>"""
    laudos = "\n".join(painel(a, ic, t, itens, link) for a, ic, t, itens, link in LAUDOS)

    def blocos(itens, cls="highlight-grid highlight-3"):
        return f'<div class="{cls}">\n' + "\n".join(
            f"""            <div class="highlight">{icon(ic)}<h4>{t}</h4><p>{d}</p></div>"""
            for ic, t, d in itens
        ) + "\n        </div>"

    escala = blocos([
        ("wrench", "Um único equipamento",
         "Orçamento de reforma, plano de manutenção dedicado ou avaliação técnica pontual de uma máquina específica."),
        ("truck", "Frotas e parques de máquinas",
         "De poucas unidades a frotas numerosas, com planos, indicadores e orçamento padronizados por família de equipamento."),
        ("box", "Do pequeno ao grande porte",
         "Equipamentos compactos e de apoio, caminhões, máquinas de linha amarela de grande porte, máquinas e instalações industriais."),
    ])
    destaques = blocos([
        ("track", "Material rodante", "Avaliação de desgaste e especificação de esteiras, roletes, rodas-guia e sapatas conforme a aplicação."),
        ("tire", "Pneus", "Especificação por aplicação e severidade da operação, com acompanhamento de desgaste, pressão e custo por hora ou quilômetro."),
        ("filter", "Insumos de manutenção preventiva e corretiva", "Filtros, lubrificantes, graxas, fluidos e componentes de reposição adequados a cada plano de manutenção."),
        ("fuel", "Eficiência energética de combustíveis", "Análise de consumo por hora trabalhada ou por quilômetro, comparação entre combustíveis e aditivos e identificação de perdas."),
    ], cls="highlight-grid highlight-4")
    publico = "\n".join(f"          <li>{p}</li>" for p in [
        "Operadores", "Instrutores de operação", "Supervisores e encarregados", "Gestores de frota e de produção",
        "Equipes de manutenção",
    ])
    subnav = "\n".join(f'        <a href="#{a}">{t}</a>' for a, t in PROJETOS_MENU)
    faixa = versao(foto("img/projetos.jpg", "img/servicos/consultoria-frotas.jpg"))

    return head(
        "Projetos de Engenharia Mecânica | Gestão de Ativos, Treinamentos, Projetos e Laudos",
        "Consultoria em gestão de ativos (orçamento, gestão e manutenção), treinamento de aplicação e performance de máquinas de linha amarela, projeto e fabricação técnica, laudos NR-12 e NR-13, eletrificação de frotas e acompanhamento de serviços técnicos.",
        com_formulario=True,
    ) + header("index.html") + f"""
  <main>
    <section class="band page-hero" style="--band-img:url('{faixa}')">
      <div class="container">
        <nav class="crumbs" aria-label="Você está em"><a href="index.html">Página inicial</a> / Projetos</nav>
        <h1>Projetos</h1>
        <p>Consultoria em gestão de ativos, treinamentos, projetos, fabricação técnica e laudos em engenharia mecânica para equipamentos móveis, frotas e instalações industriais.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <nav class="subnav" aria-label="Projetos">
      <div class="container">
{subnav}
      </div>
    </nav>

    <!-- ============ CONSULTORIA EM GESTÃO DE ATIVOS ============ -->
    <section id="gestao-ativos">
      <span class="ancora" id="gestao-frotas-ativos"></span><span class="ancora" id="manutencao-industrial"></span>
      <div class="container">
        <h2 class="section-title">Consultoria em gestão de ativos</h2>
        <p class="section-intro">Apoio técnico para que cada equipamento entregue o máximo de disponibilidade e de vida útil com o menor custo possível, do planejamento do orçamento à execução da manutenção. O atendimento vai de um único equipamento a frotas numerosas, de máquinas compactas e equipamentos de apoio a máquinas de grande porte e instalações industriais.</p>
        <div class="banner-foto photo" style="--photo:url('{versao("img/servicos/gestao-ativos.webp")}') center 55% / cover no-repeat" role="img" aria-label="Motoniveladora em operação diante de uma turma de profissionais em campo"></div>
        <div class="ind-grid">
{painel("consultoria-orcamentaria", "wallet", "Consultoria orçamentária", [
    "Orçamento anual de manutenção por equipamento e por frota: preventivas, componentes, pneus, material rodante e reformas",
    "Custo por hora trabalhada ou por quilômetro e custo total de propriedade (TCO)",
    "Planejamento de reformas, troca de componentes principais e renovação de frota (CAPEX e OPEX)",
    "Análise técnica e econômica entre reformar, manter ou substituir o equipamento",
    "Acompanhamento do realizado em relação ao orçado, com análise dos desvios",
])}
{painel("consultoria-gestao", "chart", "Consultoria de gestão", [
    "Diagnóstico da gestão de manutenção: processos, equipe, sistemas e histórico de falhas",
    "Indicadores: disponibilidade física, utilização, MTBF, MTTR, backlog e custo",
    "Criticidade dos ativos e definição de prioridades de investimento",
    "Controle da documentação técnica: laudos NR-12 e NR-13, ARTs e manuais",
    "Preparação para mobilização em grandes contratantes, auditorias e fiscalizações",
])}
{painel("consultoria-manutencao", "wrench", "Consultoria de manutenção", [
    "Planos de manutenção preventiva e preditiva por equipamento, com base no horímetro, na quilometragem e nas recomendações do fabricante",
    "Rotinas de inspeção pré-uso, lubrificação e análise de óleo",
    "Análise de falhas recorrentes e de causa raiz, com ações de confiabilidade",
    "Gestão de sobressalentes e de componentes de reposição",
    "Planejamento e acompanhamento de paradas programadas",
])}
        </div>
        <h3 class="subhead">Da máquina única à frota inteira</h3>
        {escala}
        <p class="note note-largo"><b>Formato:</b> diagnóstico pontual, projeto com escopo e prazo definidos ou acompanhamento contínuo, conforme o porte e os objetivos da operação.</p>
        <div class="feature-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <!-- ============ TREINAMENTO LINHA AMARELA ============ -->
    <section class="bg-gray" id="treinamento-linha-amarela">
      <div class="container">
        <h2 class="section-title">Treinamento para aplicação e performance de máquinas – linha amarela</h2>
        <p class="section-intro">Treinamento técnico para escolher o equipamento certo para cada aplicação e extrair dele o máximo de produção, com segurança, menor consumo de combustível e menor desgaste. Une teoria e prática em campo e é adaptado aos equipamentos e à operação de cada cliente.</p>
        <div class="banner-foto photo" style="--photo:url('{versao("img/servicos/treinamento-linha-amarela.webp")}') center 70% / cover no-repeat" role="img" aria-label="Turma do seminário de aplicação e performance de máquinas de linha amarela"></div>
        {checks([
                ("Seleção e aplicação do equipamento", "Escolha da máquina, do implemento e da configuração conforme o material, a distância de transporte e o volume a movimentar."),
                ("Técnicas de operação e produtividade", "Ciclos de carga, posicionamento, uso correto da caçamba, da lâmina e dos implementos e redução de tempos improdutivos."),
                ("Dimensionamento e combinação de frota", "Equilíbrio entre os equipamentos de carga e de transporte, cálculo de produção e de custo por tonelada ou por metro cúbico."),
                ("Consumo de combustível e eficiência", "Hábitos de operação, marcha lenta, modos de potência e acompanhamento do consumo por hora trabalhada."),
                ("Preservação do equipamento", "Cuidados com pneus, material rodante e ferramentas de penetração no solo, e inspeção pré-uso."),
                ("Segurança na operação", "Condições do terreno, das praças de trabalho e dos acessos, e os requisitos de segurança das normas regulamentadoras aplicáveis."),
            ], cls="checks checks-2")}
        <h3 class="subhead">Para quem</h3>
        <ul class="chips">
{publico}
        </ul>
        <p class="note note-largo"><b>Formato:</b> na empresa ou no local da operação, com módulo teórico e prática em campo com os equipamentos do cliente. Certificado de participação.</p>

        <h3 class="subhead" id="treinamentos">Outros treinamentos técnicos</h3>
        <div class="fleet-grid">
{painel("", "badge", "Manutenção e gestão", [
    "Gestão de manutenção de frotas: planejamento, controle e indicadores",
    "Confiabilidade e análise de falhas",
    "Lubrificação e controle de contaminação",
], nota='''
            <p class="note">Na empresa ou online, com conteúdo adaptado à frota e à operação.</p>''')}
{painel("", "clipboard", "Segurança e conformidade", [
    "NR-12 aplicada a equipamentos móveis: requisitos, inspeção e documentação",
    "Inspeção pré-uso para operadores e mecânicos",
    "Conteúdo sob medida para a necessidade da empresa",
])}
        </div>
      </div>
    </section>

    <!-- ============ PROJETO E FABRICAÇÃO TÉCNICA ============ -->
    <section id="projeto-fabricacao">
      <div class="container">
        <h2 class="section-title">Projeto e fabricação técnica</h2>
        <p class="section-intro">Soluções de engenharia mecânica do estudo à peça pronta: adequação de máquinas e equipamentos a normas, projeto de produtos e dispositivos, estudos e análises técnicas, com desenhos, memorial de cálculo e ART registrada no CREA.</p>
        <div class="banner-foto photo" style="--photo:url('{versao("img/servicos/projeto-fabricacao.webp")}') center 62% / cover no-repeat" role="img" aria-label="Pá carregadeira e caminhão fora de estrada em pátio de operação"></div>
        <div class="grid-2 grid-2-topo">
{painel("adequacao-normas", "clipboard", "Adequação a normas e conformidades", [
    "Projeto de adequação de máquinas e equipamentos à NR-12: proteções, dispositivos de segurança, sistemas de acesso e sinalização",
    "Soluções para as recomendações de laudos NR-12 e NR-13 e para as exigências de contratantes",
    "Atendimento a normas ABNT, ISO e requisitos técnicos de clientes",
])}
{painel("projeto-produtos", "compass", "Projeto de produtos e dispositivos", [
    "Implementos, adaptações e acessórios para equipamentos móveis",
    "Plataformas, escadas, guarda-corpos e estruturas de acesso",
    "Dispositivos de içamento, suportes, bases e ferramentas especiais",
    "Desenhos de fabricação e lista de materiais",
])}
{painel("estudos-analises", "search", "Estudos e análises técnicas", [
    "Memoriais de cálculo estrutural e de içamento",
    "Análise de falhas e propostas de melhoria de componentes",
    "Estudos de viabilidade técnica de modificações",
    "Especificação de materiais, soldagem e tratamentos",
])}
{painel("fabricacao", "factory", "Fabricação e entrega técnica", [
    "Especificação e cotação com fornecedores qualificados",
    "Acompanhamento da fabricação e inspeção de qualidade",
    "Inspeção de recebimento, instalação e testes",
    "Documentação técnica e ART do projeto e da fabricação",
])}
        </div>
        <p class="note note-largo"><b>Entregável:</b> projeto com desenhos, memorial de cálculo, especificação de materiais e ART; quando contratado, o acompanhamento segue até a fabricação e a entrega técnica.</p>
        <div class="feature-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <!-- ============ LAUDOS E PROJETOS ============ -->
    <section class="bg-gray" id="laudos-projetos">
      <div class="container">
        <h2 class="section-title">Laudos e projetos de Engenharia Mecânica</h2>
        <p class="section-intro">Laudos técnicos, projetos e pareceres com ART registrada no CREA, para equipamentos móveis, máquinas e instalações.</p>
        {destaque_nr12(NR12_ETAPAS, extra=quando)}
        <h3 class="subhead">Normas aplicadas ao laudo NR-12</h3>
        <ul class="chips">
{normas}
        </ul>
        <div class="grid-2">
{laudos}
        </div>
        <p class="svc-mais"><b>Outros serviços de engenharia mecânica:</b> {" · ".join(OUTROS)}.</p>
      </div>
    </section>

    <!-- ============ ELETRIFICAÇÃO ============ -->
    <section id="eletrificacao">
      <div class="container">
        <h2 class="section-title">Eletrificação de frotas</h2>
        <p class="section-intro">Análise de viabilidade técnica e econômica para a transição de veículos e equipamentos a combustão para modelos elétricos ou híbridos. Metas de descarbonização, exigências de grandes contratantes e a variação do preço do diesel tornam a eletrificação uma decisão estratégica: a análise indica onde ela é viável e em quanto tempo o investimento retorna.</p>
        <div class="banner-foto photo" style="--photo:url('{versao("img/servicos/eletrificacao.jpg")}') center / cover no-repeat" role="img" aria-label="Ilustração de caminhão elétrico conectado a uma estação de recarga"></div>
        {checks([
                ("Diagnóstico da frota", "Perfil de uso, ciclos de trabalho, quilometragem ou horas trabalhadas, consumo de combustível e custo de manutenção por equipamento."),
                ("Seleção dos candidatos", "Identificação dos veículos e equipamentos com maior potencial de eletrificação, conforme a operação e a disponibilidade de modelos no mercado."),
                ("Autonomia e ciclo de operação", "Compatibilidade entre a autonomia das baterias, os turnos de trabalho e as rotas."),
                ("Infraestrutura de recarga", "Levantamento da demanda de energia e do tipo, da quantidade e da localização dos carregadores, como base para o projeto elétrico."),
                ("Custo total de propriedade (TCO)", "Comparativo entre aquisição, energia e combustível, manutenção, vida útil das baterias e valor residual, com cálculo do retorno do investimento."),
                ("Emissões e ESG", "Estimativa da redução de emissões de CO₂ e indicadores para relatórios de sustentabilidade."),
            ], cls="checks checks-2")}
        <p class="note note-largo"><b>Entregável:</b> relatório de viabilidade técnico-econômica, com recomendação por grupo de equipamentos e plano de transição em etapas.</p>
        <div class="feature-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <!-- ============ INDICAÇÃO E ACOMPANHAMENTO DE SERVIÇOS TÉCNICOS ============ -->
    <section class="bg-gray" id="indicacao">
      <div class="container">
        <h2 class="section-title">Indicação e acompanhamento de serviços técnicos</h2>
        <p class="section-intro">Indicação técnica dos insumos e serviços mais adequados a cada equipamento e condição de operação, e acompanhamento da execução até a entrega. <strong>Recomendação independente, sem vínculo com fabricantes ou fornecedores.</strong></p>
        {destaques}
        <div class="kv">
          <p><b>Serviços especializados:</b> indicação de serviços de manutenção, reforma de componentes e análises laboratoriais adequados a cada caso.</p>
          <p><b>Também avaliados:</b> peças de desgaste e ferramentas de penetração no solo (dentes, lâminas e bordas cortantes).</p>
          <p><b>Critérios:</b> aplicação e severidade da operação, recomendações do fabricante, histórico de falhas, análise de óleo e custo por hora trabalhada.</p>
          <p><b>Entregável:</b> relatório de especificação com as recomendações por equipamento.</p>
        </div>
        <h3 class="subhead" id="acompanhamento">Acompanhamento de serviços técnicos</h3>
        {checks([
                ("Especificação e contratação", "Escopo técnico para cotação, avaliação técnica das propostas e apoio na escolha do fornecedor."),
                ("Acompanhamento da execução", "Visitas técnicas e fiscalização de reformas de componentes, serviços em oficinas e manutenções de terceiros."),
                ("Recebimento e testes", "Inspeção do serviço entregue, testes de funcionamento e conferência da documentação e das garantias."),
                ("Registro técnico", "Relatório do serviço com evidências fotográficas e recomendações, com ART quando aplicável."),
            ], cls="checks checks-2")}
      </div>
    </section>

    <!-- ============ PERGUNTAS FREQUENTES ============ -->
    <section class="center" id="duvidas">
      <div class="container">
        <h2 class="section-title">Perguntas frequentes</h2>
        <div class="faq">
{faq(FAQ_PROJETOS)}
        </div>
      </div>
    </section>
{contato()}
  </main>
""" + footer("index.html")


# ---------------------------------------------------------------- páginas de serviço
PAGINAS = [
    {
        "arquivo": "laudo-nr12.html",
        "titulo": "Laudo NR-12 para Equipamentos Móveis | Marcos Zanette Engenharia Mecânica",
        "descricao": "Laudo NR-12 com apreciação de riscos, matriz de conformidade e ART para escavadeiras, carregadeiras, caminhões munck, empilhadeiras e máquinas industriais.",
        "migalha": "Laudo NR-12",
        "foto": "laudo-nr12",
        "h1": "Laudo NR-12",
        "lead": "Apreciação de riscos, matriz de conformidade e ART para equipamentos móveis de linha amarela, caminhões munck, empilhadeiras e máquinas industriais.",
        "quando_titulo": "Quando é exigido",
        "quando": [
            "Mobilização de equipamentos em contratantes de mineração, portos e óleo e gás",
            "Fiscalização do trabalho",
            "Locação, compra e venda de equipamentos",
            "Auditorias de clientes e certificações",
            "Instalação de proteções e dispositivos de segurança",
            "Modificações, acidentes ou mudança de aplicação",
        ],
        "inclui": [
            "Inspeção técnica em campo",
            "Identificação do equipamento e análise documental",
            "Apreciação de riscos com cálculo HRN",
            "Categoria de segurança e PLr, quando aplicável",
            "Matriz de conformidade com os requisitos da NR-12",
            "Recomendações técnicas e do fabricante",
            "Registro fotográfico",
            "ART registrada no CREA",
        ],
        "metodo": [
            ("Inspeção em campo", "Checklist do equipamento e teste de funcionamento, simulando paradas e emergências."),
            ("Análise documental", "Manuais, histórico de manutenção e procedimentos operacionais."),
            ("Apreciação de riscos", "Identificação dos perigos e cálculo HRN, com categoria de segurança e PLr quando aplicável."),
            ("Matriz de conformidade", "Verificação item a item dos requisitos da NR-12."),
            ("Recomendações", "Medidas técnicas em ordem de prioridade, incluindo as recomendações do fabricante."),
            ("Laudo e ART", "Relatório com registro fotográfico, conclusão técnica e ART registrada no CREA."),
        ],
        "faq": [
            ("Qual a validade do laudo NR-12?",
             "A NR-12 não define um prazo fixo de validade. O laudo deve ser revisado sempre que houver modificação no equipamento, mudança de aplicação, acidente ou atualização normativa. Para equipamentos críticos, a revisão periódica é uma boa prática."),
            ("Quem pode emitir o laudo NR-12?",
             "Um profissional legalmente habilitado, com registro ativo no CREA, como o engenheiro mecânico, que registra a ART do serviço. Sem a ART, o laudo não tem validade perante a fiscalização."),
            ("O laudo atende às exigências de mobilização de grandes contratantes?",
             "O laudo contempla apreciação de riscos, matriz de conformidade, registro fotográfico e ART, que são os itens normalmente exigidos para a liberação de equipamentos em operações de mineração, portos e óleo e gás."),
            ("O laudo inclui a adequação dos equipamentos?",
             "O laudo identifica o que precisa ser adequado e indica as soluções técnicas. A fabricação e a instalação de proteções físicas não fazem parte do laudo e podem ser contratadas à parte, no serviço de <a href=\"projetos.html#projeto-fabricacao\">projeto e fabricação técnica</a>."),
            ("Como é definido o valor do serviço?",
             "O valor é definido conforme a quantidade e o tipo de equipamento e a necessidade de deslocamento, e é informado na proposta."),
        ],
        "opcao": "Laudo NR-12 – equipamento móvel / linha amarela",
    },
    {
        "arquivo": "laudo-nr13.html",
        "titulo": "Laudo NR-13 de Vasos de Pressão, Compressores e Caldeiras | Marcos Zanette Engenharia Mecânica",
        "descricao": "Inspeção de segurança e laudo NR-13 de vasos de pressão, compressores de ar, autoclaves e caldeiras, com ART de engenheiro mecânico.",
        "migalha": "Laudo NR-13",
        "foto": "laudo-nr13",
        "h1": "Laudo NR-13",
        "lead": "Inspeção de segurança e laudo de vasos de pressão, compressores de ar, autoclaves e caldeiras, com ART.",
        "quando_titulo": "Quando é necessário",
        "quando": [
            "Antes de colocar o equipamento em operação (inspeção inicial)",
            "Nas inspeções periódicas, nos prazos definidos pela NR-13",
            "Após reparos, alterações, mudança de local ou longo período parado",
            "Fiscalização do trabalho e auditorias",
            "Exigência de seguradoras ou de contratantes",
        ],
        "inclui": [
            "Inspeção de segurança do equipamento no local",
            "Verificação de válvula de segurança, manômetro e dispositivos de controle",
            "Conferência da placa de identificação",
            "Orientação sobre a documentação obrigatória (prontuário e registro de segurança)",
            "Relatório de inspeção com parecer conclusivo",
            "ART registrada no CREA",
        ],
        "faq": [
            ("Todo compressor precisa de NR-13?",
             "O enquadramento depende da pressão máxima de operação e do volume do reservatório, conforme os critérios da NR-13. Esses dados constam na placa de identificação do equipamento e podem ser informados no formulário de contato."),
            ("Com que frequência a inspeção deve ser feita?",
             "Os prazos das inspeções periódicas dependem da categoria do equipamento e da existência de Serviço Próprio de Inspeção na empresa, conforme a NR-13. O prazo da próxima inspeção é indicado no relatório."),
            ("E se o equipamento não tiver documentação?",
             "É uma situação comum em equipamentos antigos ou usados. Na inspeção, o caso é avaliado e são indicadas as providências para regularizar a documentação exigida pela norma."),
            ("Como é definido o valor do serviço?",
             "O valor é definido conforme a quantidade e o tipo de equipamento, os ensaios necessários e a necessidade de deslocamento, e é informado na proposta."),
        ],
        "opcao": "Laudo NR-13 – vaso de pressão / compressor",
    },
    {
        "arquivo": "pmoc.html",
        "titulo": "PMOC e Projeto de Ar-Condicionado com ART | Marcos Zanette Engenharia Mecânica",
        "descricao": "PMOC – Plano de Manutenção, Operação e Controle de sistemas de climatização com responsável técnico e ART, conforme a Lei 13.589/2018, e projeto de instalação de ar-condicionado.",
        "migalha": "PMOC",
        "foto": "pmoc",
        "h1": "PMOC",
        "lead": "Plano de Manutenção, Operação e Controle de sistemas de climatização, com responsável técnico e ART, conforme a Lei 13.589/2018.",
        "quando_titulo": "Quem precisa",
        "quando": [
            "Escritórios e empresas",
            "Lojas, shoppings e restaurantes",
            "Clínicas, consultórios e hospitais",
            "Escolas, academias e templos",
            "Hotéis e órgãos públicos",
            "Condomínios com áreas comuns climatizadas",
        ],
        "inclui": [
            "Levantamento dos aparelhos e dos ambientes climatizados",
            "PMOC com as rotinas e a periodicidade de manutenção",
            "Responsabilidade técnica com ART registrada no CREA",
            "Orientação para os registros de manutenção",
            "Orientação sobre as análises de qualidade do ar (Resolução ANVISA RE nº 9/2003)",
        ],
        "nota": "Também disponível: projeto de instalação de sistemas de ar-condicionado, com cálculo de carga térmica e ART.",
        "faq": [
            ("O PMOC é obrigatório?",
             "Sim, para edifícios de uso público e coletivo com ar-condicionado, conforme a Lei 13.589/2018. A ausência do PMOC sujeita o estabelecimento às penalidades da legislação sanitária."),
            ("É necessário um engenheiro para elaborar o PMOC?",
             "Sim. O PMOC deve ter um responsável técnico habilitado, com ART. A manutenção do dia a dia pode continuar com a equipe ou empresa de refrigeração já contratada, seguindo o plano."),
            ("A empresa já tem manutenção contratada. O PMOC ainda é necessário?",
             "Sim. A empresa de manutenção executa os serviços; o PMOC é o plano que define o que deve ser feito e com que frequência, sob a responsabilidade de um engenheiro."),
            ("Como é definido o valor do serviço?",
             "O valor é definido conforme a quantidade de aparelhos, o tamanho do local e a necessidade de deslocamento, e é informado na proposta."),
        ],
        "opcao": "PMOC",
    },
]


def pagina_servico(p):
    quando = checks(p["quando"])
    inclui = checks(p["inclui"])
    nota = f'\n        <p class="note">{p["nota"]}</p>' if p.get("nota") else ""
    metodo = ""
    foto = RAIZ / "img" / "servicos" / f"{p['foto']}.jpg"
    faixa = f" style=\"--band-img:url('{versao(f'img/servicos/{foto.name}')}')\"" if foto.exists() else ""
    fundo_split = "bg-gray"
    if p.get("metodo"):
        etapas = "\n".join(
            f"          <li>\n            <h3>{t}</h3>\n            <p>{d}</p>\n          </li>" for t, d in p["metodo"]
        )
        normas = "\n".join(f"          <li>{n}</li>" for n in NORMAS_NR12)
        metodo = f"""
    <section class="bg-gray" id="metodologia">
      <div class="container">
        <h2 class="section-title">Metodologia</h2>
        <ol class="steps">
{etapas}
        </ol>
        <h3 class="subhead">Normas aplicadas</h3>
        <ul class="chips">
{normas}
        </ul>
      </div>
    </section>
"""
        fundo_split = ""
    return head(p["titulo"], p["descricao"], com_formulario=True) + header("index.html") + f"""
  <main>
    <section class="band page-hero"{faixa}>
      <div class="container">
        <nav class="crumbs" aria-label="Você está em"><a href="index.html">Página inicial</a> / {p["migalha"]}</nav>
        <h1>{p["h1"]}</h1>
        <p>{p["lead"]}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#contato">Solicitar proposta</a>
        </div>
      </div>
    </section>

    <section class="{fundo_split}">
      <div class="container">
        <div class="split">
          <div class="panel">
            <h3>{p["quando_titulo"]}</h3>
            {quando}
          </div>
          <div class="panel">
            <h3>O que está incluído</h3>
            {inclui}
          </div>
        </div>{nota}
      </div>
    </section>
{metodo}
    <section class="center" id="duvidas">
      <div class="container">
        <h2 class="section-title">Perguntas frequentes</h2>
        <div class="faq">
{faq(p["faq"])}
        </div>
      </div>
    </section>
{contato(p["opcao"])}
  </main>
""" + footer("index.html")


def pagina_obrigado():
    return head("Solicitação recebida | Marcos Zanette Engenharia Mecânica",
                "Solicitação de proposta recebida.", indexar=False) + header("index.html", "index.html#contato") + """
  <main class="thanks">
    <div>
      <h1>Solicitação recebida</h1>
      <p>Sua solicitação de proposta foi registrada e será respondida pelo e-mail ou telefone informado.</p>
      <p>Enviamos também para o seu e-mail um convite para criar o seu acesso ao site: com ele você acompanha cada etapa do pedido e baixa os documentos do serviço. Se preferir, é só ignorar o convite.</p>
      <a class="btn btn-dark" href="index.html">Voltar ao site</a>
    </div>
  </main>
""" + footer("index.html")


def pagina_privacidade():
    return head("Política de Privacidade | Marcos Zanette Engenharia Mecânica",
                "Política de privacidade do site Marcos Zanette – Engenharia Mecânica.") + header("index.html", "index.html#contato") + f"""
  <main>
    <section class="band page-hero">
      <div class="container">
        <nav class="crumbs" aria-label="Você está em"><a href="index.html">Página inicial</a> / Política de Privacidade</nav>
        <h1>Política de Privacidade</h1>
        <p>Como os dados enviados pelo formulário de contato são tratados, em conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      </div>
    </section>

    <section>
      <div class="container prose">
        <h2>Responsável pelos dados</h2>
        <p>Marcos Zanette, engenheiro mecânico, {CREA}. Contato: <a href="mailto:{EMAIL}" data-email>{EMAIL}</a>.</p>

        <h2>Dados coletados</h2>
        <p>Pelo formulário de contato são coletados: nome, e-mail, telefone/WhatsApp, cidade e estado, e, opcionalmente, empresa, CPF/CNPJ, dados do equipamento e a mensagem enviada.</p>

        <h2>Finalidade</h2>
        <p>Os dados são utilizados exclusivamente para responder à solicitação, elaborar e enviar a proposta técnica e manter o contato relacionado ao serviço solicitado. Não são utilizados para envio de publicidade nem compartilhados para fins comerciais.</p>

        <h2>Base legal</h2>
        <p>O tratamento se baseia na execução de procedimentos preliminares relacionados a contrato, a pedido do titular dos dados (art. 7º, V, da LGPD).</p>

        <h2>Compartilhamento</h2>
        <p>Os dados do formulário ficam guardados em banco de dados com acesso restrito (Supabase), e o aviso da solicitação é enviado por e-mail por serviço de envio (Web3Forms ou Resend). O site também carrega fontes do Google Fonts. Fora esses serviços técnicos necessários ao funcionamento do site, os dados não são compartilhados com terceiros.</p>

        <h2>Acompanhamento pelo site</h2>
        <p>Depois da solicitação, o e-mail informado recebe um convite opcional para criar uma senha e acompanhar o pedido na área do cliente, onde ficam as etapas do serviço, os documentos disponibilizados e o vencimento das ARTs acompanhadas. Quem cria o acesso pode receber, por e-mail, o aviso de vencimento das ARTs do seu serviço. Quem não quiser basta ignorar o convite.</p>

        <h2>Armazenamento</h2>
        <p>Os dados são mantidos pelo tempo necessário para o atendimento da solicitação e para o cumprimento de obrigações legais, e então eliminados.</p>

        <h2>Cookies</h2>
        <p>Este site não utiliza cookies de rastreamento ou de publicidade.</p>

        <h2>Direitos do titular</h2>
        <p>O titular pode solicitar, a qualquer momento, a confirmação do tratamento, o acesso, a correção ou a eliminação dos seus dados, pelo e-mail <a href="mailto:{EMAIL}" data-email>{EMAIL}</a>.</p>

        <p><em>Última atualização: novembro de 2026.</em></p>
      </div>
    </section>
  </main>
""" + footer("index.html")


def main():
    paginas = {"index.html": pagina_inicial(), "projetos.html": pagina_projetos(), "obrigado.html": pagina_obrigado(),
               "politica-de-privacidade.html": pagina_privacidade()}
    for p in PAGINAS:
        paginas[p["arquivo"]] = pagina_servico(p)
    for nome, html in paginas.items():
        (RAIZ / nome).write_text(html, encoding="utf-8")
        print("gerado:", nome)


if __name__ == "__main__":
    main()
