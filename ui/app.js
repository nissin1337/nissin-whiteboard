"use strict";
// ======================================================================
// Nissin Whiteboard: casca do app (topo, configurações, importação do
// Controle de Estudos). O quadro em si fica em quadro.js.
// ======================================================================
const invoke = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);
const ANDROID_APP = /Android/i.test(navigator.userAgent);
const VERSAO = "1.0.3";

/** quadro.js consulta a "aba" atual; aqui só existe a dos quadros. */
const ui = { aba: "quadros" };

const ICONES = {
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  lixo: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  lapis: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  alerta: '<path d="M12 3 2 21h20L12 3z"/><path d="M12 10v5M12 18v.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  quadro: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21l4-4 4 4"/><path d="M7 13c1.5-3 3-4 4-2s2.5 1 3.5-1.5"/>',
  baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
};

function icone(nome) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome] || ""}</svg>`;
}

function preencherIcones(raiz = document) {
  raiz.querySelectorAll("i[data-icone]").forEach((i) => {
    if (!i.firstChild) i.innerHTML = icone(i.dataset.icone);
  });
}

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

function esc(t) {
  return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const normalizar = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const combina = (texto, busca) => {
  const alvo = normalizar(texto);
  return normalizar(busca).split(/\s+/).filter(Boolean).every((p) => alvo.includes(p));
};

function avisar(texto, erro = false) {
  const div = document.createElement("div");
  div.className = "aviso" + (erro ? " erro" : "");
  div.innerHTML = `<i>${icone(erro ? "alerta" : "ok")}</i><div>${esc(texto)}</div>`;
  $("#avisos").appendChild(div);
  setTimeout(() => {
    div.classList.add("saindo");
    setTimeout(() => div.remove(), 260);
  }, erro ? 7000 : 4200);
}

// ---------------------------------------------------------------- modal
let modalTravado = false;

function abrirModal(html, { largo = false, travado = false } = {}) {
  const m = $("#modal");
  m.className = "modal" + (largo ? " largo" : "");
  m.innerHTML = html;
  preencherIcones(m);
  modalTravado = travado;
  $("#modal-fundo").hidden = false;
  const foco = $("input:not([type=hidden]):not([type=checkbox])", m);
  if (foco && !ANDROID_APP) setTimeout(() => foco.focus(), 30);
  return m;
}

function fecharModal() {
  $("#modal-fundo").hidden = true;
  $("#modal").innerHTML = "";
  modalTravado = false;
}

$("#modal-fundo").addEventListener("mousedown", (e) => {
  if (e.target.id === "modal-fundo" && !modalTravado) fecharModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#modal-fundo").hidden && !modalTravado) fecharModal();
});

function confirmar(titulo, texto, rotulo, perigo = true) {
  return new Promise((ok) => {
    const m = abrirModal(`
      <h2>${esc(titulo)}</h2>
      <p class="subtitulo">${texto}</p>
      <div class="rodape-modal">
        <button class="botao fantasma" data-r="0">Cancelar</button>
        <button class="botao ${perigo ? "vermelho" : "primario"}" data-r="1">${esc(rotulo)}</button>
      </div>`);
    $$("[data-r]", m).forEach((b) => (b.onclick = () => { fecharModal(); ok(b.dataset.r === "1"); }));
  });
}

// ---------------------------------------------------------------- tema
/** O app inteiro segue o tema dos quadros (Configurações). */
function aplicarTema() {
  const tema = Quadros.config.ler().tema === "claro" ? "claro" : "escuro";
  document.documentElement.dataset.theme = tema;
  $("#botao-tema").innerHTML = icone(tema === "claro" ? "lua" : "sol");
  $("#botao-tema").title = tema === "claro" ? "Tema escuro" : "Tema claro";
}

function alternarTema() {
  Quadros.config.definir("tema", Quadros.config.ler().tema === "claro" ? "escuro" : "claro");
  aplicarTema();
}

// ---------------------------------------------------------------- configurações
function modalConfig() {
  const c = Quadros.config.ler();
  const m = abrirModal(`
    <h2>Configurações</h2>
    <div class="config-bloco">
      <h3>Quadro</h3>
      <div class="linha-botoes" id="tema-quadros">
        <span style="color:var(--texto)">Tema:</span>
        <button class="botao ${c.tema === "claro" ? "primario" : ""}" data-tema="claro">Claro</button>
        <button class="botao ${c.tema === "escuro" ? "primario" : ""}" data-tema="escuro">Escuro</button>
      </div>
      <label class="alternar" style="color:var(--texto);margin-top:10px"><input type="checkbox" id="pdf-preto" ${c.pdfPreto ? "checked" : ""}><span class="trilho"></span>PDFs entram com fundo preto</label>
      <p class="muito-suave">Dá para trocar página por página no botão "Fundo preto" do quadro.</p>
      <label class="alternar" style="color:var(--texto);margin-top:10px"><input type="checkbox" id="caneta-pressao" ${c.pressao ? "checked" : ""}><span class="trilho"></span>Espessura da caneta muda com a pressão</label>
      <p class="muito-suave">Desligado: o traço tem sempre a mesma espessura.</p>
      <label class="config-linha" style="color:var(--texto);margin-top:10px;display:flex;align-items:center;gap:10px">Botão lateral da caneta:
        <select class="campo" id="botao-caneta" style="width:auto">${[["borracha", "Borracha"], ["selecionar", "Laço / selecionar"], ["mao", "Mover a tela"], ["nada", "Nada"]].map(([v, n]) => `<option value="${v}" ${(Quadros.config.ler().botaoCaneta || "borracha") === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <p class="muito-suave">Toque com dois dedos desfaz; com três, refaz.</p>
    </div>
    ${ANDROID_APP ? "" : `
    <div class="config-bloco">
      <h3>Atalhos do teclado</h3>
      <p>Clique numa tecla e aperte a nova. Se ela já for de outra ação, as duas trocam.</p>
      <div class="config-atalhos" id="atalhos-quadro"></div>
      <div class="linha-botoes"><button class="botao fantasma" id="atalhos-padrao">Voltar ao padrão</button></div>
    </div>`}
    <p class="muito-suave" style="margin:10px 0 0;font-size:12px">Nissin Whiteboard ${VERSAO}</p>
    <div class="rodape-modal"><button class="botao primario" id="fechar">Fechar</button></div>`, { largo: true });
  $("#fechar", m).onclick = fecharModal;
  $$("#tema-quadros [data-tema]", m).forEach((b) => (b.onclick = () => {
    Quadros.config.definir("tema", b.dataset.tema);
    $$("#tema-quadros [data-tema]", m).forEach((x) => x.classList.toggle("primario", x === b));
    aplicarTema();
  }));
  $("#pdf-preto", m).onchange = (e) => Quadros.config.definir("pdfPreto", e.target.checked);
  $("#caneta-pressao", m).onchange = (e) => Quadros.config.definir("pressao", e.target.checked);
  $("#botao-caneta", m).onchange = (e) => Quadros.config.definir("botaoCaneta", e.target.value);
  if (!ANDROID_APP) {
    desenharAtalhosQuadro(m);
    $("#atalhos-padrao", m).onclick = () => {
      Quadros.atalhos.restaurar();
      desenharAtalhosQuadro(m);
      avisar("Atalhos voltaram ao padrão");
    };
  }
}

/** Lista de atalhos do quadro em Configurações; um clique grava a próxima tecla apertada. */
function desenharAtalhosQuadro(m) {
  const caixa = $("#atalhos-quadro", m);
  caixa.innerHTML = Quadros.atalhos.lista().map((a) =>
    `<span>${esc(a.nome)}</span><button class="botao tecla-atalho" data-acao-tecla="${a.id}" title="Padrão: ${esc(a.padrao)}">${esc(a.tecla)}</button>`).join("");
  $$("[data-acao-tecla]", caixa).forEach((b) => (b.onclick = () => {
    if (b.classList.contains("gravando")) return;
    $$(".gravando", caixa).forEach((x) => x.click && x.dispatchEvent(new Event("cancelar")));
    const antes = b.textContent;
    b.classList.add("gravando");
    b.textContent = "Aperte…";
    const fim = () => {
      window.removeEventListener("keydown", tecla, true);
      b.removeEventListener("cancelar", fim);
      b.classList.remove("gravando");
    };
    const tecla = (e) => {
      if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      fim();
      if (e.key === "Escape") { b.textContent = antes; return; }
      try {
        const outra = Quadros.atalhos.definir(b.dataset.acaoTecla, e.key);
        if (outra) avisar(`Trocou com "${outra.nome}", que agora usa ${outra.tecla}`);
      } catch (erro) {
        avisar(erro.message, true);
      }
      desenharAtalhosQuadro(m);
    };
    b.addEventListener("cancelar", () => { b.textContent = antes; fim(); });
    window.addEventListener("keydown", tecla, true);
  }));
}

// ---------------------------------------------------------------- importar do Controle de Estudos
async function modalImportarControle() {
  let lista;
  try {
    lista = await invoke("controle_listar");
  } catch (e) {
    avisar(String(e), true);
    return;
  }
  if (!lista.length) {
    abrirModal(`<h2>Importar do Controle de Estudos</h2>
      <p class="subtitulo">Nenhum quadro do Controle de Estudos foi encontrado neste computador.</p>
      <div class="rodape-modal"><button class="botao primario" id="fechar">Fechar</button></div>`);
    $("#fechar").onclick = fecharModal;
    return;
  }
  const m = abrirModal(`
    <h2>Importar do Controle de Estudos</h2>
    <p class="subtitulo">Os quadros escolhidos são copiados para o Nissin Whiteboard, com os PDFs e imagens. Nada muda no Controle de Estudos.</p>
    <div class="nw-importar">${lista.map((q, i) => `
      <label class="nw-importar-item">
        <input type="checkbox" data-i="${i}" ${q.importado ? "" : "checked"}>
        <span class="nw-importar-mini">${q.miniatura ? `<img src="${q.miniatura}" alt="">` : ""}</span>
        <span class="nw-importar-txt"><strong>${esc(q.nome)}</strong>
          <span class="muito-suave">${q.importado ? "Já importado antes" : "Editado em " + esc(q.atualizado.slice(0, 10).split("-").reverse().join("/"))}</span></span>
      </label>`).join("")}
    </div>
    <div class="rodape-modal">
      <button class="botao fantasma" id="cancelar">Cancelar</button>
      <button class="botao primario" id="importar">Importar</button>
    </div>`, { largo: true });
  $("#cancelar", m).onclick = fecharModal;
  $("#importar", m).onclick = async () => {
    const chaves = $$("input[data-i]:checked", m).map((c) => lista[Number(c.dataset.i)].chave);
    if (!chaves.length) { avisar("Marque pelo menos um quadro.", true); return; }
    $("#importar", m).disabled = true;
    try {
      const n = await invoke("controle_importar", { chaves });
      fecharModal();
      avisar(n === 1 ? "1 quadro importado" : `${n} quadros importados`);
      Quadros.desenhar($("#pagina"), true);
    } catch (e) {
      $("#importar", m).disabled = false;
      avisar(String(e), true);
    }
  };
}

// ---------------------------------------------------------------- início
$("#botao-config").onclick = modalConfig;
$("#botao-tema").onclick = alternarTema;
if (ANDROID_APP) {
  document.documentElement.classList.add("android");
  $("#botao-controle").remove();
} else {
  $("#botao-controle").onclick = modalImportarControle;
}
preencherIcones();
aplicarTema();
Quadros.desenhar($("#pagina"), true);
