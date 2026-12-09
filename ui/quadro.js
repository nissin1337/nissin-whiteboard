"use strict";
// ======================================================================
// Nissin Whiteboard: lista de quadros e o quadro branco em páginas A4.
// Usa os utilitários de app.js ($, esc, invoke, avisar, abrirModal...) só
// dentro das funções, porque este arquivo é carregado antes dele.
// ======================================================================
const Quadros = (() => {
  const F = window.Formas;
  const URL_ARQ = "http://quadro.localhost";
  const ANDROID = /Android/i.test(navigator.userAgent);

  // ---------------------------------------------------------------- ícones
  const IC = {
    selecionar: '<path d="M5 3l14 8-6.2 1.8L11 19z"/>',
    caneta: '<path d="M4 20l1.2-4.8L16 4.4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z"/><path d="M14 6.5l3.5 3.5"/>',
    marca: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    borracha: '<path d="M8.5 20H20"/><path d="M4.6 14.6 13.4 5.8a2 2 0 0 1 2.8 0l3.4 3.4a2 2 0 0 1 0 2.8L11.8 20H8.6l-4-4a1 1 0 0 1 0-1.4z"/><path d="m9 10.5 5.5 5.5"/>',
    laser: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    formas: '<rect x="3" y="11" width="9" height="9" rx="1.5"/><circle cx="16.5" cy="7.5" r="4.5"/>',
    texto: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    nota: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6"/>',
    conector: '<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7 16 17 8"/>',
    mao: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7l-2.6-4a1.5 1.5 0 0 1 2.5-1.7L8 15"/>',
    inserir: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    desfazer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    refazer: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    voltar: '<path d="m15 6-6 6 6 6"/>',
    exportar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    cenas: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    fundo: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17v.01"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    caderno: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M5 17a2 2 0 0 1 2-2h12M9 7h6M9 10h4"/>',
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    simulado: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    gabarito: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
    travar: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    destravar: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    frente: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>',
    tras: '<rect x="4" y="4" width="11" height="11" rx="2"/><path d="M19 9v9a1 1 0 0 1-1 1H9"/>',
    lixo: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    preencher: '<path d="m5 13 7-7 6 6-7 7z"/><path d="M5 13h13"/><path d="M20 15s1.5 1.8 1.5 3a1.5 1.5 0 0 1-3 0c0-1.2 1.5-3 1.5-3z"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    menu: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    menos: '<path d="M5 12h14"/>',
    lapis: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    pagMais: '<path d="M6 3h9l4 4v14H6z"/><path d="M12.5 10.5v6M9.5 13.5h6"/>',
    pagMenos: '<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 13.5h6"/>',
    barras: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M8 15h13"/>',
    regular: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path d="M12 8v8M8.5 10l7 4M8.5 14l7-4" stroke-dasharray="1.5 2"/>',
    fundoPreto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
    relogio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>',
    pausa: '<path d="M9 5v14M15 5v14"/>',
    tocar: '<path d="M7 4.5v15l12-7.5z"/>',
    olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/>',
    marcador: '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M12 7v5M9.5 9.5h5"/>',
    ir: '<path d="M5 12h12M13 7l5 5-5 5"/>',
    fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
    pagAnt: '<path d="m6 15 6-6 6 6"/>',
    pagProx: '<path d="m6 9 6 6 6-6"/>',
    apresentar: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M10 8.5v4l3.5-2z"/>',
    sincronizar: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>',
    vazio: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21l4-4 4 4M7 10l3 3 3-2 4 3"/>',
  };
  const svg = (nome, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra}>${IC[nome] || ""}</svg>`;

  // ------------------------------------------------------------ constantes
  const CORES = [
    { c: "auto", n: "Tinta (preto no fundo claro, branco no escuro)" },
    { c: "#13315c", n: "Azul-marinho" },
    { c: "#2563eb", n: "Azul" },
    { c: "#dc2626", n: "Vermelho" },
    { c: "#16a34a", n: "Verde" },
    { c: "#d4a537", n: "Dourado" },
    { c: "#7c3aed", n: "Roxo" },
    { c: "#ea580c", n: "Laranja" },
    { c: "#64748b", n: "Cinza" },
  ];
  const CORES_MARCA = ["#facc15", "#4ade80", "#f472b6", "#60a5fa", "#fb923c", "#c084fc"];
  const CORES_NOTA = ["#fde68a", "#fbcfe8", "#bfdbfe", "#bbf7d0", "#fed7aa", "#ddd6fe"];
  const LARGURAS = { caneta: [1.5, 3, 5, 9], marca: [12, 20, 32], borracha: [10, 22, 44], forma: [1.5, 3, 5, 9] };
  const FERRAMENTAS = [
    { id: "selecionar", nome: "Selecionar", tecla: "V" },
    { id: "mao", nome: "Mover a tela", tecla: "M" },
    { id: "caneta", nome: "Caneta", tecla: "P" },
    { id: "marca", nome: "Marca-texto", tecla: "H" },
    { id: "borracha", nome: "Borracha", tecla: "E" },
    { id: "laser", nome: "Caneta laser", tecla: "L" },
    { id: "formas", nome: "Formas", tecla: "S" },
    { id: "texto", nome: "Texto", tecla: "T" },
    { id: "nota", nome: "Nota adesiva", tecla: "N" },
    { id: "conector", nome: "Conector", tecla: "C" },
  ];
  // Atalhos de uma tecla que dá para trocar em Configurações.
  const ACOES_TECLA = [
    { id: "selecionar", nome: "Selecionar", padrao: "v" },
    { id: "mao", nome: "Mover a tela", padrao: "m" },
    { id: "caneta", nome: "Caneta", padrao: "p" },
    { id: "marca", nome: "Marca-texto", padrao: "h" },
    { id: "borracha", nome: "Borracha", padrao: "e" },
    { id: "laser", nome: "Caneta laser", padrao: "l" },
    { id: "formas", nome: "Formas", padrao: "s" },
    { id: "texto", nome: "Texto", padrao: "t" },
    { id: "nota", nome: "Nota adesiva", padrao: "n" },
    { id: "conector", nome: "Conector", padrao: "c" },
    { id: "estilo", nome: "Linha contínua / tracejada / pontilhada", padrao: "d" },
    { id: "inserir", nome: "Inserir PDF ou imagem", padrao: "i" },
  ];
  // Teclas que já têm outra função fixa no quadro (cores, zoom, ajuda, ordem...).
  const TECLA_VALIDA = /^[\p{L}0,.;\/'\\`]$/u;
  const teclaLivre = (k) => TECLA_VALIDA.test(k);
  const atalhos = (() => {
    let salvo = {};
    try { salvo = JSON.parse(localStorage.getItem("quadro.atalhos") || "{}"); } catch { /* usa o padrão */ }
    const r = {};
    const usadas = new Set();
    for (const a of ACOES_TECLA) {
      const k = typeof salvo[a.id] === "string" ? salvo[a.id].toLowerCase() : "";
      r[a.id] = teclaLivre(k) && !usadas.has(k) ? k : a.padrao;
      usadas.add(r[a.id]);
    }
    // Se o padrão de alguma ação colidir com uma tecla salva de outra, volta tudo ao padrão.
    if (usadas.size !== ACOES_TECLA.length) for (const a of ACOES_TECLA) r[a.id] = a.padrao;
    return r;
  })();
  const gravarAtalhos = () => localStorage.setItem("quadro.atalhos", JSON.stringify(atalhos));
  const nomeTecla = (k) => (k || "").toUpperCase();
  const teclaDe = (id) => nomeTecla(atalhos[id]);

  // Configurações gerais dos quadros (tema claro/escuro e fundo preto dos PDFs).
  const config = Object.assign(
    { tema: "escuro", pdfPreto: true, pressao: false },
    (() => {
      try { return JSON.parse(localStorage.getItem("quadro.config") || "{}"); } catch { return {}; }
    })()
  );
  const gravarConfig = () => localStorage.setItem("quadro.config", JSON.stringify(config));

  const ZOOM_MIN = 0.15, ZOOM_MAX = 8;
  // Páginas A4 em pé (em px de tela a 100%, igual às páginas de PDF), uma embaixo da outra.
  const PAG_W = 794, PAG_H = 1123, PAG_VAO = 28, PAG_PASSO = PAG_H + PAG_VAO;
  const FONTE = '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
  const ESPERA_FORMA = 900; // ms parado no fim do traço para virar forma
  // Laser: os traços ficam inteiros enquanto você desenha e somem juntos
  // LASER_ESPERA ms depois de levantar a caneta (esmaecendo em LASER_SUMIR ms).
  const LASER_ESPERA = 1200, LASER_SUMIR = 400;

  // ---------------------------------------------------------------- estado
  const lista = { itens: null, busca: "" };
  let ed = null; // editor aberto
  let ouvindoArquivos = false;

  /** Preferências das ferramentas (lembradas entre quadros). */
  const pref = Object.assign(
    {
      caneta: { cor: "auto", larg: 3, estilo: "continuo" },
      marca: { cor: "#facc15", larg: 20 },
      borracha: { modo: "parcial", larg: 22 },
      texto: { cor: "auto", tam: 28 },
      nota: { cor: "#fde68a" },
      conector: { cor: "auto", larg: 2.5 },
      formas: { item: "retangulo", larg: 3, cor: "auto", estilo: "continuo" },
      reconhecer: "segurar", // segurar | soltar | nao
      // Tamanhos prontos da barra (cada um pode ser ajustado clicando de novo nele).
      tamanhos: { caneta: [1.5, 3, 5, 9], marca: [12, 20, 32], formas: [1.5, 3, 5, 9], borracha: [10, 22, 44] },
    },
    (() => {
      try { return JSON.parse(localStorage.getItem("quadro.pref") || "{}"); } catch { return {}; }
    })()
  );
  pref.tamanhos = { caneta: [1.5, 3, 5, 9], marca: [12, 20, 32], formas: [1.5, 3, 5, 9], borracha: [10, 22, 44], ...(pref.tamanhos || {}) };
  const gravarPref = () => localStorage.setItem("quadro.pref", JSON.stringify(pref));

  // ------------------------------------------------------------ utilitários
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const escuro = () => ed && ed.doc.fundo.tema === "escuro";
  const tinta = () => (escuro() ? "#eef2f8" : "#1b1e2a");
  const cor = (c) => (c === "auto" || !c ? tinta() : c);
  const medidor = document.createElement("canvas").getContext("2d");
  const fonte = (tam, peso = 400) => `${peso} ${tam}px ${FONTE}`;
  const xyDe = (pts) => { const o = []; for (let i = 0; i < pts.length; i += 3) o.push(pts[i], pts[i + 1]); return o; };
  const unir = (a, b) => {
    if (!a) return b;
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
  };
  const cruzam = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;

  // Estilo da linha: contínuo, tracejado ou pontilhado.
  const ESTILOS = ["continuo", "tracejado", "pontilhado"];
  const NOMES_ESTILO = { continuo: "Contínuo", tracejado: "Tracejado", pontilhado: "Pontilhado" };
  const proximoEstilo = (e) => ESTILOS[(ESTILOS.indexOf(e || "continuo") + 1) % ESTILOS.length];
  function tracos(estilo, larg) {
    if (estilo === "tracejado") return [larg * 3 + 2, larg * 2 + 3];
    if (estilo === "pontilhado") return [0.1, larg * 2.2 + 1.5];
    return [];
  }
  const comEstilo = (obj, estilo) => {
    const o = { ...obj };
    if (estilo && estilo !== "continuo") o.estilo = estilo;
    else delete o.estilo;
    return o;
  };
  const SVG_ESTILO = {
    continuo: '<path d="M4 12h16"/>',
    tracejado: '<path d="M3 12h4M10 12h4M17 12h4"/>',
    pontilhado: '<path d="M4 12h.01M9 12h.01M14 12h.01M19 12h.01" stroke-width="3"/>',
  };
  const iconeEstilo = (e) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${SVG_ESTILO[e || "continuo"]}</svg>`;

  // Caches por elemento (os elementos são imutáveis: mudar = criar outro objeto).
  const CACHE = new WeakMap();
  function cache(el) {
    let c = CACHE.get(el);
    if (!c) CACHE.set(el, (c = {}));
    return c;
  }

  // ======================================================================
  // Geometria dos elementos
  // ======================================================================
  function partesDe(el) {
    const c = cache(el);
    return c.partes || (c.partes = F.partes(el.g, el.larg));
  }

  /** Quebra o texto em linhas que cabem em `largura` (0 = sem quebra). */
  function linhas(txt, tam, largura, peso = 400) {
    medidor.font = fonte(tam, peso);
    const out = [];
    for (const par of String(txt || "").split("\n")) {
      if (!largura) { out.push(par); continue; }
      let atual = "";
      for (const palavra of par.split(/(\s+)/)) {
        const tentativa = atual + palavra;
        if (atual && medidor.measureText(tentativa).width > largura) {
          out.push(atual.trimEnd());
          atual = palavra.trimStart();
        } else {
          atual = tentativa;
        }
      }
      out.push(atual);
    }
    return out;
  }

  function caixa(el) {
    if (el.t === "conector") {
      const p = pontasConector(el);
      if (!p) return { x: 0, y: 0, w: 0, h: 0 };
      return { x: Math.min(p[0], p[2]) - 8, y: Math.min(p[1], p[3]) - 8, w: Math.abs(p[2] - p[0]) + 16, h: Math.abs(p[3] - p[1]) + 16 };
    }
    const c = cache(el);
    if (c.caixa) return c.caixa;
    let b;
    switch (el.t) {
      case "traco": {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = 0; i < el.pts.length; i += 3) {
          const x = el.pts[i], y = el.pts[i + 1];
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        const m = el.larg * (el.pr ? 0.7 : 0.5);
        b = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
        break;
      }
      case "forma": {
        const k = F.caixaPartes(partesDe(el));
        const m = el.larg / 2 + 1;
        b = { x: k.x - m, y: k.y - m, w: k.w + 2 * m, h: k.h + 2 * m };
        break;
      }
      case "texto": {
        const ls = linhas(el.txt, el.tam, 0);
        medidor.font = fonte(el.tam);
        const w = Math.max(el.tam * 0.6, ...ls.map((l) => medidor.measureText(l).width));
        b = { x: el.x, y: el.y, w, h: ls.length * el.tam * 1.3 };
        break;
      }
      default:
        b = { x: el.x, y: el.y, w: el.w, h: el.h };
    }
    return (c.caixa = b);
  }

  function mapaIds() {
    if (ed.mapaEls !== ed.doc.els) {
      ed.mapa = new Map(ed.doc.els.map((e) => [e.id, e]));
      ed.mapaEls = ed.doc.els;
    }
    return ed.mapa;
  }

  /** Ponto onde a reta do centro de `b` até `alvo` sai da caixa. */
  function naBorda(b, alvo, folga) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const dx = alvo.x - cx, dy = alvo.y - cy;
    if (!dx && !dy) return { x: cx, y: cy };
    const s = Math.min(Math.abs(dx) > 1e-9 ? b.w / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-9 ? b.h / 2 / Math.abs(dy) : Infinity);
    const L = Math.hypot(dx, dy);
    return { x: cx + dx * s + (dx / L) * folga, y: cy + dy * s + (dy / L) * folga };
  }

  function pontasConector(el, mapa = mapaIds()) {
    const a = mapa.get(el.de), b = mapa.get(el.para);
    if (!a || !b) return null;
    const ba = caixa(a), bb = caixa(b);
    const ca = { x: ba.x + ba.w / 2, y: ba.y + ba.h / 2 }, cb = { x: bb.x + bb.w / 2, y: bb.y + bb.h / 2 };
    const p1 = naBorda(ba, cb, 6), p2 = naBorda(bb, ca, 6);
    return [p1.x, p1.y, p2.x, p2.y];
  }

  // ------------------------------------------------------------- caminhos
  /** Traço de largura fixa, suavizado com curvas pelos pontos médios. */
  function caminhoLinha(pts) {
    const p = new Path2D();
    const n = pts.length / 3;
    p.moveTo(pts[0], pts[1]);
    if (n < 3) {
      p.lineTo(pts[pts.length - 3], pts[pts.length - 2]);
      return p;
    }
    for (let i = 1; i < n - 1; i++) {
      const x = pts[i * 3], y = pts[i * 3 + 1];
      const nx = pts[i * 3 + 3], ny = pts[i * 3 + 4];
      p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    p.lineTo(pts[(n - 1) * 3], pts[(n - 1) * 3 + 1]);
    return p;
  }

  const raioPressao = (larg, p) => (larg / 2) * (0.3 + 1.05 * p);

  /** Traço com pressão: união de "cápsulas" entre pontos seguidos (todas no mesmo sentido). */
  function caminhoPressao(pts, larg) {
    const p = new Path2D();
    const n = pts.length / 3;
    if (n === 1) {
      p.arc(pts[0], pts[1], raioPressao(larg, pts[2]), 0, Math.PI * 2);
      return p;
    }
    for (let i = 0; i < n - 1; i++) {
      const x1 = pts[i * 3], y1 = pts[i * 3 + 1], r1 = raioPressao(larg, pts[i * 3 + 2]);
      const x2 = pts[i * 3 + 3], y2 = pts[i * 3 + 4], r2 = raioPressao(larg, pts[i * 3 + 5]);
      const a = Math.atan2(y2 - y1, x2 - x1);
      const nx = -Math.sin(a), ny = Math.cos(a);
      p.moveTo(x1 + nx * r1, y1 + ny * r1);
      p.lineTo(x2 + nx * r2, y2 + ny * r2);
      p.arc(x2, y2, r2, a + Math.PI / 2, a - Math.PI / 2, true);
      p.lineTo(x1 - nx * r1, y1 - ny * r1);
      p.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2, true);
      p.closePath();
    }
    return p;
  }

  function caminhoTraco(el) {
    const c = cache(el);
    if (!c.caminho) c.caminho = el.pr && !el.marca && !el.estilo ? caminhoPressao(el.pts, el.larg) : caminhoLinha(el.pts);
    return c.caminho;
  }

  function caminhoParte(parte) {
    const p = new Path2D();
    const pts = parte.pts;
    p.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
    if (parte.fechado) p.closePath();
    return p;
  }

  // ======================================================================
  // Desenho dos elementos
  // ======================================================================
  function desenharTextoEm(ctx, ls, x, y, tam, alinhar, corTexto, peso = 400) {
    ctx.font = fonte(tam, peso);
    ctx.fillStyle = corTexto;
    ctx.textBaseline = "top";
    ctx.textAlign = alinhar;
    ls.forEach((l, i) => ctx.fillText(l, x, y + i * tam * 1.3 + tam * 0.1));
    ctx.textAlign = "left";
  }

  function desenharEl(ctx, el, z) {
    if (ed && ed.editando && ed.editando.id === el.id && el.t !== "forma") return;
    switch (el.t) {
      case "traco": {
        const caminho = caminhoTraco(el);
        ctx.save();
        if (el.marca) {
          ctx.globalAlpha = escuro() ? 0.45 : 0.4;
          if (!escuro()) ctx.globalCompositeOperation = "multiply";
          ctx.strokeStyle = el.cor;
          ctx.lineWidth = el.larg;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke(caminho);
        } else if (el.pr && !el.estilo) {
          ctx.fillStyle = cor(el.cor);
          ctx.fill(caminho, "nonzero");
        } else {
          // Tracejado/pontilhado: largura fixa (o tracejado não funciona no traço com pressão).
          ctx.strokeStyle = cor(el.cor);
          ctx.lineWidth = el.larg;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.setLineDash(tracos(el.estilo, el.larg));
          ctx.stroke(caminho);
        }
        ctx.restore();
        break;
      }
      case "forma": {
        const ps = partesDe(el);
        const c = cache(el);
        if (!c.caminhos) c.caminhos = ps.map(caminhoParte);
        const k = cor(el.cor);
        ctx.save();
        if (el.preench) {
          const i = ps.findIndex((p) => p.fechado && !p.cheio);
          if (i >= 0) {
            ctx.fillStyle = k;
            ctx.globalAlpha = el.preench === 2 ? 1 : 0.18;
            ctx.fill(c.caminhos[i]);
            ctx.globalAlpha = 1;
          }
        }
        ctx.strokeStyle = k;
        ctx.fillStyle = k;
        ctx.lineWidth = el.larg;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ps.forEach((p, i) => {
          if (p.cheio) {
            ctx.setLineDash([]);
            ctx.fill(c.caminhos[i]);
            ctx.stroke(c.caminhos[i]);
            return;
          }
          ctx.setLineDash(p.trac ? [el.larg * 2.6 + 3, el.larg * 2.4 + 4] : tracos(el.estilo, el.larg));
          ctx.stroke(c.caminhos[i]);
        });
        ctx.restore();
        if (el.txt && !(ed && ed.editando && ed.editando.id === el.id)) {
          const b = caixa(el);
          const tam = el.tam || 22;
          const ls = linhas(el.txt, tam, b.w * 0.8, 500);
          const corTexto = el.preench === 2 ? (escuro() ? "#0b1a30" : "#ffffff") : k;
          desenharTextoEm(ctx, ls, b.x + b.w / 2, b.y + b.h / 2 - (ls.length * tam * 1.3) / 2, tam, "center", corTexto, 500);
        }
        break;
      }
      case "texto": {
        desenharTextoEm(ctx, linhas(el.txt, el.tam, 0), el.x, el.y, el.tam, "left", cor(el.cor));
        break;
      }
      case "nota": {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,.22)";
        ctx.shadowBlur = 14 * z;
        ctx.shadowOffsetY = 4 * z;
        ctx.fillStyle = el.cor;
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.w, el.h, 6);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(el.x, el.y, el.w, el.h);
        ctx.clip();
        const tam = el.tam || 20;
        desenharTextoEm(ctx, linhas(el.txt, tam, el.w - 28), el.x + 14, el.y + 14, tam, "left", "#1f2937");
        ctx.restore();
        break;
      }
      case "imagem": {
        const img = imagem(el.arq);
        if (el.pdf) {
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,.18)";
          ctx.shadowBlur = 10 * z;
          ctx.shadowOffsetY = 2 * z;
          ctx.fillStyle = el.escuro ? "#000000" : "#ffffff";
          ctx.fillRect(el.x, el.y, el.w, el.h);
          ctx.restore();
        }
        if (img.complete && img.naturalWidth) {
          if (el.escuro) {
            // Fundo preto: inverte o brilho e gira o matiz de volta, então as cores continuam as mesmas.
            ctx.save();
            ctx.filter = "invert(1) hue-rotate(180deg)";
            ctx.drawImage(img, el.x, el.y, el.w, el.h);
            ctx.restore();
          } else {
            ctx.drawImage(img, el.x, el.y, el.w, el.h);
          }
        } else if (!el.pdf) {
          ctx.fillStyle = escuro() ? "#1c2a40" : "#e9edf3";
          ctx.fillRect(el.x, el.y, el.w, el.h);
        }
        break;
      }
      case "conector": {
        const p = pontasConector(el);
        if (!p) break;
        const ps = F.partes({ k: "linha", pts: p, s: el.s ?? 1 }, el.larg);
        const k = cor(el.cor);
        ctx.save();
        ctx.strokeStyle = k;
        ctx.fillStyle = k;
        ctx.lineWidth = el.larg;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const parte of ps) {
          const c = caminhoParte(parte);
          if (parte.cheio) {
            ctx.setLineDash([]);
            ctx.fill(c);
          } else {
            ctx.setLineDash(tracos(el.estilo, el.larg));
          }
          ctx.stroke(c);
        }
        ctx.restore();
        break;
      }
    }
  }

  /** Imagens dos quadros, carregadas uma vez (com CORS, para exportar o quadro). */
  const IMAGENS = new Map();
  function imagem(arq, quadro = ed && ed.id) {
    const chave = `${quadro}/${arq}`;
    let img = IMAGENS.get(chave);
    if (!img) {
      img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => pedirBase();
      img.src = `${URL_ARQ}/${quadro}/${encodeURIComponent(arq)}`;
      IMAGENS.set(chave, img);
    }
    return img;
  }

  // ======================================================================
  // Câmera e coordenadas
  // ======================================================================
  const mundo = (sx, sy) => ({ x: sx / ed.cam.z + ed.cam.x, y: sy / ed.cam.z + ed.cam.y });
  const naTela = (wx, wy) => ({ x: (wx - ed.cam.x) * ed.cam.z, y: (wy - ed.cam.y) * ed.cam.z });

  function visivel() {
    const z = ed.cam.z;
    return { x: ed.cam.x, y: ed.cam.y, w: ed.w / z, h: ed.h / z };
  }

  function zoomEm(fator, sx = ed.w / 2, sy = ed.h / 2) {
    const p = mundo(sx, sy);
    ed.cam.z = limitar(ed.cam.z * fator, ZOOM_MIN, ZOOM_MAX);
    ed.cam.x = p.x - sx / ed.cam.z;
    ed.cam.y = p.y - sy / ed.cam.z;
    camMudou();
  }

  function definirZoom(z) {
    zoomEm(z / ed.cam.z);
  }

  function enquadrar(b, margem = 60) {
    if (!b || !b.w || !b.h) {
      ed.cam = { x: -ed.w / 2, y: -ed.h / 2, z: 1 };
      camMudou();
      return;
    }
    const z = limitar(Math.min((ed.w - 2 * margem) / b.w, (ed.h - 2 * margem) / b.h), ZOOM_MIN, 2);
    ed.cam = { z, x: b.x + b.w / 2 - ed.w / 2 / z, y: b.y + b.h / 2 - ed.h / 2 / z };
    camMudou();
  }

  const caixaDe = (els) => els.reduce((b, e) => unir(b, caixa(e)), null);

  /** Não deixa a tela sair das páginas: começa no topo, não passa da última página nem dos lados. */
  function prenderCamera() {
    const n = numPaginas(ed.doc.els, ed.doc.paginas);
    let x0 = 0, x1 = PAG_W;
    const b = caixaDe(ed.doc.els);
    if (b) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); } // conteúdo que sobra para os lados continua alcançável
    const y0 = 0, y1 = n * PAG_PASSO - PAG_VAO;
    const m = 40 / ed.cam.z, vw = ed.w / ed.cam.z, vh = ed.h / ed.cam.z;
    // Cabe tudo na largura: a folha fica no meio da tela (só desvia o mínimo para mostrar o que sobra dos lados).
    if (vw >= x1 - x0 + 2 * m) ed.cam.x = limitar(PAG_W / 2 - vw / 2, x1 + m - vw, x0 - m);
    else ed.cam.x = limitar(ed.cam.x, x0 - m, x1 + m - vw);
    if (vh >= y1 - y0 + 2 * m) ed.cam.y = y0 - m;
    else ed.cam.y = limitar(ed.cam.y, y0 - m, y1 + m - vh);
  }

  /** Vista inicial: topo da primeira página, ocupando bem a largura da tela. */
  function inicioPaginas() {
    // Celular: a página ocupa quase toda a largura; no PC e no tablet sobra espaço para as barras.
    const z = limitar((ed.w - (ed.w < 760 ? 84 : 220)) / PAG_W, 0.3, 1.4); // 84: sobra lugar para a barra de rolagem
    ed.cam = { z, x: PAG_W / 2 - ed.w / 2 / z, y: -40 / z };
  }

  /** Quadros antigos (infinitos): o conteúdo vai para a primeira página; PDFs encaixam nas páginas. */
  function converterParaPaginas(els) {
    if (!els.length) return els;
    const b = caixaDe(els);
    const pdf = els.filter((e) => e.pdf).sort((a, c) => a.y - c.y)[0];
    let dx, dy;
    if (pdf) {
      dx = (PAG_W - pdf.w) / 2 - pdf.x;
      dy = -pdf.y;
    } else {
      dx = (b.w <= PAG_W - 80 ? 40 : Math.max(0, (PAG_W - b.w) / 2)) - b.x;
      dy = 40 - b.y;
    }
    const topo = b.y + dy;
    if (topo < 0) dy += Math.ceil(-topo / PAG_PASSO) * PAG_PASSO;
    return els.map((e) => (e.t === "conector" ? e : moverEl(e, dx, dy)));
  }

  function camMudou() {
    prenderCamera();
    pedirBase();
    pedirSobre();
    posicionarContexto();
    const z = ed.raiz.querySelector("[data-zoom]");
    if (z) z.textContent = `${Math.round(ed.cam.z * 100)}%`;
    ed.camSuja = true;
    agendarSalvar(1500);
  }

  // ======================================================================
  // Quadro: desenho das camadas
  // ======================================================================
  function pedirBase() {
    if (!ed) return;
    ed.sujoBase = true;
    agendarQuadro();
  }
  function pedirSobre() {
    if (!ed) return;
    ed.sujoSobre = true;
    agendarQuadro();
  }
  function agendarQuadro() {
    if (ed.raf) return;
    ed.raf = requestAnimationFrame(() => {
      if (!ed) return;
      ed.raf = 0;
      if (ed.sujoBase) { ed.sujoBase = false; desenharBase(); }
      if (ed.sujoSobre || ed.laser.length) { ed.sujoSobre = false; desenharSobre(); }
      if (ed.laser.length) agendarQuadro();
    });
  }

  function corFundo(tema) {
    return tema === "escuro" ? "#0d1a2d" : "#fcfcfa";
  }

  /** Quantas páginas o quadro tem: as criadas pelo botão (ou pelo PDF), e sempre até a última com conteúdo. */
  function numPaginas(els, criadas) {
    let fim = -Infinity;
    for (const el of els) {
      const b = caixa(el);
      if (b.w || b.h) fim = Math.max(fim, b.y + b.h);
    }
    const ultima = fim === -Infinity ? -1 : Math.floor(Math.max(0, fim - 1) / PAG_PASSO);
    return Math.max(1, criadas || 1, ultima + 1);
  }

  /** Página de um elemento: a que contém o centro dele. */
  function paginaDe(el) {
    const b = caixa(el);
    return Math.floor((b.y + b.h / 2) / PAG_PASSO);
  }
  function paginaTemConteudo(i) {
    return ed.doc.els.some((el) => paginaDe(el) === i);
  }
  /** Página que está no meio da tela. */
  function paginaAtual() {
    const n = numPaginas(ed.doc.els, ed.doc.paginas);
    return limitar(Math.floor((ed.cam.y + ed.h / 2 / ed.cam.z) / PAG_PASSO), 0, n - 1);
  }
  function irParaPagina(i) {
    ed.cam.y = i * PAG_PASSO - 40 / ed.cam.z;
    camMudou();
  }

  // ----------------------------------------------------------------------
  // Barra de rolagem das páginas (lado direito): mostra onde a tela está e
  // arrastar o cursor percorre as páginas rápido.
  // ----------------------------------------------------------------------
  const ROL_MIN = 34; // altura mínima do cursor, em px (fácil de pegar com o dedo)

  /** Faixa vertical que a tela percorre, em coordenadas do quadro. */
  function faixaRolagem() {
    const n = numPaginas(ed.doc.els, ed.doc.paginas);
    const m = 40 / ed.cam.z, vh = ed.h / ed.cam.z;
    const y0 = -m, total = n * PAG_PASSO - PAG_VAO + 2 * m;
    return { n, y0, total, vh };
  }

  /** Posição e tamanho do cursor na trilha, em px. */
  function medidasCursor(f, H) {
    let alto = Math.min(H, (H * f.vh) / f.total);
    let topo = (H * (ed.cam.y - f.y0)) / f.total;
    if (alto < ROL_MIN) { topo += alto / 2 - ROL_MIN / 2; alto = ROL_MIN; }
    return { topo: limitar(topo, 0, H - alto), alto };
  }

  function atualizarRolagem(forcar) {
    const r = ed.raiz.querySelector("[data-rolagem]");
    if (!r) return;
    const trilho = r.querySelector(".qd-rol-trilho"), H = trilho.clientHeight;
    if (!H) return;
    const f = faixaRolagem();
    // Marcas entre as páginas (só refaz quando o número de páginas ou a altura mudam).
    const marc = ed.doc.marcadores || [];
    const chave = `${f.n}|${H}|${Math.round(f.y0)}|${marc.join(",")}`;
    if (forcar) r.dataset.chave = "";
    if (r.dataset.chave !== chave) {
      r.dataset.chave = chave;
      const marcas = r.querySelector(".qd-rol-marcas");
      let html = "";
      if (f.n <= 120) {
        for (let i = 1; i < f.n; i++) {
          const y = ((i * PAG_PASSO - PAG_VAO / 2 - f.y0) / f.total) * H;
          html += `<i style="top:${y.toFixed(1)}px"></i>`;
        }
      }
      for (const p of marc) {
        if (p >= f.n) continue;
        const y = ((p * PAG_PASSO + PAG_H / 2 - f.y0) / f.total) * H;
        html += `<b class="qd-rol-marcador" style="top:${y.toFixed(1)}px" title="Página ${p + 1} marcada"></b>`;
      }
      marcas.innerHTML = html;
    }
    const c = medidasCursor(f, H);
    const cursor = r.querySelector(".qd-rol-cursor");
    cursor.style.top = `${c.topo}px`;
    cursor.style.height = `${c.alto}px`;
    r.querySelector(".qd-rol-num").textContent = `${paginaAtual() + 1}/${f.n}`;
    r.classList.toggle("cabe-tudo", f.vh >= f.total);
    // No celular o número da página aparece só enquanto a tela anda (para não cobrir a página).
    if (ANDROID && ed.rolY !== ed.cam.y) {
      if (ed.rolY !== undefined) {
        r.classList.add("mostrando");
        clearTimeout(ed.timerRol);
        ed.timerRol = setTimeout(() => r.classList.remove("mostrando"), 1200);
      }
      ed.rolY = ed.cam.y;
    }
  }

  function ligarRolagem() {
    const r = ed.raiz.querySelector("[data-rolagem]");
    const trilho = r.querySelector(".qd-rol-trilho");
    let arraste = null;
    // Leva o cursor para que o topo dele fique em `topo` (px da trilha).
    const moverPara = (topo) => {
      const H = trilho.clientHeight, f = faixaRolagem(), c = medidasCursor(f, H);
      // O centro do cursor na trilha corresponde ao centro da tela no quadro.
      const centro = limitar(topo + c.alto / 2, 0, H);
      ed.cam.y = f.y0 + (centro / H) * f.total - f.vh / 2;
      camMudou();
    };
    r.addEventListener("pointerdown", (e) => {
      if (!ed || e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      const t = trilho.getBoundingClientRect();
      const c = medidasCursor(faixaRolagem(), t.height);
      const y = e.clientY - t.top;
      // Clicou fora do cursor: pula para lá e continua arrastando de onde clicou.
      const pegou = y >= c.topo && y <= c.topo + c.alto ? y - c.topo : c.alto / 2;
      arraste = { id: e.pointerId, pegou };
      r.setPointerCapture(e.pointerId);
      r.classList.add("arrastando");
      moverPara(y - pegou);
    });
    r.addEventListener("pointermove", (e) => {
      if (!ed || !arraste || e.pointerId !== arraste.id) return;
      const t = trilho.getBoundingClientRect();
      moverPara(e.clientY - t.top - arraste.pegou);
    });
    const soltar = (e) => {
      if (!arraste || e.pointerId !== arraste.id) return;
      arraste = null;
      r.classList.remove("arrastando");
    };
    r.addEventListener("pointerup", soltar);
    r.addEventListener("pointercancel", soltar);
    r.addEventListener("lostpointercapture", soltar);
    // A roda do mouse em cima da barra rola o quadro normalmente.
    r.addEventListener("wheel", (e) => {
      if (!ed) return;
      e.preventDefault();
      const fator = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ed.h : 1;
      ed.cam.y += (e.deltaY * fator) / ed.cam.z;
      camMudou();
    }, { passive: false });
    r.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ----------------------------------------------------------------------
  // Barra de rolagem horizontal (embaixo): aparece quando a página não cabe
  // na largura (zoom) e leva a tela para os lados.
  // ----------------------------------------------------------------------
  /** Faixa horizontal que a tela percorre (a mesma de prenderCamera). */
  function faixaRolagemH() {
    let x0 = 0, x1 = PAG_W;
    const b = caixaDe(ed.doc.els);
    if (b) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); }
    const m = 40 / ed.cam.z, vw = ed.w / ed.cam.z;
    return { x0: x0 - m, total: x1 - x0 + 2 * m, vw };
  }

  function medidasCursorH(f, W) {
    let larg = Math.min(W, (W * f.vw) / f.total);
    let esq = (W * (ed.cam.x - f.x0)) / f.total;
    if (larg < ROL_MIN) { esq += larg / 2 - ROL_MIN / 2; larg = ROL_MIN; }
    return { esq: limitar(esq, 0, W - larg), larg };
  }

  function atualizarRolagemH() {
    const r = ed && ed.raiz.querySelector("[data-rolagem-h]");
    if (!r) return;
    const f = faixaRolagemH();
    const cabe = f.vw >= f.total - 0.5;
    r.classList.toggle("cabe-tudo", cabe);
    ed.raiz.classList.toggle("com-rolagem-h", !cabe);
    if (cabe) return;
    const trilho = r.querySelector(".qd-rolh-trilho"), W = trilho.clientWidth;
    if (!W) return;
    const c = medidasCursorH(f, W);
    const cursor = r.querySelector(".qd-rolh-cursor");
    cursor.style.left = `${c.esq}px`;
    cursor.style.width = `${c.larg}px`;
  }

  function ligarRolagemH() {
    const r = ed.raiz.querySelector("[data-rolagem-h]");
    if (!r) return;
    const trilho = r.querySelector(".qd-rolh-trilho");
    let arraste = null;
    const moverPara = (esq) => {
      const W = trilho.clientWidth, f = faixaRolagemH(), c = medidasCursorH(f, W);
      const centro = limitar(esq + c.larg / 2, 0, W);
      ed.cam.x = f.x0 + (centro / W) * f.total - f.vw / 2;
      camMudou();
    };
    r.addEventListener("pointerdown", (e) => {
      if (!ed || e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      const t = trilho.getBoundingClientRect();
      const c = medidasCursorH(faixaRolagemH(), t.width);
      const x = e.clientX - t.left;
      const pegou = x >= c.esq && x <= c.esq + c.larg ? x - c.esq : c.larg / 2;
      arraste = { id: e.pointerId, pegou };
      r.setPointerCapture(e.pointerId);
      r.classList.add("arrastando");
      moverPara(x - pegou);
    });
    r.addEventListener("pointermove", (e) => {
      if (!ed || !arraste || e.pointerId !== arraste.id) return;
      moverPara(e.clientX - trilho.getBoundingClientRect().left - arraste.pegou);
    });
    const soltar = (e) => {
      if (!arraste || e.pointerId !== arraste.id) return;
      arraste = null;
      r.classList.remove("arrastando");
    };
    r.addEventListener("pointerup", soltar);
    r.addEventListener("pointercancel", soltar);
    r.addEventListener("lostpointercapture", soltar);
    // A roda do mouse em cima da barra anda para os lados.
    r.addEventListener("wheel", (e) => {
      if (!ed) return;
      e.preventDefault();
      const fator = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ed.w : 1;
      ed.cam.x += ((e.deltaX || e.deltaY) * fator) / ed.cam.z;
      camMudou();
    }, { passive: false });
    r.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /** Nova página em branco depois da que está na tela; as de baixo descem. */
  function adicionarPagina() {
    const n = numPaginas(ed.doc.els, ed.doc.paginas), p = paginaAtual();
    const novos = ed.doc.els.map((el) => (paginaDe(el) > p ? moverEl(el, 0, PAG_PASSO) : el));
    deslocarModelos(p, 1);
    aplicar(novos, n + 1);
    irParaPagina(p + 1);
    avisar(`Página ${p + 2} adicionada`);
  }

  /** Apaga a página que está na tela, com o que estiver nela; as de baixo sobem. */
  function apagarPagina() {
    const n = numPaginas(ed.doc.els, ed.doc.paginas), p = paginaAtual();
    if (n === 1 && !ed.doc.els.length) {
      avisar("O quadro precisa de pelo menos uma página");
      return;
    }
    const novos = [];
    for (const el of ed.doc.els) {
      const pg = paginaDe(el);
      if (pg === p) continue;
      novos.push(pg > p ? moverEl(el, 0, -PAG_PASSO) : el);
    }
    if (n > 1) deslocarModelos(p, -1);
    aplicar(novos, Math.max(1, n - 1));
    irParaPagina(Math.min(p, Math.max(1, n - 1) - 1));
    const desfaz = ANDROID ? "o botão desfazer volta" : "Ctrl+Z desfaz";
    avisar(n === 1 ? `Página limpa (${desfaz})` : `Página ${p + 1} apagada (${desfaz})`);
  }

  /** Mesa (fora das páginas) e as páginas com o padrão do fundo. */
  function desenharFundo(ctx, w, h, cam, fundo, nPag) {
    const escuroF = fundo.tema === "escuro";
    ctx.fillStyle = escuroF ? "#060d18" : "#dfe3ea";
    ctx.fillRect(0, 0, w, h);
    const z = cam.z;
    for (let i = 0; i < nPag; i++) {
      const x = (0 - cam.x) * z, y = (i * PAG_PASSO - cam.y) * z, pw = PAG_W * z, ph = PAG_H * z;
      if (y > h || y + ph < 0 || x > w || x + pw < 0) continue;
      ctx.fillStyle = escuroF ? "rgba(0,0,0,.45)" : "rgba(20,30,50,.14)";
      ctx.fillRect(x + 2, y + 3, pw, ph);
      ctx.fillStyle = corFundo(fundo.tema);
      ctx.fillRect(x, y, pw, ph);
      const modelo = (fundo.modelos && fundo.modelos[i]) || "";
      const padrao = modelo === "cornell" ? "pautado" : modelo === "mapa" ? "liso" : modelo || fundo.padrao;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, pw, ph);
      ctx.clip();
      desenharPadrao(ctx, w, h, cam, padrao === fundo.padrao ? fundo : { ...fundo, padrao });
      if (modelo === "cornell" || modelo === "mapa") desenharExtrasModelo(ctx, modelo, x, y, pw, ph, z, escuroF);
      ctx.restore();
      ctx.strokeStyle = escuroF ? "rgba(148,170,205,.14)" : "rgba(30,50,90,.12)";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(pw), Math.round(ph));
      if (nPag > 1 && z > 0.25) {
        ctx.fillStyle = escuroF ? "rgba(148,170,205,.45)" : "rgba(30,50,90,.4)";
        ctx.font = `600 ${Math.round(limitar(11 * z, 9, 13))}px ${FONTE}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${i + 1} / ${nPag}`, x + pw / 2, y + ph - 8 * z);
        ctx.textAlign = "start";
        ctx.textBaseline = "alphabetic";
      }
    }
  }

  function desenharPadrao(ctx, w, h, cam, fundo) {
    if (fundo.padrao === "liso") return;
    const esc = fundo.tema === "escuro";
    const base = fundo.padrao === "pautado" ? 32 : 24;
    let passo = base * cam.z;
    while (passo < 10) passo *= 4;
    const ox = (((-cam.x * cam.z) % passo) + passo) % passo;
    const oy = (((-cam.y * cam.z) % passo) + passo) % passo;
    if (fundo.padrao === "pontos") {
      ctx.fillStyle = esc ? "rgba(148,170,205,.28)" : "rgba(30,50,90,.2)";
      const r = limitar(1.1 * Math.sqrt(cam.z), 0.8, 1.8);
      for (let x = ox; x < w; x += passo) for (let y = oy; y < h; y += passo) ctx.fillRect(x - r / 2, y - r / 2, r, r);
      return;
    }
    ctx.strokeStyle = esc ? "rgba(148,170,205,.13)" : "rgba(30,60,110,.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (fundo.padrao === "quadriculado") for (let x = ox; x < w; x += passo) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = oy; y < h; y += passo) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke();
  }

  function desenharBase() {
    const ctx = ed.ctxBase, dpr = ed.dpr, { x, y, z } = ed.cam;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenharFundo(ctx, ed.w, ed.h, ed.cam, ed.doc.fundo, numPaginas(ed.doc.els, ed.doc.paginas));
    atualizarRolagem();
    atualizarRolagemH();
    ctx.setTransform(dpr * z, 0, 0, dpr * z, -x * z * dpr, -y * z * dpr);
    const v = visivel();
    const ocultos = ed.g && ed.g.ocultos;
    for (const el of ed.doc.els) {
      if (ocultos && ocultos.has(el.id)) continue;
      if (!cruzam(caixa(el), v)) continue;
      desenharEl(ctx, el, z);
    }
  }

  function desenharSobre() {
    const ctx = ed.ctxSobre, dpr = ed.dpr, { x, y, z } = ed.cam;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ed.w, ed.h);
    const g = ed.g;
    const noMundo = () => ctx.setTransform(dpr * z, 0, 0, dpr * z, -x * z * dpr, -y * z * dpr);
    const naTelaCtx = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (g && g.tipo === "traco") {
      noMundo();
      if (g.forma) {
        desenharEl(ctx, comEstilo({ id: "_", t: "forma", g: g.forma, cor: g.cor, larg: g.larg }, g.estilo), z);
      } else if (g.pts.length) {
        desenharEl(ctx, comEstilo({ id: "_", t: "traco", pts: g.pts, cor: g.cor, larg: g.larg, pr: g.pr, marca: g.marca }, g.estilo), z);
      }
    }
    if (g && g.tipo === "forma" && g.x1 !== undefined) {
      noMundo();
      desenharEl(ctx, comEstilo({ id: "_", t: "forma", g: gerarArrasto(g), cor: pref.formas.cor, larg: pref.formas.larg }, pref.formas.estilo), z);
    }
    if (g && g.tipo === "conector") {
      noMundo();
      const de = caixa(g.de);
      const alvo = g.alvo ? caixa(g.alvo) : null;
      const fim = alvo ? naBorda(alvo, { x: de.x + de.w / 2, y: de.y + de.h / 2 }, 6) : { x: g.x1, y: g.y1 };
      const ini = naBorda(de, alvo ? { x: alvo.x + alvo.w / 2, y: alvo.y + alvo.h / 2 } : fim, 6);
      const ps = F.partes({ k: "linha", pts: [ini.x, ini.y, fim.x, fim.y], s: 1 }, pref.conector.larg);
      ctx.strokeStyle = ctx.fillStyle = cor(pref.conector.cor);
      ctx.lineWidth = pref.conector.larg;
      ctx.lineCap = "round";
      for (const p of ps) { const c = caminhoParte(p); if (p.cheio) ctx.fill(c); ctx.stroke(c); }
      if (alvo) contornoTela(ctx, alvo, "#3b82f6", false);
    }

    // "Ir à questão": faixa amarela no começo da questão, por um instante.
    if (ed.destaque) {
      if (performance.now() > ed.destaque.ate) ed.destaque = null;
      else {
        noMundo();
        ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
        ctx.fillRect(ed.destaque.x, ed.destaque.y - 6 / z, ed.destaque.w, 34 / z);
      }
    }

    // Seleção
    naTelaCtx();
    const sel = selecionados();
    if (sel.length) {
      if (sel.length > 1) for (const el of sel) contornoTela(ctx, caixa(el), "rgba(59,130,246,.55)", false);
      const b = caixaDe(sel);
      const travado = sel.every((e) => e.trav);
      contornoTela(ctx, b, travado ? "#94a3b8" : "#3b82f6", travado);
      if (!travado && !ed.editando) for (const a of alcas(b, giravel(sel))) {
        if (a.id === "rot") {
          // Alça de girar: bolinha com seta circular, ligada à borda de baixo.
          ctx.strokeStyle = "#3b82f6";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 26);
          ctx.lineTo(a.x, a.y - 8);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(a.x, a.y, 4, -Math.PI * 0.15, Math.PI * 1.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(a.x + 4.6, a.y - 3.6);
          ctx.lineTo(a.x + 3.9, a.y - 0.4);
          ctx.lineTo(a.x + 1.2, a.y - 2.2);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(a.x - 4.5, a.y - 4.5, 9, 9, 2);
        ctx.fill();
        ctx.stroke();
      }
      // Vértices da forma: arrastar um muda só aquele canto.
      if (!travado && !ed.editando) for (const v of verticesSel(sel)) {
        ctx.fillStyle = "#3b82f6";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (ed.grupoPassando && !g && ferramentaAtiva() === "selecionar") {
      naTelaCtx();
      for (const o of ed.grupoPassando.slice(1)) contornoTela(ctx, caixa(o), "rgba(59,130,246,.45)", true);
      contornoTela(ctx, caixaDe(ed.grupoPassando), "rgba(59,130,246,.8)", true);
    }
    const ptsLaco = g && g.tipo === "laco" ? g.pts : !g && ed.trecho ? ed.trecho.pts : null;
    if (ptsLaco && ptsLaco.length >= 4) {
      // Laço à mão livre (como no Scrivano): a linha que você desenha, fechada até o começo.
      naTelaCtx();
      ctx.beginPath();
      for (let i = 0; i < ptsLaco.length; i += 2) {
        const a = naTela(ptsLaco[i], ptsLaco[i + 1]);
        if (i) ctx.lineTo(a.x, a.y); else ctx.moveTo(a.x, a.y);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(59,130,246,.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(59,130,246,.85)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (ed.passando && ferramentaAtiva() === "conector" && !g) contornoTela(ctx, caixa(ed.passando), "rgba(59,130,246,.7)", false);

    // Cursor da borracha
    if (ed.ponteiro && (ferramentaAtiva() === "borracha" || (g && g.tipo === "borracha"))) {
      const r = pref.borracha.larg / 2;
      ctx.beginPath();
      ctx.arc(ed.ponteiro.x, ed.ponteiro.y, r, 0, Math.PI * 2);
      ctx.fillStyle = escuro() ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.06)";
      ctx.fill();
      ctx.strokeStyle = escuro() ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Caneta laser: os traços ficam enquanto você desenha e somem juntos
    // alguns segundos depois de levantar a caneta (não ficam salvos).
    if (ed.laser.length || (ed.ponteiro && ferramentaAtiva() === "laser")) {
      const agora = performance.now();
      let vida = 1;
      if (ed.laserFim != null) vida = limitar(1 - (agora - ed.laserFim - LASER_ESPERA) / LASER_SUMIR, 0, 1);
      if (vida <= 0) { ed.laser = []; ed.laserFim = null; }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const camada of [0, 1]) {
        ctx.strokeStyle = camada ? `rgba(255,235,235,${vida})` : `rgba(255,40,40,${0.5 * vida})`;
        ctx.lineWidth = camada ? 2.5 : 10;
        for (const t of ed.laser) {
          if (t.length < 2) continue;
          ctx.beginPath();
          const a = naTela(t[0].x, t[0].y);
          ctx.moveTo(a.x, a.y);
          for (let i = 1; i < t.length; i++) {
            const b = naTela(t[i].x, t[i].y);
            ctx.lineTo(b.x, b.y);
          }
          ctx.stroke();
        }
      }
      if (ed.ponteiro && ferramentaAtiva() === "laser") {
        const { x: px, y: py } = ed.ponteiro;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, 14);
        grad.addColorStop(0, "rgba(255,60,60,.95)");
        grad.addColorStop(0.35, "rgba(255,30,30,.55)");
        grad.addColorStop(1, "rgba(255,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (ed.soltando) {
      ctx.strokeStyle = "#d4a537";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(8, 8, ed.w - 16, ed.h - 16);
      ctx.setLineDash([]);
    }
  }

  function contornoTela(ctx, b, corLinha, tracejado) {
    const a = naTela(b.x, b.y);
    ctx.save();
    ctx.setTransform(ed.dpr, 0, 0, ed.dpr, 0, 0);
    ctx.strokeStyle = corLinha;
    ctx.lineWidth = 1.5;
    ctx.setLineDash(tracejado ? [5, 4] : []);
    ctx.strokeRect(Math.round(a.x - 4) + 0.5, Math.round(a.y - 4) + 0.5, Math.round(b.w * ed.cam.z + 8), Math.round(b.h * ed.cam.z + 8));
    ctx.restore();
  }

  /** Alças de redimensionar (em coordenadas da tela). */
  /** Só dá para girar se houver traço ou forma na seleção (texto, nota e imagem apenas acompanham). */
  const giravel = (sel) => sel.some((e) => !e.trav && (e.t === "traco" || e.t === "forma"));

  function alcas(b, girar = false) {
    const a = naTela(b.x, b.y);
    const x0 = a.x - 4, y0 = a.y - 4, x1 = a.x + b.w * ed.cam.z + 4, y1 = a.y + b.h * ed.cam.z + 4;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return [
      ...(girar ? [{ id: "rot", x: mx, y: y1 + 26, cursor: "grab" }] : []),
      { id: "nw", x: x0, y: y0, cursor: "nwse-resize" }, { id: "n", x: mx, y: y0, cursor: "ns-resize" },
      { id: "ne", x: x1, y: y0, cursor: "nesw-resize" }, { id: "e", x: x1, y: my, cursor: "ew-resize" },
      { id: "se", x: x1, y: y1, cursor: "nwse-resize" }, { id: "s", x: mx, y: y1, cursor: "ns-resize" },
      { id: "sw", x: x0, y: y1, cursor: "nesw-resize" }, { id: "w", x: x0, y: my, cursor: "ew-resize" },
    ];
  }

  /** Uma forma selecionada sozinha (polígono ou linha): os vértices dela, em coordenadas da tela. */
  function verticesSel(sel) {
    if (sel.length !== 1) return [];
    const el = sel[0];
    if (el.trav || el.t !== "forma" || !el.g) return [];
    const k = el.g.k;
    if (!(k === "linha" || (k === "poli" && el.g.pts.length / 2 <= 12))) return [];
    const out = [];
    for (let i = 0; i < el.g.pts.length / 2; i++) {
      const a = naTela(el.g.pts[i * 2], el.g.pts[i * 2 + 1]);
      out.push({ id: "v" + i, vertice: i, x: a.x, y: a.y, cursor: "move" });
    }
    return out;
  }

  /** O que está desenhado dentro de uma forma fechada (por cima dela): vai junto ao selecionar. */
  function conteudoDaForma(el) {
    if (!el || el.t !== "forma" || el.trav) return [];
    const area = partesDe(el).find((p) => p.fechado);
    if (!area) return [];
    const b = caixa(el), folga = 4 / ed.cam.z;
    const els = ed.doc.els, out = [];
    for (let i = els.indexOf(el) + 1; i < els.length; i++) {
      const o = els[i];
      if (o.trav || o.t === "conector" || o.t === "imagem") continue;
      const c = caixa(o);
      if (c.x < b.x - folga || c.y < b.y - folga || c.x + c.w > b.x + b.w + folga || c.y + c.h > b.y + b.h + folga) continue;
      if (F.dentroPoligono(area.pts, c.x + c.w / 2, c.y + c.h / 2)) out.push(o);
    }
    return out;
  }

  function alcaEm(sx, sy) {
    const sel = selecionados();
    if (!sel.length || sel.every((e) => e.trav) || ed.editando) return null;
    const tolV = matchMedia("(pointer: coarse)").matches ? 14 : 9;
    const v = verticesSel(sel).find((a) => Math.hypot(a.x - sx, a.y - sy) <= tolV);
    if (v) return v;
    return alcas(caixaDe(sel), giravel(sel)).find((a) => Math.abs(a.x - sx) <= (a.id === "rot" ? 10 : 7) && Math.abs(a.y - sy) <= (a.id === "rot" ? 10 : 7)) || null;
  }

  // ======================================================================
  // Acerto (clique em cima de um elemento)
  // ======================================================================
  function acerta(el, x, y, tol, soContorno = false) {
    const b = caixa(el);
    if (x < b.x - tol || x > b.x + b.w + tol || y < b.y - tol || y > b.y + b.h + tol) return false;
    switch (el.t) {
      case "traco":
        return F.distPolilinha(xyDe(el.pts), false, x, y) <= el.larg * (el.pr ? 0.7 : 0.5) + tol;
      case "forma": {
        const ps = partesDe(el);
        if (ps.some((p) => F.distPolilinha(p.pts, p.fechado, x, y) <= el.larg / 2 + tol)) return true;
        if (soContorno === "linha" || (soContorno && !el.preench)) return false;
        const area = ps.find((p) => p.fechado && !p.cheio);
        return !!area && F.dentroPoligono(area.pts, x, y);
      }
      case "conector": {
        const p = pontasConector(el);
        return !!p && F.distSeg(x, y, p[0], p[1], p[2], p[3]) <= el.larg / 2 + tol;
      }
      default:
        return true;
    }
  }

  function elementoEm(x, y, { travados = true, sem = null } = {}) {
    const tol = 6 / ed.cam.z;
    const els = ed.doc.els;
    for (let i = els.length - 1; i >= 0; i--) {
      const el = els[i];
      if (!travados && el.trav) continue;
      if (sem && sem(el)) continue;
      if (acerta(el, x, y, tol)) return el;
    }
    return null;
  }

  // ======================================================================
  // Histórico e gravação
  // ======================================================================
  function selecionados() {
    if (!ed.sel.size) return [];
    return ed.doc.els.filter((e) => ed.sel.has(e.id));
  }

  /** Estado para desfazer: elementos e número de páginas. (Entradas que são só uma lista mantêm as páginas.) */
  function estadoAtual() {
    return { els: ed.doc.els, pag: ed.doc.paginas };
  }
  function restaurar(s) {
    if (Array.isArray(s)) ed.doc.els = s;
    else { ed.doc.els = s.els; ed.doc.paginas = s.pag; }
  }

  /** Troca a lista de elementos (e, se dado, o número de páginas) guardando o estado anterior para desfazer. */
  function aplicar(novos, paginas) {
    if (novos === ed.doc.els && (paginas === undefined || paginas === ed.doc.paginas)) return;
    ed.hist.push(estadoAtual());
    if (ed.hist.length > 300) ed.hist.shift();
    ed.futuro = [];
    ed.doc.els = novos;
    if (paginas !== undefined) ed.doc.paginas = paginas;
    alterou();
  }

  function alterou() {
    ed.conteudoSujo = true;
    ed.editado = true;
    const ids = new Set(ed.doc.els.map((e) => e.id));
    for (const id of [...ed.sel]) if (!ids.has(id)) ed.sel.delete(id);
    pedirBase();
    pedirSobre();
    atualizarContexto();
    atualizarBotoesHistorico();
    agendarSalvar();
  }

  function desfazer() {
    if (!ed.hist.length) return;
    ed.futuro.push(estadoAtual());
    restaurar(ed.hist.pop());
    alterou();
  }

  function refazer() {
    if (!ed.futuro.length) return;
    ed.hist.push(estadoAtual());
    restaurar(ed.futuro.pop());
    alterou();
  }

  function atualizarBotoesHistorico() {
    const d = ed.raiz.querySelector('[data-acao="desfazer"]'), r = ed.raiz.querySelector('[data-acao="refazer"]');
    if (d) d.disabled = !ed.hist.length;
    if (r) r.disabled = !ed.futuro.length;
  }

  function agendarSalvar(ms = 700) {
    if (!ed) return;
    ed.pendente = true;
    estadoSalvo("Salvando…");
    clearTimeout(ed.timerSalvar);
    ed.timerSalvar = setTimeout(() => salvar(), ms);
  }

  function estadoSalvo(texto) {
    const s = ed && ed.raiz.querySelector("[data-salvo]");
    if (s) s.textContent = texto;
  }

  /** Textos do quadro e nomes dos PDFs, para a busca na lista. */
  function textoBusca() {
    const partes = new Set();
    for (const el of ed.doc.els) {
      if (el.txt) partes.add(el.txt.replace(/\s+/g, " ").trim());
      if (el.pdf) partes.add(el.pdf);
    }
    return [...partes].join(" · ").slice(0, 20000);
  }

  // Ao minimizar (o X do PC só minimiza) e antes de "Sair": salva o que estiver pendente.
  window.__salvarTudo = () => salvar({ miniatura: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden && ed) salvar(); });

  async function salvar({ miniatura = false } = {}) {
    if (!ed) return;
    clearTimeout(ed.timerSalvar);
    const e = ed;
    if (!e.pendente && !miniatura) return;
    e.pendente = false;
    const editado = !!e.conteudoSujo;
    e.conteudoSujo = false;
    e.doc.cam = { ...e.cam };
    const dados = JSON.stringify(e.doc);
    let mini = "";
    if (miniatura || Date.now() - e.ultimaMini > 30000) {
      mini = gerarMiniatura(e);
      e.ultimaMini = Date.now();
    }
    try {
      await invoke("salvar_quadro", { id: e.id, dados, miniatura: mini, texto: textoBusca(), editado });
      if (ed === e && !e.pendente) estadoSalvo("Salvo");
    } catch (erro) {
      e.pendente = true;
      if (editado) e.conteudoSujo = true;
      if (ed === e) estadoSalvo("Erro ao salvar");
      avisar("Não foi possível salvar o quadro: " + erro, true);
    }
  }

  // ======================================================================
  // Exportar e miniatura
  // ======================================================================
  function renderizar(e, largura, altura, margem, escala) {
    const els = e.doc.els;
    const b = caixaDe(els) || { x: 0, y: 0, w: 1, h: 1 };
    const z = escala || Math.min((largura - 2 * margem) / b.w, (altura - 2 * margem) / b.h, 1.5);
    const W = largura || Math.ceil(b.w * z + 2 * margem), H = altura || Math.ceil(b.h * z + 2 * margem);
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const cam = { z, x: b.x + b.w / 2 - W / 2 / z, y: b.y + b.h / 2 - H / 2 / z };
    desenharFundo(ctx, W, H, cam, e.doc.fundo, numPaginas(e.doc.els, e.doc.paginas));
    ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
    for (const el of els) desenharEl(ctx, el, z);
    return canvas;
  }

  /** Espera as imagens (páginas de PDF) dos elementos carregarem: as que estão longe da tela ainda não foram pedidas. */
  async function carregarImagens(els) {
    const pendentes = els.filter((el) => el.t === "imagem").map((el) => imagem(el.arq)).filter((img) => !(img.complete && img.naturalWidth));
    await Promise.all(pendentes.map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
  }

  /** PDF simples: uma imagem JPEG por página A4 (o que está no quadro, com as anotações). */
  function montarPdf(paginas) {
    const enc = new TextEncoder();
    const partes = [], offs = [];
    let tam = 0;
    const add = (x) => {
      const b = typeof x === "string" ? enc.encode(x) : x;
      partes.push(b);
      tam += b.length;
    };
    const PW = 595.28, PH = 841.89;
    add("%PDF-1.4\n");
    offs[1] = tam;
    add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    offs[2] = tam;
    add(`2 0 obj\n<< /Type /Pages /Kids [${paginas.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] /Count ${paginas.length} >>\nendobj\n`);
    paginas.forEach((p, i) => {
      const pg = 3 + i * 3, im = pg + 1, ct = pg + 2;
      offs[pg] = tam;
      add(`${pg} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /I${i} ${im} 0 R >> >> /Contents ${ct} 0 R >>\nendobj\n`);
      offs[im] = tam;
      add(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`);
      add(p.bytes);
      add("\nendstream\nendobj\n");
      const c = `q ${PW} 0 0 ${PH} 0 0 cm /I${i} Do Q`;
      offs[ct] = tam;
      add(`${ct} 0 obj\n<< /Length ${c.length} >>\nstream\n${c}\nendstream\nendobj\n`);
    });
    const total = 3 + paginas.length * 3, xref = tam;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += `${String(offs[i]).padStart(10, "0")} 00000 n \n`;
    add(`${x}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const saida = new Uint8Array(tam);
    let o = 0;
    for (const b of partes) { saida.set(b, o); o += b.length; }
    return saida;
  }

  /** Exportar como PDF: cada página A4 do quadro vira uma página do PDF. */
  async function exportarPdf() {
    if (!ed.doc.els.length) {
      avisar("O quadro está vazio.");
      return;
    }
    const e = ed;
    try {
      const pdf = await gerarPdf(e);
      if (!pdf || ed !== e) return;
      carregando("Salvando o PDF…");
      const destino = await invoke("exportar_arquivo", { nome: e.nome, base64: gabBase64(pdf), ext: "pdf" });
      if (destino) avisar(`PDF exportado: ${destino}`);
    } catch (erro) {
      avisar("Não foi possível exportar o PDF: " + (erro && erro.message ? erro.message : erro), true);
    } finally {
      carregando(null);
    }
  }

  /** Os bytes do PDF do quadro (null se o quadro fechou no meio). */
  async function gerarPdf(e) {
    const n = numPaginas(e.doc.els, e.doc.paginas);
    const z = ANDROID ? 1.5 : 2; // ~150–190 dpi
    carregando("Gerando o PDF…");
    await carregarImagens(e.doc.els);
    const paginas = [];
    for (let i = 0; i < n; i++) {
      if (ed !== e) return null;
      carregando(`Gerando o PDF… página ${i + 1} de ${n}`);
      await new Promise((ok) => setTimeout(ok, 0));
      const W = Math.round(PAG_W * z), H = Math.round(PAG_H * z);
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      const cam = { z, x: 0, y: i * PAG_PASSO };
      desenharFundo(ctx, W, H, cam, e.doc.fundo, n);
      ctx.setTransform(z, 0, 0, z, 0, -cam.y * z);
      const v = { x: 0, y: cam.y, w: PAG_W, h: PAG_H };
      for (const el of e.doc.els) if (cruzam(caixa(el), v)) desenharEl(ctx, el, z);
      const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.9));
      paginas.push({ bytes: new Uint8Array(await blob.arrayBuffer()), w: W, h: H });
    }
    return montarPdf(paginas);
  }

  function popoverExportar(botao) {
    popover(botao, `
      <h4>Exportar</h4>
      <button class="qd-menu-item" data-exp="pdf">${svg("exportar")}<span>PDF (páginas A4, com as anotações)</span></button>
      <button class="qd-menu-item" data-exp="png">${svg("inserir")}<span>Imagem PNG (o quadro inteiro)</span></button>`, (pop) => {
      pop.classList.add("qd-pop-menu");
      pop.querySelectorAll("[data-exp]").forEach((b) => (b.onclick = () => {
        fecharPopovers();
        if (b.dataset.exp === "pdf") exportarPdf();
        else exportar();
      }));
    });
  }

  // ======================================================================
  // Modo apresentação: tela cheia, sem barras; só caneta, marca-texto, laser e mão.
  // ======================================================================
  function apresentar(ligar = !ed.raiz.classList.contains("apresentando")) {
    if (!ed) return;
    fecharPopovers();
    ed.raiz.classList.toggle("apresentando", ligar);
    document.body.classList.toggle("apresentando", ligar);
    invoke("tela_cheia", { ativo: ligar }).catch(() => {});
    let p = ed.raiz.querySelector(".qd-apres");
    if (ligar && !p) {
      const b = (id, nome) => `<button class="qd-icone" data-apres="${id}" title="${nome}">${svg(id === "sair" ? "fechar" : id)}</button>`;
      p = document.createElement("div");
      p.className = "qd-apres";
      p.innerHTML = b("caneta", "Caneta") + b("marca", "Marca-texto") + b("laser", "Laser") + b("mao", "Mover a tela") +
        `<span class="qd-sep"></span>` + b("desfazer", "Desfazer") + b("pagAnt", "Página anterior") + b("pagProx", "Próxima página") +
        `<span class="qd-sep"></span>` + b("sair", "Sair da apresentação (Esc)");
      ed.raiz.querySelector(".qd-area").appendChild(p);
      p.querySelectorAll("[data-apres]").forEach((x) => (x.onclick = () => {
        const a = x.dataset.apres;
        if (a === "sair") apresentar(false);
        else if (a === "desfazer") desfazer();
        else if (a === "pagAnt" || a === "pagProx") irParaPagina(limitar(paginaAtual() + (a === "pagProx" ? 1 : -1), 0, numPaginas(ed.doc.els, ed.doc.paginas) - 1));
        else escolherFerramenta(a);
        marcarApres();
      }));
      if (!["caneta", "marca", "laser", "mao"].includes(ed.ferramenta)) escolherFerramenta("laser");
    }
    if (!ligar && p) p.remove();
    marcarApres();
    avisar(ligar ? (ANDROID ? "Apresentação: o × da barrinha sai" : "Apresentação: Esc sai · ← → trocam de página") : "Apresentação encerrada");
  }
  function marcarApres() {
    const p = ed && ed.raiz.querySelector(".qd-apres");
    if (p) p.querySelectorAll("[data-apres]").forEach((x) => x.classList.toggle("ativo", x.dataset.apres === ed.ferramenta));
  }

  function gerarMiniatura(e) {
    try {
      if (!e.doc.els.length) return "";
      // Topo da primeira página, ocupando a largura do cartão (o quadro inteiro, com várias
      // páginas, ficaria uma tira fina e ilegível).
      const W = 480, H = 300, margem = 18, z = (W - 2 * margem) / PAG_W;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      const cam = { z, x: PAG_W / 2 - W / 2 / z, y: -margem / z };
      desenharFundo(ctx, W, H, cam, e.doc.fundo, numPaginas(e.doc.els, e.doc.paginas));
      ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
      const v = { x: cam.x, y: cam.y, w: W / z, h: H / z };
      for (const el of e.doc.els) if (cruzam(caixa(el), v)) desenharEl(ctx, el, z);
      return canvas.toDataURL("image/jpeg", 0.78);
    } catch {
      return "";
    }
  }

  async function exportar() {
    if (!ed.doc.els.length) {
      avisar("O quadro está vazio.");
      return;
    }
    const b = caixaDe(ed.doc.els);
    const escala = Math.min(2, 8000 / Math.max(b.w, b.h));
    carregando("Gerando a imagem…");
    await carregarImagens(ed.doc.els);
    carregando(null);
    let dados;
    try {
      dados = renderizar(ed, 0, 0, 40, escala).toDataURL("image/png").split(",")[1];
    } catch (erro) {
      avisar("Não foi possível gerar a imagem: " + erro, true);
      return;
    }
    try {
      const destino = await invoke("exportar_png", { nome: ed.nome, base64: dados });
      if (destino) avisar(`Quadro exportado: ${destino}`);
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  // ======================================================================
  // Ferramentas
  // ======================================================================
  function ferramentaAtiva() {
    if (ed.espaco) return "mao";
    return ed.ferramenta;
  }

  function escolherFerramenta(id) {
    if (!ed) return;
    terminarEdicao();
    ed.trecho = null;
    // Saiu do laser: o que foi apontado some na hora.
    if (id !== "laser" && ed.laser.length) {
      ed.laser = [];
      ed.laserFim = null;
      pedirSobre();
    }
    if (id === "borracha" && ed.ferramenta === "borracha") {
      pref.borracha.modo = pref.borracha.modo === "parcial" ? "objeto" : "parcial";
      gravarPref();
      avisar(pref.borracha.modo === "parcial" ? "Borracha: apaga só a parte do traço" : "Borracha: apaga o traço inteiro");
    }
    ed.ferramenta = id;
    if (id !== "selecionar" && id !== "mao") ed.sel.clear();
    ed.raiz.querySelectorAll("[data-ferramenta]").forEach((b) => b.classList.toggle("ativo", b.dataset.ferramenta === id));
    atualizarCursor();
    desenharOpcoes();
    atualizarContexto();
    pedirSobre();
  }

  /** Cursor da caneta: um pontinho da cor da tinta, com contorno para aparecer em qualquer fundo. */
  const cursoresPonto = new Map();
  function cursorPonto(c, raio) {
    const chave = `${c}|${raio}`;
    if (!cursoresPonto.has(chave)) {
      const t = Math.ceil(raio * 2 + 4), m = t / 2;
      const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}"><circle cx="${m}" cy="${m}" r="${raio + 0.75}" fill="rgba(128,128,128,.55)"/><circle cx="${m}" cy="${m}" r="${raio}" fill="${c}"/></svg>`;
      cursoresPonto.set(chave, `url("data:image/svg+xml,${encodeURIComponent(svgTxt)}") ${m} ${m}, crosshair`);
    }
    return cursoresPonto.get(chave);
  }

  function atualizarCursor(alca) {
    const f = ferramentaAtiva();
    const cursores = {
      selecionar: "default", mao: ed.g && ed.g.tipo === "pan" ? "grabbing" : "grab",
      caneta: cursorPonto(cor(pref.caneta.cor), 2.5), marca: cursorPonto(pref.marca.cor, 4),
      borracha: "none", laser: "none", formas: "crosshair", texto: "text", nota: "copy", conector: "crosshair",
    };
    ed.sobre.style.cursor = alca ? alca.cursor : cursores[f] || "default";
  }

  // ----------------------------------------------------- painel de opções
  function botoesCores(lista, atual, attr) {
    return lista
      .map((item) => {
        const c = typeof item === "string" ? item : item.c;
        const nome = typeof item === "string" ? "" : item.n;
        const fundo = c === "auto" ? "linear-gradient(135deg,#1b1e2a 50%,#eef2f8 50%)" : c;
        return `<button class="qd-cor ${c === atual ? "ativo" : ""}" ${attr}="${c}" title="${esc(nome)}" style="background:${fundo}"></button>`;
      })
      .join("");
  }

  const tamPonto = (l, cheio) => Math.max(3, Math.min(18, cheio ? l * 1.1 : l / 2.2));
  /** `chave`: tamanhos ajustáveis (pref.tamanhos[chave]); clicar de novo no escolhido abre o ajuste. */
  function botoesLarguras(lista, atual, attr, cheio = true, chave = "") {
    return lista
      .map((l, i) => {
        const d = tamPonto(l, cheio);
        const extra = chave ? ` data-chave="${chave}" data-i="${i}" data-cheio="${cheio ? 1 : 0}"` : "";
        const dica = chave ? `Espessura ${l} (clique de novo para ajustar)` : `Espessura ${l}`;
        return `<button class="qd-larg ${l === atual ? "ativo" : ""}" ${attr}="${l}"${extra} title="${dica}"><span style="width:${d}px;height:${d}px"></span></button>`;
      })
      .join("");
  }

  /** Ajuste fino da espessura: prévia do traço, controle deslizante e − / +. */
  function ajustarLargura(botao, alvo) {
    fecharPopovers();
    const chave = botao.dataset.chave, i = Number(botao.dataset.i), cheio = botao.dataset.cheio === "1";
    const lista = pref.tamanhos[chave];
    // Como a ponta de um grafite: de 0,1 a 20 (marca-texto mais largo). O controle é mais fino nas
    // pontas finas: a posição sobe ao quadrado.
    const marca = chave === "marca", borracha = chave === "borracha";
    const min = borracha ? 2 : marca ? 2 : 0.1, max = borracha ? 100 : marca ? 60 : 20;
    const deFaixa = (t) => min + (max - min) * (t / 1000) ** 2;
    const paraFaixa = (v) => Math.round(1000 * Math.sqrt(Math.max(0, (v - min) / (max - min))));
    const passo = (v) => (v < 2 ? 0.1 : v < 8 ? 0.5 : v < 30 ? 1 : 2);
    const tinta = borracha ? "#94a3b8" : marca ? alvo.cor : cor(alvo.cor);
    const pop = document.createElement("div");
    pop.className = "qd-pop qd-pop-larg";
    pop.dataset.de = "larg";
    pop.innerHTML = `
      <div class="qd-larg-prev"><svg viewBox="0 0 240 64"><path d="M14 44 C 60 6, 104 62, 146 28 S 206 18, 226 34" fill="none" stroke="${esc(tinta)}" stroke-linecap="round" stroke-linejoin="round" ${marca ? 'opacity=".45"' : ""}/></svg></div>
      <div class="qd-larg-linha">
        <button class="qd-icone" data-passo="-1" title="Mais fina">${svg("menos")}</button>
        <input type="range" min="0" max="1000" step="1">
        <button class="qd-icone" data-passo="1" title="Mais grossa">${svg("mais")}</button>
        <span class="qd-larg-num"></span>
      </div>`;
    ed.raiz.appendChild(pop);
    const caminho = pop.querySelector("path"), faixa = pop.querySelector("input"), num = pop.querySelector(".qd-larg-num");
    const mostrar = (v) => {
      // A prévia mostra a espessura como ela fica na tela, no zoom atual.
      caminho.setAttribute("stroke-width", Math.min(48, Math.max(0.6, v * ed.cam.z)));
      faixa.value = paraFaixa(v);
      num.textContent = v.toFixed(1).replace(".", ",");
      const ponto = botao.querySelector("span"), d = tamPonto(v, cheio);
      if (ponto) { ponto.style.width = ponto.style.height = `${d}px`; }
      botao.dataset.larg = v;
      botao.title = `Espessura ${v} (clique de novo para ajustar)`;
    };
    const aplicar = (v) => {
      v = limitar(Math.round(v * 10) / 10, min, max);
      lista[i] = v;
      alvo.larg = v;
      gravarPref();
      mostrar(v);
      pedirSobre();
    };
    faixa.oninput = () => aplicar(deFaixa(Number(faixa.value)));
    pop.querySelectorAll("[data-passo]").forEach((b) => (b.onclick = () => {
      const v = alvo.larg, s = Number(b.dataset.passo);
      aplicar(v + s * passo(s > 0 ? v : v - 0.001));
    }));
    mostrar(alvo.larg);
    // Fica logo acima do botão (a barra de opções está embaixo).
    const r = botao.getBoundingClientRect(), rr = ed.raiz.getBoundingClientRect();
    pop.style.left = `${limitar(r.left - rr.left + r.width / 2 - pop.offsetWidth / 2, 8, rr.width - pop.offsetWidth - 8)}px`;
    pop.style.top = `${Math.max(8, r.top - rr.top - pop.offsetHeight - 14)}px`;
  }

  function botoesEstilo(atual) {
    return ESTILOS.map((e) => `<button class="qd-larg ${e === (atual || "continuo") ? "ativo" : ""}" data-estilo="${e}" title="${NOMES_ESTILO[e]} (${teclaDe("estilo")} alterna)">${iconeEstilo(e)}</button>`).join("");
  }

  function desenharOpcoes() {
    const painel = ed.raiz.querySelector(".qd-opcoes");
    const f = ed.ferramenta;
    let html = "";
    const sep = '<span class="qd-sep"></span>';
    if (f === "caneta") {
      html = botoesCores(CORES, pref.caneta.cor, "data-cor") + sep + botoesLarguras(pref.tamanhos.caneta, pref.caneta.larg, "data-larg", true, "caneta") + sep +
        botoesEstilo(pref.caneta.estilo) + sep +
        `<button class="qd-chip" data-reconhecer title="Como as formas são reconhecidas">${{ segurar: "Formas: segure no fim", soltar: "Formas: sempre ao soltar", nao: "Formas: desligado" }[pref.reconhecer]}</button>`;
    } else if (f === "marca") {
      html = botoesCores(CORES_MARCA, pref.marca.cor, "data-cor") + sep + botoesLarguras(pref.tamanhos.marca, pref.marca.larg, "data-larg", false, "marca") +
        '<span class="qd-dica">Segure no fim para deixar reto</span>';
    } else if (f === "borracha") {
      html = `<button class="qd-chip ${pref.borracha.modo === "parcial" ? "ativo" : ""}" data-modo="parcial">Parte do traço</button>
        <button class="qd-chip ${pref.borracha.modo === "objeto" ? "ativo" : ""}" data-modo="objeto">Traço inteiro</button>` + sep +
        botoesLarguras(pref.tamanhos.borracha, pref.borracha.larg, "data-larg", false, "borracha");
    } else if (f === "laser") {
      html = '<span class="qd-dica">Aponte e desenhe: os traços somem pouco depois que você para de desenhar (escrever de novo segura eles) e não ficam salvos.</span>';
    } else if (f === "formas") {
      const grupos = {};
      for (const item of F.BIBLIOTECA) (grupos[item.grupo] = grupos[item.grupo] || []).push(item);
      html = `<div class="qd-biblioteca">${Object.entries(grupos)
        .map(([g, itens]) => `<div class="qd-grupo"><small>${g}</small><div>${itens
          .map((i) => `<button class="qd-forma ${pref.formas.item === i.id ? "ativo" : ""}" data-forma="${i.id}" title="${esc(i.nome)}">${F.svgForma(i)}</button>`)
          .join("")}</div></div>`)
        .join("")}</div>` + sep + `<div class="qd-col"><div class="qd-cores-grade">${botoesCores(CORES, pref.formas.cor, "data-cor")}</div><div>${botoesLarguras(pref.tamanhos.formas, pref.formas.larg, "data-larg", true, "formas")}</div><div>${botoesEstilo(pref.formas.estilo)}</div></div>`;
    } else if (f === "texto") {
      html = botoesCores(CORES, pref.texto.cor, "data-cor") + sep +
        `<button class="qd-chip" data-tam="-1">A−</button><span class="qd-dica">${pref.texto.tam}px</span><button class="qd-chip" data-tam="1">A+</button>`;
    } else if (f === "nota") {
      html = botoesCores(CORES_NOTA, pref.nota.cor, "data-cor") + '<span class="qd-dica">Clique no quadro para colar a nota</span>';
    } else if (f === "conector") {
      html = botoesCores(CORES, pref.conector.cor, "data-cor") + '<span class="qd-dica">Arraste de um objeto até outro</span>';
    }
    painel.innerHTML = html;
    painel.hidden = !html;
    const alvo = f === "formas" ? pref.formas : pref[f];
    painel.querySelectorAll("[data-cor]").forEach((b) => (b.onclick = () => { alvo.cor = b.dataset.cor; gravarPref(); desenharOpcoes(); if (ed) atualizarCursor(); }));
    painel.querySelectorAll("[data-larg]").forEach((b) => (b.onclick = () => {
      if (b.dataset.chave && b.classList.contains("ativo")) { ajustarLargura(b, alvo); return; }
      alvo.larg = Number(b.dataset.larg); gravarPref(); desenharOpcoes(); pedirSobre();
    }));
    painel.querySelectorAll("[data-estilo]").forEach((b) => (b.onclick = () => { alvo.estilo = b.dataset.estilo; gravarPref(); desenharOpcoes(); }));
    painel.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => { pref.borracha.modo = b.dataset.modo; gravarPref(); desenharOpcoes(); }));
    painel.querySelectorAll("[data-forma]").forEach((b) => (b.onclick = () => { pref.formas.item = b.dataset.forma; gravarPref(); desenharOpcoes(); }));
    painel.querySelectorAll("[data-tam]").forEach((b) => (b.onclick = () => {
      pref.texto.tam = limitar(pref.texto.tam + Number(b.dataset.tam) * 4, 12, 96);
      gravarPref();
      desenharOpcoes();
    }));
    const r = painel.querySelector("[data-reconhecer]");
    if (r) r.onclick = () => {
      pref.reconhecer = { segurar: "soltar", soltar: "nao", nao: "segurar" }[pref.reconhecer];
      gravarPref();
      desenharOpcoes();
    };
  }

  // ----------------------------------------------- barra de contexto (seleção)
  /** Deixa um polígono regular (todos os lados e ângulos iguais), no mesmo lugar e tamanho.
   *  O giro fica o mais perto do desenhado, e "encaixa" reto (lado de baixo deitado ou ponta para cima) quando está quase. */
  function regularizar(g) {
    const n = g.pts.length / 2;
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += g.pts[i * 2]; cy += g.pts[i * 2 + 1]; }
    cx /= n; cy /= n;
    let r = 0, area = 0;
    const ang = [];
    for (let i = 0; i < n; i++) {
      const x = g.pts[i * 2] - cx, y = g.pts[i * 2 + 1] - cy;
      r += Math.hypot(x, y);
      ang.push(Math.atan2(y, x));
      const j = (i + 1) % n;
      area += x * (g.pts[j * 2 + 1] - cy) - (g.pts[j * 2] - cx) * y;
    }
    r /= n;
    const dir = area >= 0 ? 1 : -1; // mantém o sentido em que os vértices foram desenhados
    const passo = (2 * Math.PI) / n;
    // Giro médio: média circular de (ângulo do vértice i − i·passo), na simetria do polígono.
    let sx = 0, sy = 0;
    ang.forEach((a, i) => { const d = (a - dir * i * passo) * n; sx += Math.cos(d); sy += Math.sin(d); });
    let fase = Math.atan2(sy, sx) / n;
    const mod = (v) => ((v % passo) + passo) % passo;
    let melhor = null;
    for (const alvo of [-Math.PI / 2, 0, -Math.PI / 2 + passo / 2, passo / 2]) {
      let d = mod(alvo) - mod(fase);
      if (d > passo / 2) d -= passo;
      if (d < -passo / 2) d += passo;
      if (Math.abs(d) < (12 * Math.PI) / 180 && (!melhor || Math.abs(d) < Math.abs(melhor))) melhor = d;
    }
    if (melhor !== null) fase += melhor;
    // Começa pelo vértice que estava mais perto do primeiro desenhado (os vértices não trocam de lugar).
    let k0 = 0, dmin = Infinity;
    for (let k = 0; k < n; k++) {
      const a = fase + dir * k * passo;
      const d = Math.hypot(cx + r * Math.cos(a) - g.pts[0], cy + r * Math.sin(a) - g.pts[1]);
      if (d < dmin) { dmin = d; k0 = k; }
    }
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = fase + dir * (k0 + i) * passo;
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return { ...g, pts };
  }
  const podeRegularizar = (e) => e.t === "forma" && e.g && e.g.k === "poli" && e.g.f !== false && e.g.pts.length / 2 >= 3 && e.g.pts.length / 2 <= 12 && !e.trav;

  function atualizarContexto() {
    const barra = ed.raiz.querySelector(".qd-contexto");
    const sel = selecionados();
    const trecho = !!ed.trecho;
    if ((!sel.length && !trecho) || ed.editando || ed.ferramenta !== "selecionar") {
      barra.hidden = true;
      return;
    }
    const tipos = new Set(sel.map((e) => e.t));
    const comCor = sel.filter((e) => e.t !== "nota" && e.t !== "imagem" && !(e.t === "traco" && e.marca));
    const sep = '<span class="qd-sep"></span>';
    let html = trecho ? `<button class="qd-chip" data-trecho="copiar" title="Copia o trecho (com o que está escrito por cima) como imagem: cole com Ctrl+V aqui, em outro quadro ou em outro app">${svg("duplicar")}<span>Copiar trecho</span></button>
      <button class="qd-chip" data-trecho="imagem" title="Coloca uma cópia do trecho no quadro, como imagem solta">${svg("inserir")}<span>Virar imagem</span></button>` : "";
    if (!sel.length) {
      barra.innerHTML = html;
      barra.hidden = false;
      barra.querySelectorAll("[data-trecho]").forEach((b) => (b.onclick = () => copiarTrecho(b.dataset.trecho)));
      posicionarContexto();
      return;
    }
    if (html) html += sep;
    if (comCor.length) html += botoesCores(CORES, comCor[0].cor, "data-cor") + sep;
    if (sel.some((e) => e.t === "traco" && e.marca)) html += botoesCores(CORES_MARCA, sel.find((e) => e.marca).cor, "data-cor-marca") + sep;
    if (tipos.has("nota")) html += botoesCores(CORES_NOTA, sel.find((e) => e.t === "nota").cor, "data-cor-nota") + sep;
    if (sel.some((e) => e.t === "forma" || e.t === "conector" || (e.t === "traco" && !e.marca))) {
      const l = sel.find((e) => e.larg && !e.marca).larg;
      html += botoesLarguras(LARGURAS.forma, l, "data-larg") + sep;
    }
    const comLinha = sel.filter((e) => e.t === "forma" || e.t === "conector" || (e.t === "traco" && !e.marca));
    if (comLinha.length) {
      const atual = comLinha[0].estilo || "continuo";
      html += `<button class="qd-chip" data-estilo-sel title="Estilo da linha">${iconeEstilo(atual)}<span>${NOMES_ESTILO[atual]}</span></button>` + sep;
    }
    if (tipos.has("forma")) {
      const p = sel.find((e) => e.t === "forma").preench || 0;
      html += `<button class="qd-chip" data-preench title="Preenchimento">${svg("preencher")}<span>${["Sem fundo", "Fundo leve", "Fundo cheio"][p]}</span></button>` + sep;
    }
    if (sel.some(podeRegularizar)) html += `<button class="qd-chip" data-regular title="Alinhar: deixa os lados e ângulos iguais (hexágono, pentágono, triângulo… regulares)">${svg("regular")}<span>Alinhar</span></button>` + sep;
    if (tipos.has("texto")) html += `<button class="qd-chip" data-tam="-1">A−</button><button class="qd-chip" data-tam="1">A+</button>` + sep;
    const pdfs = sel.filter((e) => e.pdf);
    if (pdfs.length) {
      const ativo = pdfs.every((e) => e.escuro);
      html += `<button class="qd-chip ${ativo ? "ativo" : ""}" data-fundo-preto title="Mostra as páginas deste PDF com fundo preto (o arquivo não muda)">${svg("fundoPreto")}<span>Fundo preto</span></button>` + sep;
    }
    const trav = sel.every((e) => e.trav);
    html += `
      <button class="qd-icone" data-ordem="frente" title="Trazer para frente ( ] )">${svg("frente")}</button>
      <button class="qd-icone" data-ordem="tras" title="Enviar para trás ( [ )">${svg("tras")}</button>
      <button class="qd-icone ${trav ? "ativo" : ""}" data-travar title="${trav ? "Destravar" : "Travar (não move nem apaga sem querer)"}">${svg(trav ? "travar" : "destravar")}</button>
      <button class="qd-icone" data-duplicar title="Duplicar (Ctrl+D)">${svg("duplicar")}</button>
      <button class="qd-icone perigo" data-apagar title="Apagar (Delete)">${svg("lixo")}</button>`;
    barra.innerHTML = html;
    barra.hidden = false;
    const mudar = (fn) => aplicar(ed.doc.els.map((e) => (ed.sel.has(e.id) ? fn(e) : e)));
    barra.querySelectorAll("[data-cor]").forEach((b) => (b.onclick = () => mudar((e) => (e.t !== "nota" && e.t !== "imagem" && !e.marca ? { ...e, cor: b.dataset.cor } : e))));
    barra.querySelectorAll("[data-cor-marca]").forEach((b) => (b.onclick = () => mudar((e) => (e.marca ? { ...e, cor: b.dataset.corMarca } : e))));
    barra.querySelectorAll("[data-cor-nota]").forEach((b) => (b.onclick = () => mudar((e) => (e.t === "nota" ? { ...e, cor: b.dataset.corNota } : e))));
    barra.querySelectorAll("[data-larg]").forEach((b) => (b.onclick = () => mudar((e) => (e.larg && !e.marca ? { ...e, larg: Number(b.dataset.larg) } : e))));
    barra.querySelectorAll("[data-tam]").forEach((b) => (b.onclick = () => mudar((e) => (e.t === "texto" ? { ...e, tam: limitar(e.tam + Number(b.dataset.tam) * 4, 10, 200) } : e))));
    const pr = barra.querySelector("[data-preench]");
    if (pr) pr.onclick = () => {
      const atual = sel.find((e) => e.t === "forma").preench || 0;
      mudar((e) => (e.t === "forma" ? { ...e, preench: (atual + 1) % 3 } : e));
    };
    barra.querySelector('[data-ordem="frente"]').onclick = () => ordem(1);
    barra.querySelector('[data-ordem="tras"]').onclick = () => ordem(-1);
    barra.querySelector("[data-travar]").onclick = () => mudar((e) => ({ ...e, trav: !trav }));
    barra.querySelector("[data-duplicar]").onclick = duplicar;
    const es = barra.querySelector("[data-estilo-sel]");
    if (es) es.onclick = () => {
      const novo = proximoEstilo(sel.find((e) => e.t === "forma" || e.t === "conector" || (e.t === "traco" && !e.marca)).estilo);
      mudar((e) => (e.t === "forma" || e.t === "conector" || (e.t === "traco" && !e.marca) ? comEstilo(e, novo) : e));
    };
    const fp = barra.querySelector("[data-fundo-preto]");
    if (fp) fp.onclick = alternarFundoPreto;
    const rg = barra.querySelector("[data-regular]");
    if (rg) rg.onclick = () => mudar((e) => (podeRegularizar(e) ? { ...e, g: regularizar(e.g) } : e));
    barra.querySelector("[data-apagar]").onclick = apagarSelecao;
    barra.querySelectorAll("[data-trecho]").forEach((b) => (b.onclick = () => copiarTrecho(b.dataset.trecho)));
    posicionarContexto();
  }

  function posicionarContexto() {
    const barra = ed && ed.raiz.querySelector(".qd-contexto");
    if (!barra || barra.hidden) return;
    const sel = selecionados();
    if (!sel.length && !ed.trecho) return;
    const b = sel.length ? caixaDe(sel) : caixaDosPts(ed.trecho.pts);
    const a = naTela(b.x, b.y);
    const largura = barra.offsetWidth, altura = barra.offsetHeight;
    let x = a.x + (b.w * ed.cam.z) / 2 - largura / 2;
    let y = a.y - altura - 18;
    // Embaixo da seleção: deixa espaço para a alça de girar.
    if (y < 8) y = a.y + b.h * ed.cam.z + (giravel(sel) ? 48 : 18);
    // Não cobre a barra de ferramentas da esquerda.
    x = limitar(x, Math.min(76, Math.max(8, ed.w - largura - 8)), ed.w - largura - 8);
    y = limitar(y, 8, ed.h - altura - 8);
    barra.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    barra.classList.toggle("escondida", !!(ed.g && (ed.g.tipo === "mover" || ed.g.tipo === "redim" || ed.g.tipo === "girar" || ed.g.tipo === "vertice")));
  }

  // ======================================================================
  // Ações sobre a seleção
  // ======================================================================
  /** Caixa de um polígono [x, y, x, y, ...]. */
  function caixaDosPts(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]);
      y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /** Desenha o que está dentro do laço (PDF + anotações) numa imagem recortada no formato do laço. */
  function imagemDoTrecho(pts) {
    const b = caixaDosPts(pts);
    const z = Math.min(3, 3000 / Math.max(b.w, b.h, 1));
    const W = Math.max(1, Math.ceil(b.w * z)), H = Math.max(1, Math.ceil(b.h * z));
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const x = (pts[i] - b.x) * z, y = (pts[i + 1] - b.y) * z;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.clip();
    desenharFundo(ctx, W, H, { z, x: b.x, y: b.y }, ed.doc.fundo, numPaginas(ed.doc.els, ed.doc.paginas));
    ctx.setTransform(z, 0, 0, z, -b.x * z, -b.y * z);
    for (const el of ed.doc.els) if (cruzam(caixa(el), b)) desenharEl(ctx, el, z);
    return { canvas, b };
  }

  /** "Copiar trecho": área de transferência (imagem). "Virar imagem": uma cópia solta no quadro. */
  async function copiarTrecho(modo) {
    if (!ed || !ed.trecho) return;
    const { canvas, b } = imagemDoTrecho(ed.trecho.pts);
    if (modo === "copiar") {
      try {
        const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        Quadros.areaGlobal = null;
        avisar(ANDROID ? "Trecho copiado como imagem." : "Trecho copiado. Cole com Ctrl+V (aqui, em outro quadro ou em outro app).");
        return;
      } catch (erro) {
        console.warn("copiar trecho:", erro);
        avisar("Não deu para usar a área de transferência; o trecho virou uma imagem no quadro.", true);
      }
    }
    try {
      const base64 = canvas.toDataURL("image/png").split(",")[1];
      const arq = await invoke("salvar_imagem", { quadro: ed.id, base64, ext: "png" });
      // Ao lado do trecho, um pouco abaixo (fica fácil de arrastar para onde quiser).
      const el = { id: novoId(), t: "imagem", x: b.x + 24, y: b.y + b.h + 24, w: b.w, h: b.h, arq };
      ed.trecho = null;
      aplicar([...ed.doc.els, el]);
      ed.sel = new Set([el.id]);
      atualizarContexto();
      pedirSobre();
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  function apagarSelecao() {
    if (!ed.sel.size) return;
    const fora = ed.sel;
    aplicar(ed.doc.els.filter((e) => !fora.has(e.id) && !(e.t === "conector" && (fora.has(e.de) || fora.has(e.para)))));
    ed.sel = new Set();
    alterou();
  }

  function ordem(direcao) {
    const sel = ed.doc.els.filter((e) => ed.sel.has(e.id));
    if (!sel.length) return;
    const resto = ed.doc.els.filter((e) => !ed.sel.has(e.id));
    if (direcao > 0) {
      aplicar([...resto, ...sel]);
    } else {
      // Fica logo acima das páginas de PDF travadas, para não sumir atrás delas.
      let i = 0;
      if (!sel.every((e) => e.pdf)) while (i < resto.length && resto[i].pdf && resto[i].trav) i++;
      aplicar([...resto.slice(0, i), ...sel, ...resto.slice(i)]);
    }
  }

  function moverEl(el, dx, dy) {
    return transformarEl(el, (x, y) => [x + dx, y + dy], 1, 1);
  }

  function transformarEl(el, f, sx, sy) {
    switch (el.t) {
      case "traco": {
        const pts = el.pts.slice();
        for (let i = 0; i < pts.length; i += 3) {
          const [x, y] = f(pts[i], pts[i + 1]);
          pts[i] = x;
          pts[i + 1] = y;
        }
        const fator = Math.sqrt(Math.abs(sx * sy));
        return { ...el, pts, larg: fator === 1 ? el.larg : Math.max(0.5, el.larg * fator) };
      }
      case "forma":
        return { ...el, g: F.transformar(el.g, f, sx, sy) };
      case "texto": {
        const [x, y] = f(el.x, el.y);
        const fator = Math.abs(sy) !== 1 ? Math.abs(sy) : Math.abs(sx);
        return { ...el, x, y, tam: limitar(el.tam * fator, 6, 400) };
      }
      case "nota":
      case "imagem": {
        const [x1, y1] = f(el.x, el.y);
        const [x2, y2] = f(el.x + el.w, el.y + el.h);
        return { ...el, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(8, Math.abs(x2 - x1)), h: Math.max(8, Math.abs(y2 - y1)) };
      }
      default:
        return el;
    }
  }

  /** Copia elementos com ids novos (conectores só se as duas pontas vierem juntas). */
  function clonar(els, dx, dy) {
    const ids = new Map(els.map((e) => [e.id, novoId()]));
    return els
      .filter((e) => e.t !== "conector" || (ids.has(e.de) && ids.has(e.para)))
      .map((e) => {
        const novo = e.t === "conector" ? { ...e, de: ids.get(e.de), para: ids.get(e.para) } : moverEl(e, dx, dy);
        return { ...novo, id: ids.get(e.id), trav: false };
      });
  }

  function duplicar() {
    const sel = selecionados();
    if (!sel.length) return;
    const copias = clonar(sel, 24 / ed.cam.z, 24 / ed.cam.z);
    aplicar([...ed.doc.els, ...copias]);
    ed.sel = new Set(copias.map((e) => e.id));
    alterou();
  }

  function copiar(recortar = false) {
    const sel = selecionados();
    if (!sel.length) return false;
    ed.area = { els: sel, vezes: 0 };
    Quadros.areaGlobal = ed.area;
    if (navigator.clipboard) navigator.clipboard.writeText("[quadro]").catch(() => {});
    if (recortar) apagarSelecao();
    return true;
  }

  function colarInterno() {
    const area = Quadros.areaGlobal;
    if (!area) return;
    area.vezes++;
    const b = caixaDe(area.els);
    const centro = ed.ponteiro ? mundo(ed.ponteiro.x, ed.ponteiro.y) : mundo(ed.w / 2, ed.h / 2);
    const dentro = ed.ponteiro && ed.ponteiro.x > 0;
    const dx = dentro ? centro.x - (b.x + b.w / 2) : (24 * area.vezes) / ed.cam.z;
    const dy = dentro ? centro.y - (b.y + b.h / 2) : (24 * area.vezes) / ed.cam.z;
    const copias = clonar(area.els, dx, dy);
    aplicar([...ed.doc.els, ...copias]);
    ed.sel = new Set(copias.map((e) => e.id));
    ed.ferramenta !== "selecionar" && escolherFerramenta("selecionar");
    alterou();
  }

  function selecionarTudo() {
    escolherFerramenta("selecionar");
    ed.sel = new Set(ed.doc.els.filter((e) => !e.trav).map((e) => e.id));
    atualizarContexto();
    pedirSobre();
  }

  // ======================================================================
  // Texto, notas e texto dentro de formas
  // ======================================================================
  function editarTexto(el, novo = false) {
    terminarEdicao();
    ed.editando = { id: el.id, novo: novo ? el : null };
    const ta = document.createElement("textarea");
    ta.className = "qd-editor-texto";
    ta.value = el.txt || "";
    ta.spellcheck = true;
    ta.lang = "pt-BR";
    const z = ed.cam.z;
    const ajustar = () => {
      if (el.t === "texto") {
        medidor.font = fonte(el.tam);
        const w = Math.max(el.tam, ...ta.value.split("\n").map((l) => medidor.measureText(l).width)) + el.tam;
        ta.style.width = `${w * z}px`;
        ta.style.height = `${ta.value.split("\n").length * el.tam * 1.3 * z + 4}px`;
      }
    };
    const s = ta.style;
    if (el.t === "texto") {
      const a = naTela(el.x, el.y);
      Object.assign(s, { left: `${a.x}px`, top: `${a.y + el.tam * 0.1 * z}px`, font: fonte(el.tam * z), lineHeight: "1.3", color: cor(el.cor) });
    } else if (el.t === "nota") {
      const a = naTela(el.x, el.y);
      const tam = (el.tam || 20) * z;
      Object.assign(s, {
        left: `${a.x}px`, top: `${a.y}px`, width: `${el.w * z}px`, height: `${el.h * z}px`, padding: `${14 * z}px`,
        font: fonte(tam), lineHeight: "1.3", color: "#1f2937", background: el.cor, borderRadius: `${6 * z}px`,
      });
    } else {
      const b = caixa(el);
      const a = naTela(b.x, b.y);
      const tam = (el.tam || 22) * z;
      Object.assign(s, {
        left: `${a.x + b.w * z * 0.1}px`, top: `${a.y + b.h * z / 2 - tam * 0.8}px`, width: `${b.w * z * 0.8}px`, height: `${Math.min(b.h * z, tam * 4)}px`,
        font: fonte(tam, 500), lineHeight: "1.3", color: cor(el.cor), textAlign: "center",
      });
    }
    ta.addEventListener("input", ajustar);
    ta.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape" || (e.key === "Enter" && e.ctrlKey)) {
        e.preventDefault();
        terminarEdicao();
      }
    });
    ta.addEventListener("blur", () => terminarEdicao());
    ed.raiz.querySelector(".qd-area").appendChild(ta);
    ed.textarea = ta;
    ajustar();
    pedirBase();
    pedirSobre();
    atualizarContexto();
    setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
  }

  function terminarEdicao() {
    if (!ed || !ed.editando) return;
    const { id, novo } = ed.editando;
    const ta = ed.textarea;
    const txt = ta.value.replace(/\s+$/, "");
    ed.editando = null;
    ed.textarea = null;
    ta.remove();
    if (novo) {
      if (txt.trim()) {
        aplicar([...ed.doc.els, { ...novo, txt }]);
        ed.sel = new Set([novo.id]);
      }
    } else {
      const el = mapaIds().get(id);
      if (el && el.txt !== txt) {
        if (el.t === "texto" && !txt.trim()) aplicar(ed.doc.els.filter((e) => e.id !== id));
        else aplicar(ed.doc.els.map((e) => (e.id === id ? { ...e, txt } : e)));
      }
    }
    pedirBase();
    pedirSobre();
    atualizarContexto();
  }

  // ======================================================================
  // Ponteiro (mouse, caneta da mesa digitalizadora, toque)
  // ======================================================================
  function posEvento(e) {
    const r = ed.sobre.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function aoPressionar(e) {
    if (!ed || e.target !== ed.sobre) return;
    if (ed.trecho) {
      ed.trecho = null;
      atualizarContexto();
    }
    if (ed.editando) {
      terminarEdicao();
      if (ed.ferramenta === "texto") return;
    }
    fecharPopovers();
    // Mão encostada na tela enquanto usa a caneta: ignora.
    if (e.pointerType === "touch" && performance.now() - ed.ultimaCaneta < 1500) return;
    if (e.pointerType === "pen") ed.ultimaCaneta = performance.now();
    const s = posEvento(e);
    const p = mundo(s.x, s.y);
    ed.ponteiro = s;

    // Toques: dois dedos = mover/zoom.
    if (e.pointerType === "touch") {
      ed.toques.set(e.pointerId, s);
      if (ed.toques.size === 2) ed.toqueMulti = { t0: performance.now(), n: 2, ini: new Map(ed.toques), mexeu: false };
      else if (ed.toques.size === 3 && ed.toqueMulti && !ed.toqueMulti.mexeu) { ed.toqueMulti.n = 3; ed.toqueMulti.ini.set(e.pointerId, s); }
      if (ed.toques.size === 2) {
        cancelarGesto();
        const [a, b] = [...ed.toques.values()];
        ed.g = { tipo: "pinca", d0: Math.hypot(a.x - b.x, a.y - b.y), z0: ed.cam.z, c0: mundo((a.x + b.x) / 2, (a.y + b.y) / 2) };
        return;
      }
    }
    if (ed.g) return;
    ed.idPonteiro = e.pointerId;
    ed.sobre.setPointerCapture(e.pointerId);

    let f = ferramentaAtiva();
    if (e.button === 1 || (e.pointerType === "mouse" && e.button === 2)) f = "mao";
    // Ponta de borracha da caneta: borracha. Botão lateral: o que estiver em Configurações.
    if (e.pointerType === "pen" && (e.button === 5 || e.buttons & 32)) f = "borracha";
    else if (e.pointerType === "pen" && (e.button === 2 || e.buttons & 2)) {
      const acao = config.botaoCaneta || "borracha";
      if (acao !== "nada") f = acao;
    }

    switch (f) {
      case "mao":
        ed.g = { tipo: "pan", sx: s.x, sy: s.y, cx: ed.cam.x, cy: ed.cam.y };
        atualizarCursor();
        break;
      case "caneta":
      case "marca": {
        const marca = f === "marca";
        // Espessura pela pressão só se ligada em Configurações; o padrão é fixa.
        const pr = e.pointerType === "pen" && !marca && config.pressao;
        ed.sel.clear();
        atualizarContexto();
        ed.g = {
          tipo: "traco", marca, pr, cor: marca ? pref.marca.cor : pref.caneta.cor, larg: marca ? pref.marca.larg : pref.caneta.larg,
          pts: [p.x, p.y, pr ? pressao(e) : 0.5], ancora: s, forma: null, travado: false, estilo: marca ? null : pref.caneta.estilo,
        };
        reiniciarEspera();
        break;
      }
      case "borracha":
        ed.g = { tipo: "borracha", antes: ed.doc.els, ultimo: p };
        apagarEm(p, p);
        break;
      case "laser":
        ed.g = { tipo: "laser" };
        ed.laser.push([mundo(s.x, s.y)]);
        ed.laserFim = null; // voltou a desenhar: nada some por enquanto
        break;
      case "formas":
        ed.g = { tipo: "forma", item: F.BIBLIOTECA.find((i) => i.id === pref.formas.item) || F.BIBLIOTECA[4], x0: p.x, y0: p.y };
        break;
      case "texto": {
        const el = elementoEm(p.x, p.y, { travados: false });
        if (el && (el.t === "texto" || el.t === "nota" || el.t === "forma")) {
          editarTexto(el);
        } else {
          const tam = pref.texto.tam;
          editarTexto({ id: novoId(), t: "texto", x: p.x, y: p.y - tam * 0.65, txt: "", cor: corFixa(pref.texto.cor, p.x, p.y), tam }, true);
        }
        break;
      }
      case "nota": {
        const el = { id: novoId(), t: "nota", x: p.x - 110, y: p.y - 30, w: 220, h: 220, txt: "", cor: pref.nota.cor };
        aplicar([...ed.doc.els, el]);
        escolherFerramenta("selecionar");
        ed.sel = new Set([el.id]);
        editarTexto(el);
        break;
      }
      case "conector": {
        const el = elementoEm(p.x, p.y, { sem: (x) => x.t === "conector" });
        if (el) ed.g = { tipo: "conector", de: el, x1: p.x, y1: p.y, alvo: null };
        break;
      }
      case "selecionar":
      default: {
        const alca = alcaEm(s.x, s.y);
        if (alca) {
          iniciarRedimensionar(alca);
          break;
        }
        // Clicou dentro do retângulo da seleção (mesmo entre os traços ou sobre o PDF):
        // arrasta a seleção inteira, como no Freeform.
        const jaSel = selecionados().filter((x) => !x.trav);
        if (jaSel.length && !e.shiftKey) {
          const b = caixaDe(jaSel), folga = 8 / ed.cam.z;
          if (p.x >= b.x - folga && p.x <= b.x + b.w + folga && p.y >= b.y - folga && p.y <= b.y + b.h + folga) {
            ed.g = { tipo: "mover", x0: p.x, y0: p.y, antes: ed.doc.els, orig: new Map(jaSel.map((x) => [x.id, x])), mudou: false, alt: e.altKey };
            atualizarContexto();
            break;
          }
        }
        const el = elementoEm(p.x, p.y);
        if (el && !el.trav) {
          if (e.shiftKey) {
            ed.sel.has(el.id) ? ed.sel.delete(el.id) : ed.sel.add(el.id);
          } else if (!ed.sel.has(el.id)) {
            // Forma com desenho dentro: seleciona tudo junto, para arrastar de uma vez.
            ed.sel = new Set([el.id, ...conteudoDaForma(el).map((o) => o.id)]);
          }
          const moveis = selecionados().filter((x) => !x.trav);
          if (moveis.length && ed.sel.has(el.id)) {
            ed.g = { tipo: "mover", x0: p.x, y0: p.y, antes: ed.doc.els, orig: new Map(moveis.map((x) => [x.id, x])), mudou: false, alt: e.altKey };
          }
        } else {
          if (!e.shiftKey) ed.sel = new Set();
          // Em cima de um PDF travado: arrastar seleciona o que está escrito por cima;
          // um clique simples seleciona a página (para destravar).
          ed.g = { tipo: "laco", x0: p.x, y0: p.y, x1: p.x, y1: p.y, pts: [p.x, p.y], base: new Set(ed.sel), travado: el };
        }
        atualizarContexto();
      }
    }
    pedirSobre();
  }

  function pressao(e) {
    const p = e.pressure;
    return p > 0 ? p : 0.5;
  }

  function reiniciarEspera() {
    clearTimeout(ed.timerForma);
    if (pref.reconhecer !== "segurar") return;
    ed.timerForma = setTimeout(tentarForma, ESPERA_FORMA);
  }

  /** Segurou parado no fim do traço: vira forma (caneta) ou linha reta (marca-texto). */
  function tentarForma() {
    const g = ed && ed.g;
    if (!g || g.tipo !== "traco" || g.forma || g.travado) return;
    const xy = xyDe(g.pts);
    if (g.marca) {
      const reta = F.retificar(xy);
      if (reta) {
        g.pts = [reta[0], reta[1], 0.5, reta[2], reta[3], 0.5];
        g.travado = true;
      }
    } else {
      g.forma = F.reconhecer(xy, 14 / ed.cam.z);
    }
    pedirSobre();
  }

  function aoMover(e) {
    if (!ed) return;
    const s = posEvento(e);
    if (e.pointerType === "touch" && ed.toques.has(e.pointerId)) {
      ed.toques.set(e.pointerId, s);
      const tm = ed.toqueMulti, o = tm && tm.ini.get(e.pointerId);
      if (o && Math.hypot(s.x - o.x, s.y - o.y) > 14) tm.mexeu = true;
    }
    // Durante um gesto, só vale o ponteiro que começou (o mouse mexendo enquanto
    // a caneta escreve não pode puxar o traço).
    if (ed.g && ed.g.tipo !== "pinca" && e.pointerId !== ed.idPonteiro) return;
    ed.ponteiro = s;
    const g = ed.g;
    if (!g) {
      const f = ferramentaAtiva();
      if (f === "selecionar") {
        atualizarCursor(alcaEm(s.x, s.y));
        // Passando em cima de uma forma com desenho dentro: mostra o que vai junto.
        const p = mundo(s.x, s.y), el = elementoEm(p.x, p.y);
        const grupo = el && !ed.sel.has(el.id) ? conteudoDaForma(el) : [];
        const chave = grupo.length ? el.id + ":" + grupo.length : "";
        if (chave !== (ed.grupoChave || "")) {
          ed.grupoChave = chave;
          ed.grupoPassando = grupo.length ? [el, ...grupo] : null;
          pedirSobre();
        }
      }
      if (f === "conector") {
        const p = mundo(s.x, s.y);
        const el = elementoEm(p.x, p.y, { sem: (x) => x.t === "conector" });
        if (el !== ed.passando) { ed.passando = el; pedirSobre(); }
      }
      if (f === "borracha" || f === "laser") pedirSobre();
      return;
    }
    const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    const lista = eventos.length ? eventos : [e];
    switch (g.tipo) {
      case "pan":
        ed.cam.x = g.cx - (s.x - g.sx) / ed.cam.z;
        ed.cam.y = g.cy - (s.y - g.sy) / ed.cam.z;
        camMudou();
        break;
      case "pinca": {
        if (ed.toques.size < 2) break;
        const [a, b] = [...ed.toques.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        ed.cam.z = limitar((g.z0 * d) / (g.d0 || 1), ZOOM_MIN, ZOOM_MAX);
        ed.cam.x = g.c0.x - m.x / ed.cam.z;
        ed.cam.y = g.c0.y - m.y / ed.cam.z;
        camMudou();
        break;
      }
      case "traco": {
        // Já virou linha reta (segurando no fim): continuar mexendo sem levantar só move a
        // ponta final; o começo fica parado e a linha continua reta.
        if (g.travado) {
          if (g.marca) {
            const r = F.linhaReta({ x: g.pts[0], y: g.pts[1] }, mundo(s.x, s.y), 0);
            g.pts[3] = r.pts[2];
            g.pts[4] = r.pts[3];
            pedirSobre();
          }
          break;
        }
        if (g.forma && g.forma.k === "linha") {
          g.forma = F.linhaReta({ x: g.forma.pts[0], y: g.forma.pts[1] }, mundo(s.x, s.y), g.forma.s || 0);
          pedirSobre();
          break;
        }
        // Forma pronta e a caneta continua encostada: mexer estica/encolhe a forma (o lado
        // oposto ao da caneta fica parado), em vez de voltar a desenhar.
        // Círculo/elipse pronto fica como está: achatar ou mudar o tamanho só com o Selecionar.
        if (g.forma && g.forma.k === "elipse") break;
        if (g.forma) {
          if (!g.formaBase) {
            const b = F.caixaPartes(F.partes(g.forma, g.larg));
            const a = mundo(g.ancora.x, g.ancora.y);
            g.formaBase = {
              forma: g.forma, a, w: b.w, h: b.h,
              ox: a.x >= b.x + b.w / 2 ? b.x : b.x + b.w,
              oy: a.y >= b.y + b.h / 2 ? b.y : b.y + b.h,
            };
          }
          const B = g.formaBase, p = mundo(s.x, s.y);
          const min = 10 / ed.cam.z;
          const fator = (pv, av, o, tam) => {
            let den = av - o;
            if (Math.abs(den) < Math.max(tam * 0.5, min)) den = Math.sign(den || 1) * Math.max(tam * 0.5, min);
            // Passando do lado parado, a forma vira para o outro lado (espelha) em vez de travar.
            const f = 1 + (pv - av) / den;
            return Math.abs(f) < 0.02 ? (f < 0 ? -0.02 : 0.02) : f;
          };
          const sx = fator(p.x, B.a.x, B.ox, B.w), sy = fator(p.y, B.a.y, B.oy, B.h);
          g.forma = F.transformar(B.forma, (x, y) => [B.ox + (x - B.ox) * sx, B.oy + (y - B.oy) * sy], sx, sy);
          pedirSobre();
          break;
        }
        for (const ev of lista) {
          const q = posEvento(ev);
          const p = mundo(q.x, q.y);
          const n = g.pts.length;
          if (Math.hypot(p.x - g.pts[n - 3], p.y - g.pts[n - 2]) * ed.cam.z < 0.8) continue;
          // Pressão suavizada para o traço não "tremer" de largura.
          const pr = g.pr ? g.pts[n - 1] * 0.55 + pressao(ev) * 0.45 : 0.5;
          g.pts.push(p.x, p.y, pr);
        }
        if (Math.hypot(s.x - g.ancora.x, s.y - g.ancora.y) > 3) {
          if (g.forma && Math.hypot(s.x - g.ancora.x, s.y - g.ancora.y) > 14) g.forma = null;
          if (!g.forma) {
            g.ancora = s;
            reiniciarEspera();
          }
        }
        pedirSobre();
        break;
      }
      case "borracha": {
        const p = mundo(s.x, s.y);
        apagarEm(g.ultimo, p);
        g.ultimo = p;
        pedirSobre();
        break;
      }
      case "laser":
        for (const ev of lista) {
          const q = posEvento(ev);
          if (ed.laser.length) ed.laser[ed.laser.length - 1].push(mundo(q.x, q.y));
        }
        pedirSobre();
        break;
      case "forma": {
        const p = mundo(s.x, s.y);
        g.x1 = p.x;
        g.y1 = p.y;
        g.quadrada = e.shiftKey;
        pedirSobre();
        break;
      }
      case "conector": {
        const p = mundo(s.x, s.y);
        g.x1 = p.x;
        g.y1 = p.y;
        const alvo = elementoEm(p.x, p.y, { sem: (x) => x.t === "conector" || x.id === g.de.id });
        g.alvo = alvo;
        pedirSobre();
        break;
      }
      case "mover": {
        const p = mundo(s.x, s.y);
        let dx = p.x - g.x0, dy = p.y - g.y0;
        if (!g.mudou && Math.hypot(dx, dy) * ed.cam.z < 3) break;
        if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
        g.mudou = true;
        ed.doc.els = g.antes.map((el) => (g.orig.has(el.id) ? moverEl(g.orig.get(el.id), dx, dy) : el));
        pedirBase();
        pedirSobre();
        posicionarContexto();
        break;
      }
      case "redim":
        redimensionar(mundo(s.x, s.y), e.shiftKey !== g.proporcional);
        break;
      case "vertice": {
        const p = mundo(s.x, s.y), o = g.orig;
        const pts = o.g.pts.slice();
        pts[g.i * 2] = p.x;
        pts[g.i * 2 + 1] = p.y;
        const novo = { ...o, g: { ...o.g, pts } };
        ed.doc.els = g.antes.map((el) => (el.id === g.id ? novo : el));
        g.mudou = true;
        pedirBase();
        pedirSobre();
        posicionarContexto();
        break;
      }
      case "girar":
        girar(mundo(s.x, s.y), e.shiftKey);
        break;
      case "laco": {
        const p = mundo(s.x, s.y);
        g.x1 = p.x;
        g.y1 = p.y;
        const n = g.pts.length;
        if (Math.hypot(p.x - g.pts[n - 2], p.y - g.pts[n - 1]) * ed.cam.z >= 3) {
          g.pts.push(p.x, p.y);
          g.longe = Math.max(g.longe || 0, Math.hypot(p.x - g.x0, p.y - g.y0) * ed.cam.z);
          if ((n / 2) % 4 === 0) selecionarNoLaco(g);
        }
        pedirSobre();
        break;
      }
    }
  }

  function aoSoltar(e) {
    if (!ed) return;
    if (e.pointerType === "touch") {
      ed.toques.delete(e.pointerId);
      // Toque rápido com 2 dedos: desfaz. Com 3: refaz.
      const tm = ed.toqueMulti;
      if (tm && !ed.toques.size) {
        ed.toqueMulti = null;
        if (!tm.mexeu && performance.now() - tm.t0 < 350 && e.type !== "pointercancel") {
          if (tm.n === 3) refazer();
          else desfazer();
        }
      }
      if (ed.g && ed.g.tipo === "pinca") {
        if (ed.toques.size < 2) ed.g = null;
        return;
      }
    }
    const g = ed.g;
    if (!g) return;
    if (g.tipo !== "pinca" && e.pointerId !== undefined && e.pointerId !== ed.idPonteiro) return;
    clearTimeout(ed.timerForma);
    ed.g = null;
    if (g.tipo === "laser") ed.laserFim = performance.now();
    switch (g.tipo) {
      case "pan":
        atualizarCursor();
        break;
      case "traco":
        concluirTraco(g);
        break;
      case "borracha":
        if (ed.doc.els !== g.antes) {
          ed.hist.push(g.antes);
          ed.futuro = [];
          alterou();
        }
        break;
      case "forma": {
        let forma;
        const arrastou = g.x1 !== undefined && Math.hypot(g.x1 - g.x0, g.y1 - g.y0) * ed.cam.z >= 6;
        if (eLinha(g.item)) {
          // Linha/seta: vai de onde começou até onde soltou (clique simples: linha horizontal padrão).
          if (!arrastou) { const w = 150 / ed.cam.z; g.x0 -= w / 2; g.x1 = g.x0 + w; g.y1 = g.y0; }
          forma = gerarArrasto(g);
        } else {
          let b = arrastou ? caixaArrasto(g) : null;
          if (!b || b.w * ed.cam.z < 6 || b.h * ed.cam.z < 6) {
            const w = 150 / ed.cam.z, prop = g.item.quadrada ? 1 : g.item.proporcao || 1.4;
            b = { x: g.x0 - w / 2, y: g.y0 - w / prop / 2, w, h: w / prop };
          }
          forma = g.item.gerar(b.x, b.y, b.w, b.h);
        }
        const cb = F.caixaPartes(F.partes(forma, pref.formas.larg));
        const el = comEstilo({ id: novoId(), t: "forma", g: forma, cor: corFixa(pref.formas.cor, cb.x + cb.w / 2, cb.y + cb.h / 2), larg: pref.formas.larg, preench: 0 }, pref.formas.estilo);
        aplicar([...ed.doc.els, el]);
        escolherFerramenta("selecionar");
        ed.sel = new Set([el.id]);
        atualizarContexto();
        break;
      }
      case "conector":
        if (g.alvo) {
          aplicar([...ed.doc.els, { id: novoId(), t: "conector", de: g.de.id, para: g.alvo.id, cor: pref.conector.cor, larg: pref.conector.larg, s: 1 }]);
        }
        break;
      case "mover":
      case "redim":
      case "girar":
      case "vertice":
        if (g.mudou) {
          ed.hist.push(g.antes);
          ed.futuro = [];
          alterou();
        }
        break;
      case "laco": {
        const curto = (g.longe || 0) < 4;
        if (!curto) selecionarNoLaco(g);
        if (!curto && g.pts.length >= 6) {
          const b = caixaDosPts(g.pts);
          if (b.w * ed.cam.z > 12 && b.h * ed.cam.z > 12 && ed.doc.els.some((el) => el.pdf && cruzam(caixa(el), b))) ed.trecho = { pts: g.pts };
        }
        if (curto && g.travado) ed.sel = new Set([g.travado.id]);
        atualizarContexto();
        break;
      }
    }
    pedirSobre();
    posicionarContexto();
  }

  /** Ponto dentro do polígono (pts = [x, y, x, y, ...], fechado do último ao primeiro). */
  function dentroDoLaco(pts, x, y) {
    let dentro = false;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
    }
    return dentro;
  }

  /** Pontos de amostra de um elemento, para ver se ele está dentro do laço. */
  function amostrasDe(el) {
    const out = [];
    if (el.t === "traco") {
      const n = el.pts.length / 3, passo = Math.max(1, Math.floor(n / 40));
      for (let i = 0; i < n; i += passo) out.push(el.pts[i * 3], el.pts[i * 3 + 1]);
    } else if (el.t === "forma") {
      for (const pt of partesDe(el)) {
        const n = pt.pts.length / 2, passo = Math.max(1, Math.floor(n / 40));
        for (let i = 0; i < n; i += passo) out.push(pt.pts[i * 2], pt.pts[i * 2 + 1]);
      }
    }
    if (!out.length) {
      const b = caixa(el);
      out.push(b.x + b.w / 2, b.y + b.h / 2, b.x, b.y, b.x + b.w, b.y, b.x, b.y + b.h, b.x + b.w, b.y + b.h);
    }
    return out;
  }

  /** Seleciona o que está (quase todo) dentro do laço. */
  function selecionarNoLaco(g) {
    if (g.pts.length < 6) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < g.pts.length; i += 2) {
      x0 = Math.min(x0, g.pts[i]); x1 = Math.max(x1, g.pts[i]);
      y0 = Math.min(y0, g.pts[i + 1]); y1 = Math.max(y1, g.pts[i + 1]);
    }
    const r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    ed.sel = new Set(g.base);
    for (const el of ed.doc.els) {
      if (el.trav || !cruzam(caixa(el), r)) continue;
      const a = amostrasDe(el);
      let dentro = 0;
      for (let i = 0; i < a.length; i += 2) if (dentroDoLaco(g.pts, a[i], a[i + 1])) dentro++;
      if (dentro / (a.length / 2) >= 0.6) ed.sel.add(el.id);
    }
  }

  function cancelarGesto() {
    if (!ed.g) return;
    const g = ed.g;
    clearTimeout(ed.timerForma);
    if (g.antes && ed.doc.els !== g.antes) {
      ed.doc.els = g.antes;
      pedirBase();
    }
    if (g.tipo === "laser") ed.laserFim = performance.now();
    ed.g = null;
    pedirSobre();
  }

  const eLinha = (item) => item.grupo === "Linhas" && item.id !== "eixos";

  /** Forma sendo arrastada da biblioteca. Linhas seguem a direção do arrasto (com ímã a cada 45°; Shift prende). */
  function gerarArrasto(g) {
    if (!eLinha(g.item)) {
      const b = caixaArrasto(g);
      return g.item.gerar(b.x, b.y, b.w, b.h);
    }
    const dx = g.x1 - g.x0, dy = g.y1 - g.y0, L = Math.hypot(dx, dy);
    let ang = Math.atan2(dy, dx);
    const passo = Math.PI / 4, alvo = Math.round(ang / passo) * passo;
    if (g.quadrada || Math.abs(ang - alvo) < (5 * Math.PI) / 180) ang = alvo;
    return { ...g.item.gerar(0, 0, 1, 1), pts: [g.x0, g.y0, g.x0 + L * Math.cos(ang), g.y0 + L * Math.sin(ang)] };
  }

  function caixaArrasto(g) {
    let w = g.x1 - g.x0, h = g.y1 - g.y0;
    if (g.quadrada || g.item.quadrada) {
      const m = Math.max(Math.abs(w), Math.abs(h));
      w = Math.sign(w || 1) * m;
      h = Math.sign(h || 1) * m;
    }
    return { x: Math.min(g.x0, g.x0 + w), y: Math.min(g.y0, g.y0 + h), w: Math.abs(w), h: Math.abs(h) };
  }

  /** Suaviza a posição dos pontos (média móvel), mantendo as pontas. */
  function suavizar(pts) {
    const n = pts.length / 3;
    if (n < 4) return pts.slice();
    const out = pts.slice();
    for (let i = 1; i < n - 1; i++) {
      for (const k of [0, 1]) out[i * 3 + k] = (pts[(i - 1) * 3 + k] + 2 * pts[i * 3 + k] + pts[(i + 1) * 3 + k]) / 4;
    }
    return out;
  }

  /** "Tinta" automática em cima de PDF/imagem/nota fica escura de vez (o papel é claro nos dois fundos). */
  const TINTA_ESCURA = "#1b1e2a", TINTA_CLARA = "#eef2f8";

  /** Liga/desliga o fundo preto em todas as páginas dos PDFs selecionados; a tinta em cima acompanha. */
  function alternarFundoPreto() {
    const nomes = new Set(selecionados().filter((e) => e.pdf).map((e) => e.pdf));
    if (!nomes.size) return;
    const paginas = ed.doc.els.filter((e) => e.pdf && nomes.has(e.pdf));
    const ligar = !paginas.every((e) => e.escuro);
    const dentro = (el) => {
      const b = caixa(el), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      return paginas.some((p) => cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h);
    };
    const de = ligar ? TINTA_ESCURA : TINTA_CLARA, para = ligar ? TINTA_CLARA : TINTA_ESCURA;
    aplicar(ed.doc.els.map((e) => {
      if (e.pdf && nomes.has(e.pdf)) return { ...e, escuro: ligar };
      if ((e.t === "traco" || e.t === "forma" || e.t === "texto" || e.t === "conector") && (e.cor === de || e.cor === "auto") && dentro(e)) return { ...e, cor: para };
      return e;
    }));
  }

  function corFixa(c, x, y) {
    if (c !== "auto") return c;
    const papel = elementoEm(x, y, { sem: (e) => !(e.t === "imagem" || e.t === "nota") });
    if (!papel) return c;
    return papel.escuro ? TINTA_CLARA : TINTA_ESCURA;
  }

  /** Reta ou arco aberto: as pontas que caem perto da ponta/quina de outra forma grudam nela
   *  (ex.: o arco da meia-lua fecha certinho na reta da base). O arco é girado/esticado junto. */
  function grudarPontas(forma) {
    const aberta = forma.k === "linha" || (forma.k === "poli" && !forma.f);
    if (!aberta || !forma.pts || forma.pts.length < 4) return forma;
    const p = forma.pts, n = p.length;
    const A = { x: p[0], y: p[1] }, B = { x: p[n - 2], y: p[n - 1] };
    const tol = 28 / ed.cam.z;
    const alvos = [];
    for (const o of ed.doc.els) {
      if (o.t !== "forma" || o.trav || !o.g || !o.g.pts || (o.g.k !== "linha" && o.g.k !== "poli")) continue;
      const q = o.g.pts, m = q.length / 2;
      if (o.g.k === "poli" && m > 12) alvos.push({ x: q[0], y: q[1] }, { x: q[q.length - 2], y: q[q.length - 1] });
      else for (let i = 0; i < q.length; i += 2) alvos.push({ x: q[i], y: q[i + 1] });
    }
    const perto = (P) => {
      let melhor = null, d0 = tol;
      for (const a of alvos) {
        const d = Math.hypot(a.x - P.x, a.y - P.y);
        if (d < d0) { d0 = d; melhor = a; }
      }
      return melhor;
    };
    const A2 = perto(A) || A, B2 = perto(B) || B;
    if ((A2 === A && B2 === B) || Math.hypot(A2.x - B2.x, A2.y - B2.y) < tol) return forma;
    // Semelhança (gira + escala + move) que leva A→A2 e B→B2.
    const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy;
    if (d2 < 1e-6) return forma;
    const ex = B2.x - A2.x, ey = B2.y - A2.y;
    const re = (ex * dx + ey * dy) / d2, im = (ey * dx - ex * dy) / d2;
    const pts = [];
    for (let i = 0; i < n; i += 2) {
      const x = p[i] - A.x, y = p[i + 1] - A.y;
      pts.push(A2.x + x * re - y * im, A2.y + x * im + y * re);
    }
    return { ...forma, pts };
  }

  // ------------------------------------------------------- rabisco apaga
  /** O traço é um rabisco de apagar (zigue-zague de vai e volta, como riscar com força)? */
  function ehRabisco(xy, z) {
    const n = xy.length / 2;
    if (n < 12) return false;
    let comp = 0;
    for (let i = 2; i < xy.length; i += 2) comp += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]);
    let melhor = 0;
    // Conta as idas e voltas na direção em que o vai e vem é mais forte (testa vários ângulos).
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 12, c = Math.cos(a), s = Math.sin(a);
      let min = Infinity, max = -Infinity;
      const u = [];
      for (let i = 0; i < n; i++) { const v = xy[i * 2] * c + xy[i * 2 + 1] * s; u.push(v); if (v < min) min = v; if (v > max) max = v; }
      const ext = max - min;
      if (ext * z < 20) continue;
      const h = ext * 0.3;
      let dir = 0, alto = u[0], baixo = u[0], voltas = 0;
      for (const v of u) {
        if (dir >= 0) alto = Math.max(alto, v);
        if (dir <= 0) baixo = Math.min(baixo, v);
        if (dir >= 0 && v < alto - h) { if (dir > 0) voltas++; dir = -1; baixo = v; }
        else if (dir <= 0 && v > baixo + h) { if (dir < 0) voltas++; dir = 1; alto = v; }
      }
      if (voltas >= 4 && comp >= ext * 4) melhor = Math.max(melhor, voltas);
    }
    return melhor >= 4;
  }

  /** Rabisco por cima de algo: apaga o que ele cobre (traços e formas) e não fica no quadro. */
  function apagarComRabisco(g) {
    const xy = xyDe(g.pts);
    if (!ehRabisco(xy, ed.cam.z)) return false;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < xy.length; i += 2) {
      x0 = Math.min(x0, xy[i]); x1 = Math.max(x1, xy[i]);
      y0 = Math.min(y0, xy[i + 1]); y1 = Math.max(y1, xy[i + 1]);
    }
    const m = g.larg / 2 + 4 / ed.cam.z;
    const zona = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
    const tol = g.larg / 2 + 3 / ed.cam.z;
    // Pontos ao longo de todo o rabisco (um traço rápido tem pontos espaçados e pularia linhas finas).
    const denso = [];
    for (let i = 0; i < xy.length; i += 2) {
      if (i) {
        const ax = xy[i - 2], ay = xy[i - 1], d = Math.hypot(xy[i] - ax, xy[i + 1] - ay);
        const k = Math.ceil(d / tol);
        for (let j = 1; j < k; j++) denso.push(ax + ((xy[i] - ax) * j) / k, ay + ((xy[i + 1] - ay) * j) / k);
      }
      denso.push(xy[i], xy[i + 1]);
    }
    const alvos = new Set();
    for (const el of ed.doc.els) {
      if (el.trav || !(el.t === "traco" || el.t === "forma")) continue;
      const b = caixa(el);
      if (!cruzam(b, zona)) continue;
      // Precisa estar quase todo dentro da área riscada...
      const iw = Math.min(b.x + b.w, zona.x + zona.w) - Math.max(b.x, zona.x);
      const ih = Math.min(b.y + b.h, zona.y + zona.h) - Math.max(b.y, zona.y);
      const dentro = (Math.max(0, iw) * Math.max(0, ih)) / Math.max(1e-6, Math.max(b.w, 1) * Math.max(b.h, 1));
      if (dentro < 0.5) continue;
      // ...e o rabisco tem que passar por cima dele.
      let toca = false;
      for (let i = 0; i < denso.length && !toca; i += 2) toca = acerta(el, denso[i], denso[i + 1], tol, true);
      if (toca) alvos.add(el.id);
    }
    if (!alvos.size) return false; // rabisco no vazio: fica como desenho
    aplicar(ed.doc.els.filter((e) => !alvos.has(e.id) && !(e.t === "conector" && (alvos.has(e.de) || alvos.has(e.para)))));
    const desfaz = ANDROID ? "o botão desfazer volta" : "Ctrl+Z desfaz";
    avisar(`Rabisco apagou ${alvos.size === 1 ? "1 traço" : alvos.size + " traços"} (${desfaz})`);
    return true;
  }

  function concluirTraco(g) {
    if (!g.forma && !g.marca && apagarComRabisco(g)) return;
    let el;
    let forma = g.forma;
    if (!forma && !g.marca && pref.reconhecer === "soltar") forma = F.reconhecer(xyDe(g.pts), 14 / ed.cam.z);
    if (forma) forma = grudarPontas(forma);
    if (forma) {
      el = comEstilo({ id: novoId(), t: "forma", g: forma, cor: corFixa(g.cor, g.pts[0], g.pts[1]), larg: g.larg, preench: 0 }, g.estilo);
    } else {
      let pts = g.travado ? g.pts : suavizar(g.pts);
      if (pts.length === 3) pts = [pts[0], pts[1], pts[2], pts[0] + 0.01, pts[1], pts[2]];
      el = { id: novoId(), t: "traco", pts: pts.map((v) => Math.round(v * 100) / 100), cor: g.marca ? g.cor : corFixa(g.cor, pts[0], pts[1]), larg: g.larg };
      if (g.pr) el.pr = true;
      if (g.marca) el.marca = true;
      el = comEstilo(el, g.estilo);
    }
    // Marca-texto fica atrás da tinta, mas acima das páginas de PDF.
    if (g.marca) {
      let i = ed.doc.els.length;
      while (i > 0 && ed.doc.els[i - 1].t === "traco" && !ed.doc.els[i - 1].marca) i--;
      aplicar([...ed.doc.els.slice(0, i), el, ...ed.doc.els.slice(i)]);
    } else {
      aplicar([...ed.doc.els, el]);
    }
  }

  // ------------------------------------------------------------- borracha
  function apagarEm(de, ate) {
    const r = pref.borracha.larg / 2 / ed.cam.z;
    const passos = Math.max(1, Math.ceil(Math.hypot(ate.x - de.x, ate.y - de.y) / (r * 0.5)));
    const pontos = [];
    for (let i = 0; i <= passos; i++) pontos.push({ x: de.x + ((ate.x - de.x) * i) / passos, y: de.y + ((ate.y - de.y) * i) / passos });
    const zona = { x: Math.min(de.x, ate.x) - r, y: Math.min(de.y, ate.y) - r, w: Math.abs(ate.x - de.x) + 2 * r, h: Math.abs(ate.y - de.y) + 2 * r };
    const parcial = pref.borracha.modo === "parcial";
    let mudou = false;
    const novos = [];
    const apagados = new Set();
    const interiores = []; // formas pintadas acertadas só no meio (não na linha)
    for (const el of ed.doc.els) {
      if (el.trav || !(el.t === "traco" || el.t === "forma" || el.t === "conector") || !cruzam(caixa(el), zona)) {
        novos.push(el);
        continue;
      }
      if (el.t === "traco" && parcial) {
        const pedacos = cortarTraco(el, pontos, r);
        if (pedacos) {
          mudou = true;
          novos.push(...pedacos);
        } else {
          novos.push(el);
        }
        continue;
      }
      // Forma pintada acertada só no meio: decide depois (o que está escrito em cima sai primeiro).
      if (el.t === "forma" && el.preench && !pontos.some((p) => acerta(el, p.x, p.y, r, "linha"))) {
        if (pontos.some((p) => acerta(el, p.x, p.y, r, true)) && !temAlgoPorCima(el)) interiores.push(el.id);
        novos.push(el);
        continue;
      }
      // Forma sem preenchimento só apaga ao passar na linha: o que está escrito dentro dela sai primeiro.
      if (pontos.some((p) => acerta(el, p.x, p.y, r, true))) {
        mudou = true;
        apagados.add(el.id);
      } else {
        novos.push(el);
      }
    }
    // O meio de uma forma pintada só apaga se, nesta passada da borracha, nada por cima dela
    // foi apagado (senão apagar uma linha escrita dentro do triângulo levava o triângulo junto).
    const g = ed.g && ed.g.tipo === "borracha" ? ed.g : null;
    if (mudou && g) g.apagouOutro = true;
    if (!mudou && interiores.length && !(g && g.apagouOutro)) {
      for (const id of interiores) apagados.add(id);
      const fora = new Set(interiores);
      novos.splice(0, novos.length, ...novos.filter((e) => !fora.has(e.id)));
      mudou = true;
    }
    if (!mudou) return;
    ed.doc.els = apagados.size ? novos.filter((e) => !(e.t === "conector" && (apagados.has(e.de) || apagados.has(e.para)))) : novos;
    pedirBase();
  }

  /** Há traço, forma ou conector desenhado por cima desta forma (mais acima na pilha e encostando nela)? */
  function temAlgoPorCima(el) {
    const els = ed.doc.els, b = caixa(el);
    for (let i = els.indexOf(el) + 1; i < els.length; i++) {
      const o = els[i];
      if (!o.trav && (o.t === "traco" || o.t === "forma" || o.t === "conector") && cruzam(caixa(o), b)) return true;
    }
    return false;
  }

  /** Tira do traço os pontos dentro da borracha; devolve os pedaços que sobram (ou null se nada mudou). */
  function cortarTraco(el, pontos, r) {
    const m = r + el.larg * 0.35;
    const pts = el.pts;
    const n = pts.length / 3;
    const dentro = new Array(n).fill(false);
    let algum = false;
    for (let i = 0; i < n; i++) {
      const x = pts[i * 3], y = pts[i * 3 + 1];
      for (const p of pontos) {
        if (Math.abs(p.x - x) < m && Math.abs(p.y - y) < m && Math.hypot(p.x - x, p.y - y) < m) {
          dentro[i] = true;
          algum = true;
          break;
        }
      }
    }
    if (!algum) {
      // Segmentos longos (poucos pontos) que passam pela borracha.
      for (let i = 0; i < n - 1 && !algum; i++) {
        for (const p of pontos) {
          if (F.distSeg(p.x, p.y, pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 3], pts[i * 3 + 4]) < m) {
            const novos = subdividir(el, i);
            return cortarTraco(novos, pontos, r) || [el];
          }
        }
      }
      return null;
    }
    const pedacos = [];
    let atual = [];
    for (let i = 0; i < n; i++) {
      if (dentro[i]) {
        if (atual.length >= 6) pedacos.push(atual);
        atual = [];
      } else {
        atual.push(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      }
    }
    if (atual.length >= 6) pedacos.push(atual);
    return pedacos.map((p, i) => ({ ...el, id: i === 0 ? el.id + "_" + novoId().slice(-4) : novoId(), pts: p }));
  }

  /** Insere pontos intermediários no segmento i (para a borracha parcial cortar linhas retas). */
  function subdividir(el, i) {
    const pts = el.pts;
    const x1 = pts[i * 3], y1 = pts[i * 3 + 1], p1 = pts[i * 3 + 2];
    const x2 = pts[i * 3 + 3], y2 = pts[i * 3 + 4], p2 = pts[i * 3 + 5];
    const L = Math.hypot(x2 - x1, y2 - y1);
    const passo = Math.max(1, pref.borracha.larg / 4 / ed.cam.z);
    const k = Math.min(400, Math.ceil(L / passo));
    const meio = [];
    for (let j = 1; j < k; j++) meio.push(x1 + ((x2 - x1) * j) / k, y1 + ((y2 - y1) * j) / k, p1 + ((p2 - p1) * j) / k);
    return { ...el, pts: [...pts.slice(0, i * 3 + 3), ...meio, ...pts.slice(i * 3 + 3)] };
  }

  // ------------------------------------------------------- redimensionar
  function iniciarRedimensionar(alca) {
    const sel = selecionados().filter((e) => !e.trav);
    if (!sel.length) return;
    const b = caixaDe(sel);
    if (alca.vertice !== undefined) {
      ed.g = { tipo: "vertice", id: sel[0].id, i: alca.vertice, antes: ed.doc.els, orig: sel[0], mudou: false };
      return;
    }
    if (alca.id === "rot") {
      const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      const p = mundo(alca.x, alca.y);
      ed.g = { tipo: "girar", c, a0: Math.atan2(p.y - c.y, p.x - c.x), ang: 0, antes: ed.doc.els, orig: new Map(sel.map((e) => [e.id, e])), mudou: false };
      ed.sobre.style.cursor = "grabbing";
      return;
    }
    // Imagens e PDFs mantêm a proporção pelos cantos (Shift inverte).
    const proporcional = alca.id.length === 2 && sel.some((e) => e.t === "imagem" || e.t === "texto");
    ed.g = { tipo: "redim", alca: alca.id, b0: b, antes: ed.doc.els, orig: new Map(sel.map((e) => [e.id, e])), mudou: false, proporcional };
  }

  /** Gira a seleção em volta do centro (Shift: de 15 em 15 graus; perto de 0/90/180/270 encaixa). */
  function girar(p, passo15) {
    const g = ed.g;
    let ang = Math.atan2(p.y - g.c.y, p.x - g.c.x) - g.a0;
    ang = Math.atan2(Math.sin(ang), Math.cos(ang));
    const q = Math.PI / 12;
    if (passo15) ang = Math.round(ang / q) * q;
    else if (Math.abs(ang - Math.round(ang / (Math.PI / 2)) * (Math.PI / 2)) < (3 * Math.PI) / 180) ang = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
    g.ang = ang;
    g.mudou = true;
    ed.doc.els = g.antes.map((el) => (g.orig.has(el.id) ? girarEl(g.orig.get(el.id), g.c, ang) : el));
    pedirBase();
    pedirSobre();
  }

  function girarEl(el, c, ang) {
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const f = (x, y) => [c.x + (x - c.x) * cos - (y - c.y) * sin, c.y + (x - c.x) * sin + (y - c.y) * cos];
    if (el.t === "traco") return transformarEl(el, f, 1, 1);
    if (el.t === "forma") {
      let gf = el.g;
      if (gf.k === "solido" || gf.k === "eixos") gf = { k: "partes", ps: F.partes(gf, el.larg) };
      gf = F.transformar(gf, f, 1, 1);
      if (gf.k === "elipse") gf = { ...gf, a: (el.g.a || 0) + ang };
      return { ...el, g: gf };
    }
    if (el.t === "texto" || el.t === "nota" || el.t === "imagem") {
      // Não giram: só acompanham o centro da seleção.
      const b = caixa(el);
      const [nx, ny] = f(b.x + b.w / 2, b.y + b.h / 2);
      return moverEl(el, nx - (b.x + b.w / 2), ny - (b.y + b.h / 2));
    }
    return el;
  }

  function redimensionar(p, proporcional) {
    const g = ed.g;
    const b = g.b0;
    let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
    if (g.alca.includes("w")) x0 = Math.min(p.x, x1 - 4 / ed.cam.z);
    if (g.alca.includes("e")) x1 = Math.max(p.x, x0 + 4 / ed.cam.z);
    if (g.alca.includes("n")) y0 = Math.min(p.y, y1 - 4 / ed.cam.z);
    if (g.alca.includes("s")) y1 = Math.max(p.y, y0 + 4 / ed.cam.z);
    let sx = (x1 - x0) / (b.w || 1), sy = (y1 - y0) / (b.h || 1);
    if (proporcional && g.alca.length === 2) {
      const s = Math.max(sx, sy);
      sx = sy = s;
      if (g.alca.includes("w")) x0 = x1 - b.w * s; else x1 = x0 + b.w * s;
      if (g.alca.includes("n")) y0 = y1 - b.h * s; else y1 = y0 + b.h * s;
    }
    const f = (x, y) => [x0 + (x - b.x) * sx, y0 + (y - b.y) * sy];
    g.mudou = true;
    ed.doc.els = g.antes.map((el) => (g.orig.has(el.id) ? transformarEl(g.orig.get(el.id), f, sx, sy) : el));
    pedirBase();
    pedirSobre();
  }

  // ======================================================================
  // Roda do mouse, teclado, colar
  // ======================================================================
  function aoRolar(e) {
    if (!ed) return;
    e.preventDefault();
    const s = posEvento(e);
    const fator = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ed.h : 1;
    if (e.ctrlKey || e.metaKey) {
      zoomEm(Math.exp((-e.deltaY * fator) / 400), s.x, s.y);
    } else {
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
      ed.cam.x += (dx * fator) / ed.cam.z;
      ed.cam.y += (dy * fator) / ed.cam.z;
      camMudou();
    }
  }

  const digitando = (e) => {
    const t = e.target;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
  };

  function aoTeclar(e) {
    if (!ed || digitando(e) || !document.getElementById("modal-fundo").hidden) return;
    const k = e.key;
    const ctrl = e.ctrlKey || e.metaKey;
    if (k === " ") {
      e.preventDefault();
      if (!ed.espaco) { ed.espaco = true; atualizarCursor(); }
      return;
    }
    if (ctrl) {
      const kl = k.toLowerCase();
      const acoes = {
        z: () => (e.shiftKey ? refazer() : desfazer()),
        y: refazer,
        d: duplicar,
        a: selecionarTudo,
        c: () => copiar(),
        x: () => copiar(true),
        s: () => salvar({ miniatura: true }),
        0: () => definirZoom(1),
        "=": () => zoomEm(1.25),
        "+": () => zoomEm(1.25),
        "-": () => zoomEm(0.8),
        e: exportar,
        f: () => { const b = ed.raiz.querySelector('[data-acao="buscar"]'); if (b) popoverBusca(b); },
      };
      if (acoes[kl]) {
        e.preventDefault();
        acoes[kl]();
      }
      return;
    }
    if (e.altKey) return;
    if (k === "Tab") {
      e.preventDefault();
      alternarBarras();
      return;
    }
    if (ed.raiz.classList.contains("apresentando")) {
      if (k === "Escape") { apresentar(false); return; }
      const d = ["ArrowRight", "ArrowDown", "PageDown"].includes(k) ? 1 : ["ArrowLeft", "ArrowUp", "PageUp"].includes(k) ? -1 : 0;
      if (d && !ed.sel.size) {
        e.preventDefault();
        irParaPagina(limitar(paginaAtual() + d, 0, numPaginas(ed.doc.els, ed.doc.paginas) - 1));
        return;
      }
    }
    if (k === "Escape") {
      if (ed.g) cancelarGesto();
      else if (ed.sel.size) { ed.sel.clear(); atualizarContexto(); }
      else if (ed.ferramenta !== "selecionar") escolherFerramenta("selecionar");
      pedirSobre();
      return;
    }
    if (k === "Delete" || k === "Backspace") {
      e.preventDefault();
      apagarSelecao();
      return;
    }
    if (k === "!" || (e.shiftKey && e.code === "Digit1")) { enquadrar(caixaDe(ed.doc.els)); return; }
    if (k === "@" || (e.shiftKey && e.code === "Digit2")) { const s = selecionados(); if (s.length) enquadrar(caixaDe(s)); return; }
    if (k === "]") { ordem(1); return; }
    if (k === "[") { ordem(-1); return; }
    if (k === "+" || k === "=") { zoomEm(1.25); return; }
    if (k === "-") { zoomEm(0.8); return; }
    if (k === "?") { ajuda(); return; }
    if (k.startsWith("Arrow") && ed.sel.size) {
      e.preventDefault();
      const passo = (e.shiftKey ? 10 : 1) / ed.cam.z;
      const dx = k === "ArrowLeft" ? -passo : k === "ArrowRight" ? passo : 0;
      const dy = k === "ArrowUp" ? -passo : k === "ArrowDown" ? passo : 0;
      aplicar(ed.doc.els.map((el) => (ed.sel.has(el.id) && !el.trav ? moverEl(el, dx, dy) : el)));
      return;
    }
    // Números: cores da ferramenta atual.
    if (/^[1-9]$/.test(k) && !e.shiftKey) {
      const i = Number(k) - 1;
      const f = ed.ferramenta;
      const paleta = f === "marca" ? CORES_MARCA : f === "nota" ? CORES_NOTA : CORES.map((c) => c.c);
      const alvo = f === "formas" ? pref.formas : pref[f];
      if (alvo && "cor" in alvo && paleta[i]) {
        alvo.cor = paleta[i];
        if (ed) setTimeout(() => ed && atualizarCursor());
        gravarPref();
        desenharOpcoes();
      }
      return;
    }
    const kl = k.toLowerCase();
    const acao = ACOES_TECLA.find((a) => atalhos[a.id] === kl);
    if (!acao) return;
    if (acao.id !== "estilo" && acao.id !== "inserir") {
      e.preventDefault();
      escolherFerramenta(acao.id);
    } else if (acao.id === "estilo") {
      e.preventDefault();
      const alvo = ed.ferramenta === "formas" ? pref.formas : pref.caneta;
      alvo.estilo = proximoEstilo(alvo.estilo);
      gravarPref();
      if (ed.ferramenta !== "formas" && ed.ferramenta !== "caneta") escolherFerramenta("caneta");
      else desenharOpcoes();
      avisar(`Linha: ${NOMES_ESTILO[alvo.estilo]}`);
    } else {
      e.preventDefault();
      inserirArquivos();
    }
  }

  function aoSoltarTecla(e) {
    if (!ed) return;
    if (e.key === " ") {
      ed.espaco = false;
      atualizarCursor();
    }
  }

  async function aoColar(e) {
    if (!ed || digitando(e) || !document.getElementById("modal-fundo").hidden) return;
    const dados = e.clipboardData;
    if (!dados) return;
    const arquivo = [...dados.files].find((f) => f.type.startsWith("image/"));
    if (arquivo) {
      e.preventDefault();
      const ext = (arquivo.type.split("/")[1] || "png").replace("jpeg", "jpg");
      const base64 = await new Promise((ok, erro) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(String(leitor.result).split(",")[1]);
        leitor.onerror = erro;
        leitor.readAsDataURL(arquivo);
      });
      try {
        const arq = await invoke("salvar_imagem", { quadro: ed.id, base64, ext: ["png", "jpg", "gif", "webp", "bmp"].includes(ext) ? ext : "png" });
        await inserir({ itens: [{ tipo: "imagem", arq, nome: "imagem colada" }], erros: [] }, ed.ponteiro);
      } catch (erro) {
        avisar(String(erro), true);
      }
      return;
    }
    const texto = dados.getData("text/plain");
    if (texto === "[quadro]" || (!texto && Quadros.areaGlobal)) {
      e.preventDefault();
      colarInterno();
    } else if (texto && texto.trim()) {
      e.preventDefault();
      const p = ed.ponteiro ? mundo(ed.ponteiro.x, ed.ponteiro.y) : mundo(ed.w / 2, ed.h / 2);
      const el = { id: novoId(), t: "texto", x: p.x, y: p.y, txt: texto.trim(), cor: pref.texto.cor, tam: pref.texto.tam };
      aplicar([...ed.doc.els, el]);
      escolherFerramenta("selecionar");
      ed.sel = new Set([el.id]);
      atualizarContexto();
    }
  }

  // ======================================================================
  // PDFs e imagens
  // ======================================================================
  function carregando(texto) {
    const c = ed && ed.raiz.querySelector(".qd-carregando");
    if (!c) return;
    c.hidden = !texto;
    c.querySelector("span").textContent = texto || "";
  }

  async function importarCaminhos(caminhos, telaPos) {
    if (!ed) return;
    const id = ed.id;
    carregando(caminhos.some((c) => /\.pdf$/i.test(c)) ? "Convertendo o PDF…" : "Importando…");
    try {
      const r = await invoke("importar_arquivos", { quadro: id, caminhos });
      if (ed && ed.id === id) await inserir(r, telaPos);
    } catch (erro) {
      avisar(String(erro), true);
    } finally {
      carregando(null);
    }
  }

  // ---------------------------------------------------------------- arquivos pelo seletor do sistema (Android)
  /** Abre o seletor de arquivos do sistema e devolve os arquivos escolhidos. */
  function escolherNoSistema() {
    return new Promise((ok) => {
      const campo = document.createElement("input");
      campo.type = "file";
      campo.multiple = true;
      campo.accept = "application/pdf,image/*";
      campo.style.display = "none";
      document.body.appendChild(campo);
      campo.onchange = () => { ok([...campo.files]); campo.remove(); };
      campo.oncancel = () => { ok([]); campo.remove(); };
      campo.click();
    });
  }

  function paraBase64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  let pdfjs = null;
  async function carregarPdfJs() {
    if (!pdfjs) {
      pdfjs = await import("./pdfjs/pdf.min.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs/pdf.worker.min.mjs", location.href).href;
    }
    return pdfjs;
  }

  /** PDF → PNG de cada página com o pdf.js (mesma resolução do PC: 2 pixels por unidade do Windows). */
  async function converterPdfWeb(quadro, bytes, aoProgredir) {
    const lib = await carregarPdfJs();
    const base = new URL("pdfjs/", location.href).href;
    const tarefa = lib.getDocument({
      data: bytes, cMapUrl: base + "cmaps/", cMapPacked: true,
      standardFontDataUrl: base + "standard_fonts/", wasmUrl: base + "wasm/",
    });
    const doc = await tarefa.promise;
    const paginas = [];
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        aoProgredir && aoProgredir(i, doc.numPages);
        const pag = await doc.getPage(i);
        // Mesmas medidas do leitor de PDF do Windows: 1/96 de polegada (o pdf.js usa pontos, 1/72).
        const v1 = pag.getViewport({ scale: 96 / 72 });
        const escala = Math.min(2 * 96 / 72, 4096 / Math.max(v1.width, v1.height) * 96 / 72);
        const v = pag.getViewport({ scale: escala });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(v.width));
        canvas.height = Math.max(1, Math.round(v.height));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await pag.render({ canvas, canvasContext: ctx, viewport: v }).promise;
        const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
        const b64 = paraBase64(new Uint8Array(await blob.arrayBuffer()));
        const arq = await invoke("salvar_imagem", { quadro, base64: b64, ext: "png" });
        paginas.push({ arq, w: v1.width, h: v1.height });
        pag.cleanup();
      }
    } finally {
      tarefa.destroy();
    }
    return paginas;
  }

  /** Arquivos (objetos File) → o mesmo resultado que o comando importar_arquivos do PC. */
  async function importarArquivosWeb(arquivos, telaPos) {
    if (!ed || !arquivos.length) return;
    const id = ed.id;
    const r = { itens: [], erros: [] };
    try {
      for (const arq of arquivos) {
        const nome = arq.name || "arquivo";
        try {
          const bytes = new Uint8Array(await arq.arrayBuffer());
          if (/\.pdf$/i.test(nome) || arq.type === "application/pdf") {
            carregando("Convertendo o PDF…");
            const copia = bytes.slice(); // o pdf.js toma posse do buffer; a cópia é para achar o gabarito
            const paginas = await converterPdfWeb(id, bytes, (i, n) => carregando(`Convertendo o PDF… página ${i} de ${n}`));
            r.itens.push({ tipo: "pdf", nome, paginas, bytes: copia });
          } else if (/^image\//.test(arq.type) || /\.(png|jpe?g|gif|webp|bmp)$/i.test(nome)) {
            carregando("Importando…");
            let ext = (nome.match(/\.(png|jpe?g|gif|webp|bmp)$/i) || [])[1] || (arq.type.split("/")[1] || "png");
            ext = ext.toLowerCase().replace("jpeg", "jpg");
            const a = await invoke("salvar_imagem", { quadro: id, base64: paraBase64(bytes), ext });
            r.itens.push({ tipo: "imagem", arq: a, nome });
          } else {
            r.erros.push(`${nome}: tipo de arquivo não suportado (use PDF ou imagem)`);
          }
        } catch (erro) {
          r.erros.push(`${nome}: ${erro && erro.message ? erro.message : erro}`);
        }
      }
      if (ed && ed.id === id) await inserir(r, telaPos);
    } finally {
      carregando(null);
    }
  }

  async function inserirArquivos() {
    if (!ed) return;
    if (ANDROID) {
      await importarArquivosWeb(await escolherNoSistema());
      return;
    }
    const id = ed.id;
    carregando("Escolha o PDF ou a imagem…");
    try {
      const r = await invoke("escolher_arquivos", { quadro: id });
      if (r && ed && ed.id === id) await inserir(r);
    } catch (erro) {
      avisar(String(erro), true);
    } finally {
      carregando(null);
    }
  }

  async function inserir(r, telaPos) {
    for (const erro of r.erros || []) avisar(erro, true);
    if (!r.itens || !r.itens.length) return;
    const soltouEmCima = telaPos && telaPos.x >= 0;
    const centro = soltouEmCima ? mundo(telaPos.x, telaPos.y) : mundo(ed.w / 2, ed.h / 2);
    const paginas = [];
    const topo = [];
    let y = soltouEmCima ? centro.y : ed.cam.y + 40 / ed.cam.z;
    // PDF pelo botão num quadro que já tem coisas: vai para o lado, sem cobrir nada.
    // PDF: cada página vai numa página do quadro. Pelo botão, começa na primeira página livre;
    // arrastado, começa na página onde foi solto.
    const nAntes = numPaginas(ed.doc.els, ed.doc.paginas);
    let pagQuadro = soltouEmCima ? Math.max(0, Math.floor(centro.y / PAG_PASSO)) : paginaTemConteudo(nAntes - 1) ? nAntes : nAntes - 1;
    let deslocamento = 0;
    let primeira = null;
    for (const item of r.itens) {
      if (item.tipo === "pdf") {
        // Páginas lado a lado na vertical, como num leitor de PDF.
        item.paginas.forEach((p, i) => {
          // Página maior que A4 (ex.: slide deitado) é reduzida para caber na folha.
          const k = Math.min(1, PAG_W / p.w, PAG_H / p.h);
          const w = p.w * k, h = p.h * k;
          const el = { id: novoId(), t: "imagem", x: (PAG_W - w) / 2, y: pagQuadro * PAG_PASSO + (PAG_H - h) / 2, w, h, arq: p.arq, trav: true, pdf: item.nome, pag: i + 1 };
          if (config.pdfPreto) el.escuro = true; // "PDFs com fundo preto" ligado em Configurações
          pagQuadro++;
          paginas.push(el);
          if (!primeira) primeira = el;
        });
      } else {
        const img = imagem(item.arq);
        try { await img.decode(); } catch { /* mostra mesmo assim */ }
        const nw = img.naturalWidth || 400, nh = img.naturalHeight || 300;
        const maxW = Math.min(nw, (ed.w * 0.55) / ed.cam.z), maxH = (ed.h * 0.6) / ed.cam.z;
        const s = Math.min(1, maxW / nw, maxH / nh);
        const w = nw * s, h = nh * s;
        topo.push({ id: novoId(), t: "imagem", x: centro.x - w / 2 + deslocamento, y: centro.y - h / 2 + deslocamento, w, h, arq: item.arq });
        deslocamento += 30 / ed.cam.z;
      }
    }
    // Páginas de PDF ficam no fundo (acima de outras páginas), para escrever por cima.
    let i = 0;
    while (i < ed.doc.els.length && ed.doc.els[i].pdf) i++;
    aplicar([...ed.doc.els.slice(0, i), ...paginas, ...ed.doc.els.slice(i), ...topo], Math.max(nAntes, pagQuadro));
    // Procura o gabarito dentro dos PDFs importados (em segundo plano).
    for (const item of r.itens) if (item.tipo === "pdf") gabaritoDoImportado(item);
    if (primeira) {
      const z = ed.cam.z;
      ed.cam = { z, x: PAG_W / 2 - ed.w / 2 / z, y: Math.floor(primeira.y / PAG_PASSO) * PAG_PASSO - 40 / z };
      camMudou();
      escolherFerramenta("caneta");
    } else if (topo.length) {
      escolherFerramenta("selecionar");
      ed.sel = new Set(topo.map((e) => e.id));
      atualizarContexto();
    }
  }

  async function ouvirArquivos() {
    if (ouvindoArquivos || !window.__TAURI__ || !window.__TAURI__.event) return;
    ouvindoArquivos = true;
    const { listen } = window.__TAURI__.event;
    const naJanela = (pos) => {
      const r = window.devicePixelRatio || 1;
      return { x: pos.x / r, y: pos.y / r };
    };
    await listen("tauri://drag-enter", () => {
      if (ed) { ed.soltando = true; pedirSobre(); }
      else if (ui.aba === "quadros") document.querySelector(".qd-lista")?.classList.add("soltando");
    });
    await listen("tauri://drag-leave", () => {
      if (ed) { ed.soltando = false; pedirSobre(); }
      document.querySelector(".qd-lista")?.classList.remove("soltando");
    });
    await listen("tauri://drag-drop", async (ev) => {
      const caminhos = (ev.payload && ev.payload.paths) || [];
      document.querySelector(".qd-lista")?.classList.remove("soltando");
      if (ed) {
        ed.soltando = false;
        pedirSobre();
        const j = naJanela(ev.payload.position || { x: -1, y: -1 });
        const r = ed.sobre.getBoundingClientRect();
        await importarCaminhos(caminhos, { x: j.x - r.left, y: j.y - r.top });
      } else if (ui.aba === "quadros") {
        // Na lista: cada PDF vira um quadro novo com o nome do arquivo.
        const pdfs = caminhos.filter((c) => /\.pdf$/i.test(c));
        if (!pdfs.length) {
          avisar("Arraste um PDF para criar um quadro com ele.", true);
          return;
        }
        const nome = pdfs[0].split(/[\\/]/).pop().replace(/\.pdf$/i, "");
        try {
          const id = await invoke("criar_quadro", { nome });
          await abrir(id);
          await importarCaminhos(pdfs, null);
        } catch (erro) {
          avisar(String(erro), true);
        }
      }
    });
  }

  // ======================================================================
  // Gabarito: respostas lidas do PDF da lista (ou de um PDF de gabarito à parte),
  // consultadas pelo número da questão, sem ver as outras.
  // ======================================================================
  let gabLib = null;
  async function gabPdfJs() {
    if (!gabLib) {
      gabLib = await import("./pdfjs/pdf.min.mjs");
      gabLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs/pdf.worker.min.mjs", location.href).href;
    }
    return gabLib;
  }

  /** Abre o PDF no pdf.js; devolve a tarefa (tarefa.promise é o documento; tarefa.destroy() fecha). */
  async function gabAbrirPdf(bytes) {
    const lib = await gabPdfJs();
    const base = new URL("pdfjs/", location.href).href;
    // O pdf.js toma posse do buffer: passa uma cópia.
    return lib.getDocument({
      data: bytes.slice(), cMapUrl: base + "cmaps/", cMapPacked: true,
      standardFontDataUrl: base + "standard_fonts/", wasmUrl: base + "wasm/",
    });
  }

  async function gabLer(bytes, aoProgredir) {
    const tarefa = await gabAbrirPdf(bytes);
    try {
      return await Gabarito.analisarDocumento(await tarefa.promise, aoProgredir);
    } finally {
      tarefa.destroy();
    }
  }

  function gabBase64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  function gabEscolherPdf() {
    return new Promise((ok) => {
      const campo = document.createElement("input");
      campo.type = "file";
      campo.accept = "application/pdf,.pdf";
      campo.style.display = "none";
      document.body.appendChild(campo);
      campo.onchange = () => { ok(campo.files[0] || null); campo.remove(); };
      campo.oncancel = () => { ok(null); campo.remove(); };
      campo.click();
    });
  }

  const gabContar = (g) => (g.listas || []).reduce((a, s) => a + Object.keys(s.respostas).length, 0);
  const gabSemExt = (n) => String(n || "").replace(/\.pdf$/i, "");

  function gabGuardar(g) {
    const resto = (ed.doc.gabaritos || []).filter((x) => !(x.nome === g.nome && !!x.doQuadro === !!g.doQuadro));
    ed.doc.gabaritos = [...resto, g];
    agendarSalvar();
  }

  /** Depois de importar um PDF: procura o gabarito dentro dele, sem travar a tela. */
  /** PDFs que já estavam no quadro antes de o app achar gabaritos: procura o arquivo no computador
   *  (pelo nome) e lê o gabarito que vem dentro dele, sem precisar adicionar de novo. Uma vez por PDF. */
  let gabVerificando = false;
  async function verificarPdfsDoQuadro() {
    if (!ed || gabVerificando || !window.__TAURI__) return;
    const id = ed.id;
    const feitos = new Set([...(ed.doc.gabVerificados || []), ...gabs0().map((g) => g.nome)]);
    const nomes = [...new Set(ed.doc.els.filter((e) => e.pdf).map((e) => e.pdf))].filter((n) => !feitos.has(n));
    if (!nomes.length) return;
    gabVerificando = true;
    try {
      for (const nome of nomes) {
        let caminho = null;
        try { caminho = await invoke("achar_pdf", { nome, pastas: gabPastas() }); } catch { caminho = null; }
        if (!ed || ed.id !== id) return;
        if (caminho) {
          gabLembrarPasta(caminho);
          await gabaritoDoImportado({ nome, caminho });
          if (!ed || ed.id !== id) return;
        }
        // Mesmo sem achar, não procura de novo toda vez que abrir (dá para adicionar à mão no botão Gabarito).
        ed.doc.gabVerificados = [...new Set([...(ed.doc.gabVerificados || []), nome])];
        agendarSalvar();
      }
    } finally {
      gabVerificando = false;
    }
  }
  const gabs0 = () => (ed && ed.doc.gabaritos) || [];
  const gabPastas = () => { try { return JSON.parse(localStorage.getItem("quadro.pastasPdf") || "[]"); } catch { return []; } };
  function gabLembrarPasta(caminho) {
    const pasta = caminho.replace(/[\\/][^\\/]*$/, "");
    if (!pasta) return;
    localStorage.setItem("quadro.pastasPdf", JSON.stringify([pasta, ...gabPastas().filter((p) => p !== pasta)].slice(0, 12)));
  }

  async function gabaritoDoImportado(item) {
    const id = ed && ed.id;
    try {
      let bytes = item.bytes;
      if (!bytes && item.caminho) {
        gabLembrarPasta(item.caminho);
        bytes = new Uint8Array(await invoke("ler_pdf", { caminho: item.caminho }));
      }
      if (!bytes) return;
      const r = await gabLer(bytes);
      if (!ed || ed.id !== id) return;
      ed.doc.textos = { ...(ed.doc.textos || {}), [item.nome]: r.textos || [] };
      if (r.questoes && r.questoes.length) ed.doc.questoes = { ...(ed.doc.questoes || {}), [item.nome]: r.questoes };
      agendarSalvar();
      if (!r.listas.length) return;
      gabGuardar({ nome: item.nome, doQuadro: true, listas: r.listas });
      avisar(`Gabarito encontrado no PDF (${gabContar({ listas: r.listas })} respostas). Consulte pelo botão Gabarito.`);
      atualizarBotaoGabarito();
    } catch (erro) {
      console.warn("gabarito:", erro);
    }
  }

  /** Botão "Adicionar PDF": lê o gabarito; se for uma lista resolvida, guarda o PDF para mostrar as resoluções. */
  async function adicionarPdfGabarito(dado) {
    const arq = dado || (await gabEscolherPdf());
    if (!arq || !ed) return;
    const id = ed.id;
    const nome = arq.name || "gabarito.pdf";
    carregando("Lendo o gabarito…");
    try {
      const bytes = new Uint8Array(await arq.arrayBuffer());
      const r = await gabLer(bytes, (i, n) => carregando(`Lendo o gabarito… página ${i} de ${n}`));
      if (!ed || ed.id !== id) return;
      const nomesDoQuadro = new Set(ed.doc.els.filter((e) => e.pdf).map((e) => gabSemExt(e.pdf)));
      const doQuadro = nomesDoQuadro.has(gabSemExt(nome));
      const res = r.resolucoes && Object.values(r.resolucoes).some((q) => q.letra) && !doQuadro ? r.resolucoes : null;
      if (!r.listas.length && !res) {
        avisar("Não achei gabarito nesse PDF (nem lista de respostas, nem questões resolvidas).", true);
        return;
      }
      const g = { nome, doQuadro, listas: r.listas };
      if (res) {
        carregando("Guardando o PDF do gabarito…");
        g.arq = await invoke("guardar_pdf", { quadro: id, base64: gabBase64(bytes) });
        g.resolucoes = res;
        g.tamanhos = r.tamanhos;
      }
      gabGuardar(g);
      const partes = [];
      if (g.listas.length) partes.push(`${gabContar(g)} respostas`);
      if (res) partes.push(`${Object.keys(res).length} questões resolvidas`);
      avisar(`Gabarito adicionado: ${partes.join(" e ")}.`);
      atualizarBotaoGabarito();
    } catch (erro) {
      avisar("Não foi possível ler o PDF: " + (erro && erro.message ? erro.message : erro), true);
    } finally {
      carregando(null);
    }
  }

  /** Página do PDF que está no meio da tela (para escolher a lista certa quando a numeração recomeça). */
  function gabPaginaAtual() {
    const c = mundo(ed.w / 2, ed.h / 2);
    let melhor = null, d0 = Infinity;
    for (const el of ed.doc.els) {
      if (!el.pdf || !el.pag) continue;
      const d = c.y < el.y ? el.y - c.y : c.y > el.y + el.h ? c.y - el.y - el.h : 0;
      if (d < d0) { d0 = d; melhor = el; }
    }
    return melhor ? melhor.pag : 0;
  }

  const gabDocs = new Map(); // arq -> Promise<documento do pdf.js>
  function gabDocGuardado(arq) {
    if (!gabDocs.has(arq)) {
      const id = ed.id;
      gabDocs.set(arq, invoke("ler_pdf_quadro", { quadro: id, arq }).then((b) => gabAbrirPdf(new Uint8Array(b))).then((t) => t.promise));
    }
    return gabDocs.get(arq);
  }

  /** Desenha o trecho do PDF resolvido com a questão (do começo dela até a próxima). */
  async function gabDesenharResolucao(alvo, g, q, largura) {
    const doc = await gabDocGuardado(g.arq);
    const dpr = window.devicePixelRatio || 1;
    // PDF em duas colunas: recorta só a coluna da questão (a questão do lado não aparece junto).
    const xs = q.ini.x == null ? [] : Object.values(g.resolucoes || {}).map((o) => o.ini.x).filter((x) => x != null);
    const colDir = xs.filter((x) => x > q.ini.x + 150).sort((a, b) => a - b)[0];
    const colEsq = xs.some((x) => Math.abs(x - q.ini.x) > 150) ? Math.max(0, q.ini.x - 14) : 0;
    for (let p = q.ini.pag; p <= q.fim.pag; p++) {
      const pag = await doc.getPage(p);
      const v1 = pag.getViewport({ scale: 1 });
      // Topo e base do trecho nesta página, em pontos do PDF (y cresce para cima).
      let topo = p === q.ini.pag ? Math.min(v1.height, q.ini.y + 8) : v1.height;
      let base = p === q.fim.pag ? Math.max(0, q.fim.y) : 0;
      if (p === q.fim.pag && p !== q.ini.pag && topo - base < 90) continue; // a próxima começa logo no topo
      if (topo - base < 10) continue;
      const xa = colEsq, xb = colDir ? Math.min(v1.width, colDir - 8) : v1.width;
      const escala = (largura / (xb - xa)) * dpr;
      const v = pag.getViewport({ scale: escala });
      const cheio = document.createElement("canvas");
      cheio.width = Math.round(v.width);
      cheio.height = Math.round(v.height);
      const cx = cheio.getContext("2d");
      cx.fillStyle = "#fff";
      cx.fillRect(0, 0, cheio.width, cheio.height);
      await pag.render({ canvas: cheio, canvasContext: cx, viewport: v }).promise;
      const y0 = Math.round((v1.height - topo) * escala), y1 = Math.round((v1.height - base) * escala);
      const recorte = document.createElement("canvas");
      recorte.width = Math.round((xb - xa) * escala);
      recorte.height = Math.max(1, y1 - y0);
      recorte.getContext("2d").drawImage(cheio, -Math.round(xa * escala), -y0);
      recorte.style.width = `${largura}px`;
      recorte.className = "qd-gab-recorte";
      alvo.appendChild(recorte);
    }
  }

  /** Resolução com fundo preto: o que o quadro guardou, senão igual aos PDFs do quadro (ou à Configuração). */
  function gabPreto() {
    if (typeof ed.doc.gabPreto === "boolean") return ed.doc.gabPreto;
    const pdfs = ed.doc.els.filter((e) => e.pdf);
    return pdfs.length ? pdfs.some((e) => e.escuro) : !!config.pdfPreto;
  }

  /** Nome curto da matéria de uma lista: "Gabarito - Semana 01 - Álgebra - Conjuntos" → "Álgebra - Conjuntos".
   *  Se dois nomes ficam iguais (ex.: "GABARITO"), diferencia pela página. */
  function gabNomeMateria(a, todas) {
    const limpo = (t) => t.replace(/^(?:\d+(?:\.\d+)*\.?\s*)?gabarito\b[\s:–—-]*/i, "").replace(/^semana\s*\d+\s*[–—-]\s*/i, "").replace(/(?<=\p{L})-$/u, "…").trim();
    const nome = limpo(a.s.titulo) || a.s.titulo || "Lista";
    const repetido = todas.some((b) => b !== a && b.s !== a.s && limpo(b.s.titulo) === limpo(a.s.titulo));
    return repetido || nome === "Lista" || !limpo(a.s.titulo) ? `${nome} (pág. ${a.s.pag})` : nome;
  }

  function atualizarBotaoGabarito() {
    const b = ed && ed.raiz.querySelector('[data-acao="gabarito"]');
    if (b) b.classList.toggle("tem", !!(ed.doc.gabaritos && ed.doc.gabaritos.length));
  }

  // ---------------------------------------------------------------------
  // Estudo com o gabarito: acertei/errei, cronômetro, "revisar" e páginas marcadas.
  // Fica em ed.doc.estudo: { "<matéria>#<n>": { r: "c"|"e", t: segundos, rev: 1, nome, m } }.
  // ---------------------------------------------------------------------
  const gabEstudo = () => (ed.doc.estudo || (ed.doc.estudo = {}));
  const gabChaveQ = (m, g, n) => `${m || gabSemExt(g.nome) + "|res"}#${Number(n)}`;

  /** Liga/desliga um campo da questão (r, rev). Apaga a entrada que ficar vazia. */
  function gabMarcar(k, campo, valor, extra) {
    const est = gabEstudo();
    const q = { ...(est[k] || {}), ...extra };
    if (q[campo] === valor) {
      delete q[campo];
      if (campo === "r") { delete q.t; delete q.prox; delete q.nivel; delete q.d; }
    } else q[campo] = valor;
    if (q.r || q.rev) est[k] = q;
    else delete est[k];
    agendarSalvar();
    return est[k] || null;
  }

  // Cronômetro da lista: cada acertei/errei guarda o tempo desde a marca anterior.
  let cron = null; // { ini, acum, rodando, ultima }
  let cronTimer = 0;
  const cronAgora = () => (!cron ? 0 : cron.acum + (cron.rodando ? Date.now() - cron.ini : 0));
  function cronAlternar() {
    if (!cron) cron = { acum: 0, ini: Date.now(), rodando: true, ultima: 0 };
    else if (cron.rodando) { cron.acum += Date.now() - cron.ini; cron.rodando = false; }
    else { cron.ini = Date.now(); cron.rodando = true; }
    cronDesenhar();
  }
  function cronParar() {
    cron = null;
    cronDesenhar();
  }
  /** Segundos gastos na questão que acabou de ser marcada (null sem cronômetro). */
  function cronDaQuestao() {
    if (!cron) return null;
    const t = cronAgora(), d = t - cron.ultima;
    cron.ultima = t;
    return Math.round(d / 1000);
  }
  const fmtTempo = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
  };
  function cronDesenhar() {
    let c = ed && ed.raiz.querySelector(".qd-cron");
    if (!ed || !cron) {
      if (c) c.remove();
      clearInterval(cronTimer);
      cronTimer = 0;
      return;
    }
    if (!c) {
      c = document.createElement("div");
      c.className = "qd-cron";
      c.innerHTML = `${svg("relogio")}<span data-cron-tempo></span><small data-cron-q></small>
        <button class="qd-icone" data-cron-pausa title="Pausar / continuar"></button>
        <button class="qd-icone" data-cron-fim title="Parar o cronômetro">×</button>`;
      ed.raiz.querySelector(".qd-area").appendChild(c);
      c.querySelector("[data-cron-pausa]").onclick = cronAlternar;
      c.querySelector("[data-cron-fim]").onclick = cronParar;
    }
    const t = cronAgora();
    c.querySelector("[data-cron-tempo]").textContent = fmtTempo(t / 1000);
    c.querySelector("[data-cron-q]").textContent = `questão ${fmtTempo((t - cron.ultima) / 1000)}`;
    c.querySelector("[data-cron-pausa]").innerHTML = svg(cron.rodando ? "pausa" : "tocar");
    c.classList.toggle("pausado", !cron.rodando);
    if (!cronTimer) cronTimer = setInterval(cronDesenhar, 500);
  }

  /** Páginas do quadro marcadas para revisar (aparecem na barra de rolagem). */
  const gabMarcadores = () => ed.doc.marcadores || [];
  function alternarMarcador(pag) {
    const m = gabMarcadores();
    ed.doc.marcadores = m.includes(pag) ? m.filter((p) => p !== pag) : [...m, pag].sort((a, b) => a - b);
    agendarSalvar();
    atualizarRolagem(true);
  }

  /** Onde as questões começam nos PDFs do quadro (para "Ir à questão"). Os quadros antigos não têm:
   *  procura o PDF no computador pelo nome e lê. */
  const gabTentados = new Set(); // PDFs que não foram achados no computador (não procura de novo)
  async function gabGarantirQuestoes(comTexto) {
    const qs = ed.doc.questoes || {}, tx = ed.doc.textos || {};
    const nomes = [...new Set(ed.doc.els.filter((e) => e.pdf).map((e) => e.pdf))]
      .filter((n) => (!qs[n] || (comTexto && !tx[n])) && !gabTentados.has(ed.id + "|" + n));
    if (!nomes.length || !window.__TAURI__) return;
    const id = ed.id;
    carregando(comTexto ? "Lendo o texto dos PDFs…" : "Procurando as questões no PDF…");
    try {
      for (const nome of nomes) {
        let caminho = null;
        try { caminho = await invoke("achar_pdf", { nome, pastas: gabPastas() }); } catch { caminho = null; }
        if (!caminho) { gabTentados.add(id + "|" + nome); continue; }
        const r = await gabLer(new Uint8Array(await invoke("ler_pdf", { caminho })));
        if (!ed || ed.id !== id) return;
        ed.doc.questoes = { ...(ed.doc.questoes || {}), [nome]: r.questoes || [] };
        ed.doc.textos = { ...(ed.doc.textos || {}), [nome]: r.textos || [] };
        agendarSalvar();
      }
    } catch (erro) {
      console.warn("questões:", erro);
    } finally {
      carregando(null);
    }
  }

  /** Leva a tela até o começo da questão n no PDF do quadro. prim: a resposta (lista) escolhida. */
  async function gabIrQuestao(n, prim) {
    await gabGarantirQuestoes();
    if (!ed) return false;
    const loc = gabLocalQuestao(n, prim);
    if (!loc) return false;
    mostrarNoQuadro(loc.el, loc.y);
    return true;
  }

  // ---------------------------------------------------------------------
  // Revisão espaçada: errou → volta amanhã; acertando na revisão → 3 dias, 7 dias, e sai.
  // ---------------------------------------------------------------------
  const INTERVALOS = [1, 3, 7];
  const dataLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hoje = () => dataLocal(new Date());
  const somaDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dataLocal(d); };
  const vencida = (q) => !!(q && q.prox && q.prox <= hoje());

  /** Acertei/errei de verdade (não o desmarcar): guarda o dia e agenda a revisão. */
  function gabRegistrar(k, r, extra) {
    const est = gabEstudo();
    const q = { ...(est[k] || {}), ...extra, r, d: hoje() };
    if (r === "e") {
      q.nivel = 0;
      q.prox = somaDias(INTERVALOS[0]);
      q.erros = (q.erros || 0) + 1;
    } else if (q.prox) {
      q.nivel = (q.nivel || 0) + 1;
      if (q.nivel >= INTERVALOS.length) { delete q.prox; delete q.nivel; }
      else q.prox = somaDias(INTERVALOS[q.nivel]);
    }
    est[k] = q;
    agendarSalvar();
    return q;
  }

  /** A lista {g, s} de uma chave "arquivo|página|título" (a mesma do painel). */
  function gabAcharLista(m) {
    for (const g of gabs0()) for (const s of g.listas || []) if (`${g.nome}|${s.pag}|${s.titulo}` === m) return { g, s };
    return null;
  }
  /** Resposta da questão n (da lista, ou a letra marcada na resolução). */
  function gabResposta(n, prim) {
    if (prim && prim.s) return prim.s.respostas[String(Number(n))] || "";
    for (const g of gabs0()) if (g.resolucoes && g.resolucoes[String(Number(n))]) return g.resolucoes[String(Number(n))].letra || "";
    return "";
  }

  // ---------------------------------------------------------------------
  // Onde a questão está no quadro (para ir até ela e para o caderno de erros)
  // ---------------------------------------------------------------------
  /** Começo (e fim) da questão n nos PDFs do quadro: { el, y, y2, x, w }. */
  function gabLocalQuestao(n, prim) {
    const qs = ed.doc.questoes || {};
    const nomes = [...new Set(ed.doc.els.filter((e) => e.pdf).map((e) => e.pdf))];
    const daLista = prim && prim.g && prim.g.doQuadro ? nomes.find((x) => gabSemExt(x) === gabSemExt(prim.g.nome)) : null;
    const ordem = daLista ? [daLista, ...nomes.filter((x) => x !== daLista)] : nomes;
    for (const nome of ordem) {
      const todas = qs[nome] || [];
      let cand = todas.filter((q) => q[0] === Number(n));
      if (nome === daLista && prim.s) {
        // A questão vem antes do gabarito da sua matéria e depois do gabarito da matéria anterior.
        const antes = prim.g.listas.map((s) => s.pag).filter((p) => p < prim.s.pag);
        const ini = antes.length ? Math.max(...antes) : 0;
        const dentro = cand.filter((q) => q[1] > ini && q[1] <= prim.s.pag);
        const antesDoGab = dentro.filter((q) => q[1] < prim.s.pag);
        cand = antesDoGab.length ? antesDoGab : dentro.length ? dentro : cand;
      }
      for (const q of cand) {
        const el = ed.doc.els.find((e) => e.pdf === nome && e.pag === q[1]);
        if (!el) continue;
        const col = q[3] || 0;
        const duasColunas = todas.some((o) => o[1] === q[1] && o[3] === 1);
        // Fim: a próxima questão na mesma coluna desta página; senão, o pé da página.
        const i = todas.indexOf(q);
        const prox = todas.slice(i + 1).find((o) => o[1] === q[1] && (o[3] || 0) === col && o[2] > q[2]);
        const f2 = prox ? prox[2] : 0.96;
        const x = duasColunas && col === 1 ? el.x + el.w / 2 : el.x;
        const w = duasColunas ? el.w / 2 : el.w;
        return { el, y: el.y + q[2] * el.h, y2: el.y + f2 * el.h, x, w };
      }
    }
    return null;
  }

  /** Leva a tela até o ponto y (com x dentro de el) e pisca uma faixa amarela. */
  function mostrarNoQuadro(el, y, margem = 50) {
    ed.cam.y = y - margem / ed.cam.z;
    const vw = ed.w / ed.cam.z;
    if (el.x < ed.cam.x || el.x + el.w > ed.cam.x + vw) ed.cam.x = el.w <= vw ? el.x + el.w / 2 - vw / 2 : el.x - 20 / ed.cam.z;
    ed.destaque = { x: el.x, y, w: el.w, ate: performance.now() + 1600 };
    camMudou();
    setTimeout(() => ed && pedirSobre(), 1650);
  }

  // ---------------------------------------------------------------------
  // Caderno de erros: a questão errada vai (como imagem) para o quadro "Caderno de erros"
  // ---------------------------------------------------------------------
  const NOME_CADERNO = "Caderno de erros";
  async function gabParaCaderno(n, prim, nomeLista) {
    try {
      await gabGarantirQuestoes();
      if (!ed) return;
      const loc = gabLocalQuestao(n, prim);
      if (!loc) { avisar(`Não achei a questão ${n} no PDF para mandar ao caderno de erros.`, true); return; }
      const y0 = loc.y - 6, y1 = Math.max(loc.y2, loc.y + 60);
      const r = { x: loc.x, y: y0, w: loc.w, h: y1 - y0 };
      await carregarImagens(ed.doc.els.filter((el) => cruzam(caixa(el), r)));
      const { canvas } = imagemDoTrecho([r.x, r.y, r.x + r.w, r.y, r.x + r.w, r.y + r.h, r.x, r.y + r.h]);
      const lista = await invoke("listar_quadros");
      const cad = lista.find((q) => q.nome === NOME_CADERNO);
      const id = cad ? cad.id : await invoke("criar_quadro", { nome: NOME_CADERNO });
      if (ed && ed.id === id) { avisar("Isso já é o caderno de erros.", true); return; }
      const q = await invoke("abrir_quadro", { id });
      let doc = {};
      try { doc = q && q.dados ? JSON.parse(q.dados) : {}; } catch { doc = {}; }
      doc.els = Array.isArray(doc.els) ? doc.els : [];
      const arq = await invoke("salvar_imagem", { quadro: id, base64: canvas.toDataURL("image/png").split(",")[1], ext: "png" });
      let y = 40;
      for (const el of doc.els) { const b = caixa(el); y = Math.max(y, b.y + b.h + 36); }
      const w = Math.min(PAG_W - 80, r.w), h = r.h * (w / r.w);
      const pg = Math.floor(y / PAG_PASSO);
      if (y + 44 + h > pg * PAG_PASSO + PAG_H - 30) y = (pg + 1) * PAG_PASSO + 40;
      const resposta = gabResposta(n, prim);
      const origem = ed ? ` · ${ed.nome}` : "";
      doc.els.push(
        { id: novoId(), t: "texto", x: 40, y, txt: `${nomeLista || "Questão"} · questão ${n}${resposta ? ` · resposta: ${resposta}` : ""}${origem} · ${hoje().split("-").reverse().join("/")}`, cor: "auto", tam: 18 },
        { id: novoId(), t: "imagem", x: 40, y: y + 40, w, h, arq },
      );
      doc.paginas = Math.max(doc.paginas || 1, Math.floor((y + 40 + h) / PAG_PASSO) + 1);
      const texto = doc.els.filter((e) => e.txt).map((e) => e.txt).join(" · ").slice(0, 20000);
      await invoke("salvar_quadro", { id, dados: JSON.stringify(doc), miniatura: "", texto, editado: true });
      avisar(`Questão ${n} foi para o ${NOME_CADERNO}.`);
    } catch (erro) {
      avisar("Não foi possível mandar ao caderno de erros: " + (erro && erro.message ? erro.message : erro), true);
    }
  }

  // ---------------------------------------------------------------------
  // Sessão: refazer as erradas / simulado (barra flutuante: dá para escrever no quadro)
  // ---------------------------------------------------------------------
  let sessao = null; // { tipo, nome, itens: [{ n, m, prim, nome }], i, res: [], fim, mostrou, timer }
  const LETRA = /^\s*([A-Ea-e])\s*$/;

  function iniciarSessao(tipo, nome, itens, minutos) {
    if (!itens.length) { avisar("Nenhuma questão para isso.", true); return; }
    fecharPopovers();
    sessao = { tipo, nome, itens, i: 0, res: [], fim: minutos ? Date.now() + minutos * 60000 : 0, mostrou: false };
    if (!cron) cronAlternar();
    else if (cron.ultima !== undefined) cron.ultima = cronAgora();
    clearInterval(sessaoTimer);
    sessaoTimer = setInterval(() => {
      if (!sessao || !ed) return;
      if (sessao.fim && Date.now() >= sessao.fim) { avisar("Acabou o tempo do simulado."); terminarSessao(); return; }
      const t = ed.raiz.querySelector("[data-ses-tempo]");
      if (t && sessao.fim) t.textContent = fmtTempo((sessao.fim - Date.now()) / 1000);
    }, 500);
    irItemSessao();
  }
  let sessaoTimer = 0;

  function irItemSessao() {
    if (!sessao || !ed) return;
    sessao.mostrou = false;
    const it = sessao.itens[sessao.i];
    gabIrQuestaoSilencioso(it.n, it.prim);
    desenharSessao();
  }
  async function gabIrQuestaoSilencioso(n, prim) {
    await gabGarantirQuestoes();
    if (!ed) return;
    const loc = gabLocalQuestao(n, prim);
    if (loc) mostrarNoQuadro(loc.el, loc.y, 150); // abaixo da barra da sessão
  }

  function desenharSessao(retorno) {
    let b = ed && ed.raiz.querySelector(".qd-sessao");
    if (!ed || !sessao) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement("div");
      b.className = "qd-sessao";
      ed.raiz.querySelector(".qd-area").appendChild(b);
    }
    const it = sessao.itens[sessao.i];
    const resp = gabResposta(it.n, it.prim);
    const letra = (resp.match(LETRA) || [])[1];
    const titulo = `${sessao.tipo === "simulado" ? "Simulado" : "Refazer"} · ${esc(sessao.nome)}`;
    let acoes;
    if (retorno) acoes = `<span class="qd-ses-retorno ${retorno.ok ? "certo" : "errado"}">${retorno.ok ? "✓ Certo" : `✗ Era ${esc(retorno.resp || "?")}`}</span>`;
    else if (letra) acoes = ["A", "B", "C", "D", "E"].map((l) => `<button class="qd-chip" data-ses-letra="${l}">${l}</button>`).join("");
    else if (!sessao.mostrou) acoes = `<button class="qd-chip" data-ses-ver>Ver resposta</button>`;
    else acoes = `<b class="qd-ses-resp">${esc(resp || "veja no PDF")}</b><button class="qd-chip certo" data-ses-r="c">✓ Acertei</button><button class="qd-chip errado" data-ses-r="e">✗ Errei</button>`;
    b.innerHTML = `<div class="qd-ses-topo"><small>${titulo}</small><small>${sessao.i + 1}/${sessao.itens.length}</small>
        ${sessao.fim ? `<small data-ses-tempo>${fmtTempo((sessao.fim - Date.now()) / 1000)}</small>` : ""}
        <button class="qd-icone" data-ses-fim title="Terminar">×</button></div>
      <div class="qd-ses-linha"><b>Questão ${esc(it.n)}</b>${it.nome && it.nome !== sessao.nome ? `<small>${esc(it.nome)}</small>` : ""}
        <span class="qd-ses-acoes">${acoes}</span>
        ${retorno ? "" : `<button class="qd-link" data-ses-pular>Pular</button>`}</div>`;
    b.querySelector("[data-ses-fim]").onclick = () => terminarSessao();
    const ver = b.querySelector("[data-ses-ver]");
    if (ver) ver.onclick = () => { sessao.mostrou = true; desenharSessao(); };
    const pular = b.querySelector("[data-ses-pular]");
    if (pular) pular.onclick = () => responderSessao(null);
    b.querySelectorAll("[data-ses-letra]").forEach((x) => (x.onclick = () => responderSessao(x.dataset.sesLetra.toUpperCase() === letra.toUpperCase() ? "c" : "e", resp)));
    b.querySelectorAll("[data-ses-r]").forEach((x) => (x.onclick = () => responderSessao(x.dataset.sesR, resp)));
  }

  function responderSessao(r, resp) {
    if (!sessao) return;
    const it = sessao.itens[sessao.i];
    const t = cronDaQuestao();
    if (r) {
      gabRegistrar(it.k, r, t != null ? { nome: it.nome, t } : { nome: it.nome });
      if (r === "e" && pref.gabCaderno) gabParaCaderno(it.n, it.prim, it.nome);
    }
    sessao.res.push({ n: it.n, nome: it.nome, r, t });
    const seguir = () => {
      if (!sessao) return;
      sessao.i++;
      if (sessao.i >= sessao.itens.length) terminarSessao();
      else irItemSessao();
    };
    if (r && sessao.itens.length) {
      desenharSessao({ ok: r === "c", resp });
      setTimeout(seguir, r === "c" ? 700 : 1400);
    } else seguir();
  }

  function terminarSessao() {
    if (!sessao) return;
    const s = sessao;
    sessao = null;
    clearInterval(sessaoTimer);
    desenharSessao();
    const feitas = s.res.filter((x) => x.r);
    if (!feitas.length) return;
    const certas = feitas.filter((x) => x.r === "c").length;
    const tempo = feitas.reduce((a, x) => a + (x.t || 0), 0);
    const erradas = s.res.filter((x) => x.r === "e");
    const puladas = s.itens.length - feitas.length;
    const m = abrirModal(`<h2>${s.tipo === "simulado" ? "Resultado do simulado" : "Refazer: resultado"}</h2>
      <p class="subtitulo">${esc(s.nome)}</p>
      <div class="qd-res-placar"><b>${certas}/${feitas.length}</b><span>${Math.round((100 * certas) / feitas.length)}% de acerto</span>
        ${tempo ? `<span>${fmtTempo(tempo)} · ${fmtTempo(tempo / feitas.length)} por questão</span>` : ""}
        ${puladas ? `<span>${puladas} não respondida(s)</span>` : ""}</div>
      ${erradas.length ? `<p>Erradas (voltam para revisão amanhã): <b>${erradas.map((x) => esc(x.n)).join(", ")}</b></p>` : "<p>Nenhuma errada. 🎉</p>"}
      <div class="rodape-modal"><button class="botao primario" data-fechar>Fechar</button></div>`);
    m.querySelector("[data-fechar]").onclick = fecharModal;
  }

  /** Questões para refazer de uma matéria: as erradas e as com revisão vencida. */
  function itensRefazer(m) {
    const est = gabEstudo(), itens = [];
    const prim = m && !m.endsWith("|res") ? gabAcharLista(m) : null;
    for (const [k, q] of Object.entries(est)) {
      const i = k.lastIndexOf("#");
      if (k.slice(0, i) !== m) continue;
      if (q.r === "e" || vencida(q)) itens.push({ k, n: k.slice(i + 1), prim, nome: q.nome });
    }
    return itens.sort((a, b) => Number(a.n) - Number(b.n));
  }

  /** Formulário do simulado (dentro do painel do gabarito). */
  function formSimulado(corpo, voltar) {
    const listas = [];
    for (const g of gabs0()) for (const s of g.listas || []) listas.push({ g, s });
    if (!listas.length) { avisar("O simulado precisa de um gabarito com lista de respostas.", true); return; }
    corpo.innerHTML = `<div class="qd-sim">
      <label>Matéria<select data-sim-lista>${listas.length > 1 ? `<option value="-1">Todas</option>` : ""}${listas.map((a, i) => `<option value="${i}">${esc(gabNomeMateria(a, listas))} (${Object.keys(a.s.respostas).length})</option>`).join("")}</select></label>
      <label>Questões<input type="number" min="1" max="200" value="10" data-sim-n></label>
      <label>Tempo (min)<input type="number" min="0" max="600" value="30" data-sim-min></label>
      <div class="qd-sim-botoes"><button class="botao fantasma" data-sim-voltar>Voltar</button><button class="botao primario" data-sim-ir>Começar</button></div>
      <p class="qd-dica">As questões são sorteadas e a tela vai até cada uma. Responda na barrinha do topo (dá para escrever no quadro enquanto isso).</p></div>`;
    corpo.querySelectorAll("input, select").forEach((c) => (c.onkeydown = (e) => e.stopPropagation()));
    corpo.querySelector("[data-sim-voltar]").onclick = voltar;
    corpo.querySelector("[data-sim-ir]").onclick = () => {
      const i = Number(corpo.querySelector("[data-sim-lista]").value);
      const escolhidas = i < 0 ? listas : [listas[i]];
      const todas = [];
      for (const a of escolhidas) {
        const m = `${a.g.nome}|${a.s.pag}|${a.s.titulo}`;
        const nome = gabNomeMateria(a, listas);
        for (const n of Object.keys(a.s.respostas)) todas.push({ k: `${m}#${Number(n)}`, n, prim: a, nome });
      }
      for (let j = todas.length - 1; j > 0; j--) { const k = Math.floor(Math.random() * (j + 1)); [todas[j], todas[k]] = [todas[k], todas[j]]; }
      const qtd = limitar(Number(corpo.querySelector("[data-sim-n]").value) || 10, 1, todas.length);
      const ordem = (a) => listas.findIndex((x) => x === a.prim) * 1000 + Number(a.n);
      const itens = todas.slice(0, qtd).sort((a, b) => ordem(a) - ordem(b));
      const min = Number(corpo.querySelector("[data-sim-min]").value) || 0;
      iniciarSessao("simulado", i < 0 ? "Todas as matérias" : gabNomeMateria(listas[i], listas), itens, min);
    };
  }

  // ---------------------------------------------------------------------
  // Busca no texto dos PDFs (e nos textos escritos no quadro)
  // ---------------------------------------------------------------------
  const semAcento = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function popoverBusca(botao) {
    popover(botao, `<h4>Buscar no quadro</h4>
      <label class="qd-gab-busca"><input type="text" autocomplete="off" placeholder="Palavra ou trecho (PDFs e textos)"></label>
      <div class="qd-busca-res" data-busca-res><span class="qd-dica">Digite pelo menos 2 letras.</span></div>`, async (pop) => {
      pop.classList.add("qd-pop-gab");
      const campo = pop.querySelector("input"), res = pop.querySelector("[data-busca-res]");
      campo.onkeydown = (e) => { if (e.key === "Escape") fecharPopovers(); e.stopPropagation(); };
      setTimeout(() => campo.focus(), 30);
      const faltam = () => [...new Set(ed.doc.els.filter((e) => e.pdf).map((e) => e.pdf))].some((n) => !(ed.doc.textos || {})[n]);
      if (faltam()) {
        res.innerHTML = `<span class="qd-dica">Lendo o texto dos PDFs…</span>`;
        await gabGarantirQuestoes(true);
        if (!pop.isConnected) return;
        res.innerHTML = `<span class="qd-dica">Digite pelo menos 2 letras.</span>`;
      }
      const buscar = () => {
        const termo = semAcento(campo.value.trim());
        if (termo.length < 2) { res.innerHTML = `<span class="qd-dica">Digite pelo menos 2 letras.</span>`; return; }
        const achados = [];
        for (const [nome, linhas] of Object.entries(ed.doc.textos || {})) {
          for (const [pag, f, txt] of linhas) {
            const i = semAcento(txt).indexOf(termo);
            if (i < 0) continue;
            const el = ed.doc.els.find((e) => e.pdf === nome && e.pag === pag);
            if (el) achados.push({ el, y: el.y + f * el.h, txt, i, onde: `pág. ${paginaDe(el) + 1}` });
            if (achados.length >= 80) break;
          }
        }
        for (const el of ed.doc.els) {
          if (!el.txt) continue;
          const i = semAcento(el.txt).indexOf(termo);
          if (i >= 0) achados.push({ el, y: el.y, txt: el.txt.replace(/\s+/g, " "), i, onde: `pág. ${paginaDe(el) + 1} · texto` });
        }
        achados.sort((a, b) => a.y - b.y);
        if (!achados.length) { res.innerHTML = `<span class="qd-dica">Nada encontrado.</span>`; return; }
        res.innerHTML = `<small class="qd-dica">${achados.length} resultado(s)</small>` + achados.slice(0, 80).map((a, j) => {
          const ini = Math.max(0, a.i - 30), trecho = a.txt.slice(ini, a.i + termo.length + 40);
          const k = a.i - ini;
          return `<button class="qd-busca-item" data-j="${j}"><small>${a.onde}</small><span>${ini ? "…" : ""}${esc(trecho.slice(0, k))}<mark>${esc(trecho.slice(k, k + termo.length))}</mark>${esc(trecho.slice(k + termo.length))}</span></button>`;
        }).join("");
        res.querySelectorAll("[data-j]").forEach((b) => (b.onclick = () => { const a = achados[Number(b.dataset.j)]; mostrarNoQuadro(a.el, a.y); }));
      };
      campo.oninput = buscar;
    });
  }

  // ---------------------------------------------------------------------
  // Modelos de página (Cornell, mapa mental...): um por página, guardado no fundo do quadro
  // ---------------------------------------------------------------------
  const MODELOS = [["", "Igual ao quadro"], ["liso", "Liso"], ["pontos", "Pontos"], ["pautado", "Pautado"], ["quadriculado", "Quadriculado"], ["cornell", "Cornell"], ["mapa", "Mapa mental"]];
  function desenharExtrasModelo(ctx, modelo, x, y, pw, ph, z, escuroF) {
    ctx.save();
    ctx.strokeStyle = escuroF ? "rgba(239,110,110,.45)" : "rgba(220,60,60,.45)";
    ctx.lineWidth = Math.max(1, 1.5 * z);
    ctx.beginPath();
    if (modelo === "cornell") {
      const topo = y + ph * 0.1, base = y + ph * 0.8, col = x + pw * 0.3;
      ctx.moveTo(x, topo); ctx.lineTo(x + pw, topo);
      ctx.moveTo(col, topo); ctx.lineTo(col, base);
      ctx.moveTo(x, base); ctx.lineTo(x + pw, base);
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = `600 ${Math.max(8, 11 * z)}px ${FONTE}`;
      ctx.fillText("Palavras-chave / perguntas", x + 10 * z, topo + 16 * z);
      ctx.fillText("Anotações", col + 10 * z, topo + 16 * z);
      ctx.fillText("Resumo", x + 10 * z, base + 16 * z);
    } else if (modelo === "mapa") {
      ctx.setLineDash([6 * z, 5 * z]);
      ctx.ellipse(x + pw / 2, y + ph / 2, pw * 0.16, ph * 0.07, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  /** Ao adicionar/apagar uma página, os modelos das páginas de baixo andam junto. */
  function deslocarModelos(p, delta) {
    const m = ed.doc.fundo.modelos;
    if (!m) return;
    const novo = {};
    for (const [k, v] of Object.entries(m)) {
      const i = Number(k);
      if (delta < 0 && i === p) continue;
      novo[i > p || (delta > 0 && i > p) ? i + delta : i] = v;
    }
    ed.doc.fundo.modelos = novo;
  }

  // ---------------------------------------------------------------------
  // Lista de quadros: lixeira, desempenho, backup completo
  // ---------------------------------------------------------------------
  async function modalLixeira() {
    let itens = [];
    try { itens = await invoke("listar_lixeira"); } catch (erro) { avisar(String(erro), true); return; }
    const desenhar = (m) => {
      m.querySelector(".qd-sync-lista").innerHTML = itens.length ? itens.map((q) => `
        <div class="qd-sync-item"><span><b>${esc(q.nome)}</b><small>excluído ${esc(quando(q.excluido))} · apagado de vez em ${Math.max(0, 30 - Math.floor((Date.now() - new Date(q.excluido.replace(" ", "T"))) / 864e5))} dia(s)</small></span>
          <span class="qd-lix-acoes"><button class="botao" data-restaurar="${q.id}">Restaurar</button><button class="botao fantasma perigo" data-apagar="${q.id}">Apagar de vez</button></span></div>`).join("")
        : `<p class="suave">A lixeira está vazia.</p>`;
      m.querySelectorAll("[data-restaurar]").forEach((b) => (b.onclick = async () => {
        try {
          await invoke("restaurar_quadro", { id: Number(b.dataset.restaurar) });
          lista.itens = null;
          itens = itens.filter((q) => q.id !== Number(b.dataset.restaurar));
          avisar("Quadro restaurado.");
          desenhar(m);
          if (!ed) desenharLista(document.getElementById("pagina"));
        } catch (erro) { avisar(String(erro), true); }
      }));
      m.querySelectorAll("[data-apagar]").forEach((b) => (b.onclick = async () => {
        if (b.dataset.confirma !== "1") { b.dataset.confirma = "1"; b.textContent = "Toque de novo: não tem volta"; return; }
        try {
          await invoke("apagar_de_vez", { id: Number(b.dataset.apagar) });
          itens = itens.filter((q) => q.id !== Number(b.dataset.apagar));
          desenhar(m);
          if (!ed) desenharLista(document.getElementById("pagina"));
        } catch (erro) { avisar(String(erro), true); }
      }));
    };
    const m = abrirModal(`<h2>Lixeira</h2>
      <p class="subtitulo">Quadros excluídos ficam aqui por 30 dias (com os PDFs e imagens) e depois são apagados de vez.</p>
      <div class="qd-sync-lista"></div>
      <div class="rodape-modal"><button class="botao primario" data-fechar>Fechar</button></div>`, { largo: true });
    m.querySelector("[data-fechar]").onclick = fecharModal;
    desenhar(m);
  }

  /** Semana (segunda-feira) de uma data AAAA-MM-DD. */
  function semanaDe(d) {
    const x = new Date(d + "T12:00:00");
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return dataLocal(x);
  }
  async function modalDesempenho() {
    let dados = [];
    try { dados = await invoke("estudo_dos_quadros"); } catch (erro) { avisar(String(erro), true); return; }
    const mats = new Map(), semanas = new Map(), revisar = [];
    const s0 = semanaDe(hoje());
    const ultimas = Array.from({ length: 8 }, (_, i) => { const d = new Date(s0 + "T12:00:00"); d.setDate(d.getDate() - 7 * (7 - i)); return dataLocal(d); });
    for (const q of dados) {
      let devidas = 0;
      for (const e of Object.values(q.estudo || {})) {
        if (!e || typeof e !== "object") continue;
        const nome = e.nome || "Lista";
        if (!mats.has(nome)) mats.set(nome, { c: 0, e: 0, t: 0, nt: 0, rev: 0 });
        const m = mats.get(nome);
        if (e.r === "c") m.c++;
        if (e.r === "e") m.e++;
        if (e.t) { m.t += e.t; m.nt++; }
        if (vencida(e)) { m.rev++; devidas++; }
        if (e.d && e.r) {
          const s = semanaDe(e.d);
          if (!semanas.has(s)) semanas.set(s, { c: 0, e: 0 });
          semanas.get(s)[e.r]++;
        }
      }
      if (devidas) revisar.push({ id: q.id, nome: q.nome, n: devidas });
    }
    const linhas = [...mats.entries()].filter(([, m]) => m.c + m.e).sort((a, b) => a[1].c / (a[1].c + a[1].e) - b[1].c / (b[1].c + b[1].e));
    const maxSem = Math.max(1, ...ultimas.map((s) => (semanas.get(s) ? semanas.get(s).c + semanas.get(s).e : 0)));
    const m = abrirModal(`<h2>Desempenho</h2>
      <p class="subtitulo">Acertos e erros marcados no gabarito de todos os quadros. As matérias mais fracas vêm primeiro.</p>
      ${revisar.length ? `<div class="qd-des-rev"><b>Para revisar hoje:</b>${revisar.map((r) => `<button class="botao" data-abrir="${r.id}">${esc(r.nome)} <small>(${r.n})</small></button>`).join("")}</div>` : ""}
      ${linhas.length ? `<div class="qd-des-tabela">${linhas.map(([nome, x]) => {
        const tot = x.c + x.e, pct = Math.round((100 * x.c) / tot);
        return `<div class="qd-des-linha"><span class="qd-des-nome" title="${esc(nome)}">${esc(nome)}</span>
          <span class="qd-des-barra"><i style="width:${pct}%" class="${pct < 50 ? "ruim" : pct < 75 ? "medio" : "bom"}"></i></span>
          <span class="qd-des-num">${pct}%</span><small>${x.c}✓ ${x.e}✗${x.nt ? ` · ${fmtTempo(x.t / x.nt)}/q` : ""}${x.rev ? ` · ${x.rev} p/ revisar` : ""}</small></div>`;
      }).join("")}</div>` : `<p class="suave">Ainda não há questões marcadas. No painel do Gabarito, marque Acertei/Errei depois de conferir cada questão.</p>`}
      <h3>Últimas 8 semanas</h3>
      <div class="qd-des-semanas">${ultimas.map((s) => {
        const x = semanas.get(s) || { c: 0, e: 0 }, tot = x.c + x.e;
        return `<div class="qd-des-sem" title="${tot} questões, ${tot ? Math.round((100 * x.c) / tot) : 0}% de acerto"><div class="qd-des-col" style="height:${(100 * tot) / maxSem}%"><i class="c" style="flex:${x.c}"></i><i class="e" style="flex:${x.e}"></i></div><small>${s.slice(8)}/${s.slice(5, 7)}</small></div>`;
      }).join("")}</div>
      <div class="rodape-modal"><button class="botao primario" data-fechar>Fechar</button></div>`, { largo: true });
    m.querySelector("[data-fechar]").onclick = fecharModal;
    m.querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = () => { fecharModal(); abrir(Number(b.dataset.abrir)); }));
  }

  /** "N para revisar hoje" nos cartões da lista. */
  async function marcarRevisoesNaLista(pagina) {
    let dados = [];
    try { dados = await invoke("estudo_dos_quadros"); } catch { return; }
    for (const q of dados) {
      const n = Object.values(q.estudo || {}).filter(vencida).length;
      const c = pagina.querySelector(`.qd-card[data-id="${q.id}"] .qd-card-info`);
      if (n && c && !c.querySelector(".qd-card-rev")) c.insertAdjacentHTML("beforeend", `<span class="qd-card-rev">${n} para revisar hoje</span>`);
    }
  }

  /** Parte "Backup completo semanal" da tela Outro aparelho (só no PC). */
  async function blocoBackupCompleto(m) {
    const alvo = m.querySelector("[data-backup-completo]");
    if (!alvo) return;
    let c;
    try { c = await invoke("backup_completo_config"); } catch { alvo.remove(); return; }
    alvo.innerHTML = `<h3>Backup completo semanal</h3>
      <p class="suave">${c.pasta ? `Toda semana, todos os quadros (com PDFs e imagens) vão para <b>${esc(c.pasta)}</b>${c.ultimo ? ` · último: ${esc(c.ultimo.split("-").reverse().join("/"))}` : ""}. Guarda os 4 últimos.` : "Desligado. Escolha uma pasta (por exemplo, dentro do OneDrive ou do Google Drive) e o app guarda uma cópia completa dos quadros toda semana."}</p>
      <div class="linha-botoes"><button class="botao" data-bc-pasta>${c.pasta ? "Trocar pasta" : "Escolher pasta"}</button>
      ${c.pasta ? `<button class="botao" data-bc-agora>Fazer agora</button><button class="botao fantasma" data-bc-desligar>Desligar</button>` : ""}</div>`;
    const ag = () => blocoBackupCompleto(m);
    alvo.querySelector("[data-bc-pasta]").onclick = async () => {
      try { if (await invoke("escolher_pasta_backup")) { await fazerBackupCompleto(true); ag(); } } catch (erro) { avisar(String(erro), true); }
    };
    const agora = alvo.querySelector("[data-bc-agora]");
    if (agora) agora.onclick = async () => { await fazerBackupCompleto(true); ag(); };
    const des = alvo.querySelector("[data-bc-desligar]");
    if (des) des.onclick = async () => { await invoke("desligar_backup_completo"); ag(); };
  }
  async function fazerBackupCompleto(agora) {
    try {
      if (agora) avisar("Fazendo o backup completo…");
      const r = await invoke("backup_completo", { agora });
      if (r && agora) avisar(`Backup completo: ${r}`);
    } catch (erro) {
      if (agora) avisar(String(erro), true);
      else console.warn("backup completo:", erro);
    }
  }
  // Uma vez, um pouco depois de abrir o app (não atrapalha a abertura).
  setTimeout(() => { if (window.__TAURI__ && !ANDROID) fazerBackupCompleto(false); }, 25000);

  function popoverGabarito(botao) {
    const gabs = () => ed.doc.gabaritos || [];
    const htmlFontes = () => gabs().map((g, i) => `
      <div class="qd-gab-fonte">
        <span title="${esc(g.nome)}">${esc(gabSemExt(g.nome))}</span>
        <small>${[g.listas && g.listas.length ? gabContar(g) + " resp." : "", g.resolucoes ? Object.keys(g.resolucoes).length + " resolvidas" : ""].filter(Boolean).join(" · ")}</small>
        <button class="qd-gab-tirar" data-tirar="${i}" title="Tirar este gabarito do quadro">×</button>
      </div>`).join("");
    popover(botao, `
      <h4>Gabarito</h4>
      <div class="qd-gab-opcoes">
        <button class="qd-chip ${pref.gabEsconder ? "ativo" : ""}" data-gab-esconder title="A resposta e a resolução aparecem borradas até você tocar nelas">${svg("olho")}<span>Esconder resposta</span></button>
        <button class="qd-chip ${cron ? "ativo" : ""}" data-gab-cron title="Cronômetro da lista: cada acertei/errei guarda o tempo da questão">${svg("relogio")}<span>${cron ? "Cronômetro ligado" : "Cronômetro"}</span></button>
        <button class="qd-chip ${pref.gabCaderno ? "ativo" : ""}" data-gab-caderno title="Cada questão marcada como errada vai (recortada do PDF) para o quadro “Caderno de erros”">${svg("caderno")}<span>Caderno de erros</span></button>
        <button class="qd-chip" data-gab-simulado title="Sorteia questões do gabarito, com tempo, e corrige no fim">${svg("simulado")}<span>Simulado</span></button>
      </div>
      <div data-gab-corpo></div>
      <div class="qd-gab-fontes" data-gab-fontes></div>
      <button class="botao" data-gab-add>${svg("inserir")}<span>Adicionar PDF do gabarito</span></button>`, (pop) => {
      pop.classList.add("qd-pop-gab");
      const rb = botao.getBoundingClientRect(), rr = ed.raiz.getBoundingClientRect();
      pop.style.left = `${Math.max(10, Math.min(rb.left - rr.left, rr.width - pop.offsetWidth - 10))}px`;
      const corpo = pop.querySelector("[data-gab-corpo]");
      let atual = 0; // a última busca digitada (uma resposta antiga não pode sobrescrever a nova)
      let materia = null; // lista escolhida quando o número aparece em várias matérias (vale enquanto o painel está aberto)
      let zerar = false; // "Zerar" pede um segundo toque
      const campo = () => corpo.querySelector("input");
      const abrirQuestao = (n, m) => {
        if (m) materia = m;
        campo().value = n;
        mostrar(n, ++atual);
      };
      const be = pop.querySelector("[data-gab-esconder]");
      be.onclick = () => {
        pref.gabEsconder = !pref.gabEsconder;
        gravarPref();
        be.classList.toggle("ativo", !!pref.gabEsconder);
        const res = corpo.querySelector("[data-gab-res]");
        if (res) res.classList.toggle("oculto", !!pref.gabEsconder);
      };
      const bc = pop.querySelector("[data-gab-cron]");
      bc.onclick = () => {
        if (cron) cronParar();
        else cronAlternar();
        bc.classList.toggle("ativo", !!cron);
        bc.querySelector("span").textContent = cron ? "Cronômetro ligado" : "Cronômetro";
      };
      const bk = pop.querySelector("[data-gab-caderno]");
      bk.onclick = () => {
        pref.gabCaderno = !pref.gabCaderno;
        gravarPref();
        bk.classList.toggle("ativo", !!pref.gabCaderno);
        if (pref.gabCaderno) avisar(`As questões marcadas como erradas vão para o quadro “${NOME_CADERNO}”.`);
      };
      pop.querySelector("[data-gab-simulado]").onclick = () => {
        if (!gabs().length) { avisar("Adicione primeiro o PDF do gabarito.", true); return; }
        formSimulado(corpo, () => { corpo.innerHTML = ""; desenhar(); });
      };
      const desenhar = () => {
        pop.querySelector("[data-gab-fontes]").innerHTML = htmlFontes();
        pop.querySelectorAll("[data-tirar]").forEach((b) => (b.onclick = () => {
          const g = gabs()[Number(b.dataset.tirar)];
          ed.doc.gabaritos = gabs().filter((x) => x !== g);
          agendarSalvar();
          atualizarBotaoGabarito();
          desenhar();
        }));
        if (!gabs().length) {
          corpo.innerHTML = gabVerificando ? `<span class="qd-dica">Procurando o gabarito nos PDFs deste quadro…</span>` : `<span class="qd-dica">Este quadro ainda não tem gabarito. Adicione o PDF do gabarito (ou o próprio PDF da lista, se o gabarito estiver no fim dele).</span>`;
          return;
        }
        if (!campo()) {
          corpo.innerHTML = `
            <label class="qd-gab-busca"><span>Questão nº</span><input type="text" inputmode="numeric" autocomplete="off" placeholder="ex.: 12"></label>
            <div class="qd-gab-res" data-gab-res></div>`;
          const c = campo();
          c.oninput = () => mostrar(c.value, ++atual);
          c.onkeydown = (e) => { if (e.key === "Escape") fecharPopovers(); e.stopPropagation(); };
          setTimeout(() => c.focus(), 30);
        }
        mostrar(campo().value, ++atual);
      };

      /** Sem número digitado: placar de cada matéria, questões para refazer e para revisar. */
      const resumo = (res) => {
        const est = gabEstudo();
        const grupos = new Map();
        for (const [k, q] of Object.entries(est)) {
          const i = k.lastIndexOf("#");
          const m = k.slice(0, i), n = Number(k.slice(i + 1));
          if (!grupos.has(m)) grupos.set(m, { nome: q.nome || "Lista", c: 0, e: 0, t: 0, nt: 0, erradas: [], rev: [], venc: [] });
          const gr = grupos.get(m);
          if (q.r === "c") gr.c++;
          if (q.r === "e") { gr.e++; gr.erradas.push(n); }
          if (q.rev) gr.rev.push(n);
          if (vencida(q) && q.r !== "e") gr.venc.push(n);
          if (q.t) { gr.t += q.t; gr.nt++; }
        }
        const chips = (m, ns, cls) => ns.sort((a, b) => a - b).map((n) => `<button class="qd-gab-num ${cls}" data-abrir="${n}" data-m="${esc(m.endsWith("|res") ? "" : m)}">${n}</button>`).join("");
        let html = "";
        if (grupos.size) {
          html += `<div class="qd-gab-resumo">`;
          for (const [m, gr] of grupos) {
            const tot = gr.c + gr.e;
            html += `<div class="qd-gab-placar">
              <div class="qd-gab-placar-topo"><b>${esc(gr.nome)}</b>
                ${tot ? `<span class="certo">${gr.c} ✓</span><span class="errado">${gr.e} ✗</span><span>${Math.round((100 * gr.c) / tot)}%</span>` : ""}
                ${gr.nt ? `<span title="Tempo total · média por questão">${fmtTempo(gr.t)} · ${fmtTempo(gr.t / gr.nt)}/q</span>` : ""}</div>
              ${gr.erradas.length ? `<div class="qd-gab-nums"><small>Refazer:</small>${chips(m, gr.erradas, "errado")}</div>` : ""}
              ${gr.venc.length ? `<div class="qd-gab-nums"><small>Revisão de hoje:</small>${chips(m, gr.venc, "venc")}</div>` : ""}
              ${gr.rev.length ? `<div class="qd-gab-nums"><small>Revisar:</small>${chips(m, gr.rev, "rev")}</div>` : ""}
              ${gr.erradas.length + gr.venc.length ? `<button class="qd-chip qd-gab-refazer" data-refazer="${esc(m)}">${svg("tocar")}<span>Refazer ${gr.erradas.length + gr.venc.length} (uma de cada vez)</span></button>` : ""}
            </div>`;
          }
          html += `<button class="qd-link" data-zerar>${zerar ? "Toque de novo para apagar acertos, tempos e marcas" : "Zerar acertos e marcas"}</button></div>`;
        } else {
          html += `<p class="qd-dica">Digite o número da questão. Depois de conferir, marque acertei ou errei: o placar e as questões para refazer aparecem aqui.</p>`;
        }
        const marc = gabMarcadores(), aqui = paginaAtual();
        html += `<div class="qd-gab-marcas"><small>Páginas marcadas:</small>${marc.map((p) => `<button class="qd-gab-num rev" data-pag="${p}">${p + 1}</button>`).join("") || `<small class="qd-dica">nenhuma</small>`}
          <button class="qd-chip ${marc.includes(aqui) ? "ativo" : ""}" data-marcar-pag title="Marca a página que está na tela (aparece na barra de rolagem)">${svg("marcador")}<span>${marc.includes(aqui) ? "Desmarcar" : "Marcar"} pág. ${aqui + 1}</span></button></div>`;
        res.innerHTML = html;
        res.querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = () => abrirQuestao(b.dataset.abrir, b.dataset.m || null)));
        res.querySelectorAll("[data-pag]").forEach((b) => (b.onclick = () => irParaPagina(Number(b.dataset.pag))));
        res.querySelectorAll("[data-refazer]").forEach((b) => (b.onclick = () => {
          const m = b.dataset.refazer;
          iniciarSessao("refazer", grupos.get(m).nome, itensRefazer(m), 0);
        }));
        res.querySelector("[data-marcar-pag]").onclick = () => {
          alternarMarcador(paginaAtual());
          resumo(res);
        };
        const z = res.querySelector("[data-zerar]");
        if (z) z.onclick = () => {
          if (!zerar) { zerar = true; resumo(res); return; }
          zerar = false;
          ed.doc.estudo = {};
          agendarSalvar();
          resumo(res);
        };
      };

      const mostrar = async (valor, vez) => {
        const res = corpo.querySelector("[data-gab-res]");
        if (!res) return;
        res.classList.toggle("oculto", !!pref.gabEsconder);
        const n = (String(valor).match(/\d+/) || [])[0];
        if (!n) { resumo(res); return; }
        const r = Gabarito.procurar(gabs(), n, gabPaginaAtual());
        if (!r.listas.length && !r.resolucao) {
          res.innerHTML = `<span class="qd-dica">Não achei a questão ${esc(n)} no gabarito.</span>`;
          return;
        }
        let html = "";
        // O mesmo número em listas com respostas diferentes (ex.: um PDF com várias matérias, cada uma
        // começando do 1): pergunta a matéria antes de mostrar. A mesma resposta repetida (a tabela que
        // também vem no PDF resolvido) não conta.
        const igual = (a, b) => a.resposta.trim().toLowerCase() === b.resposta.trim().toLowerCase();
        const varias = r.listas.some((a) => !igual(a, r.listas[0]));
        const chave = (a) => a.g.nome + "|" + a.s.pag + "|" + a.s.titulo;
        let prim = r.listas[0];
        if (varias) {
          const escolhida = materia && r.listas.find((a) => chave(a) === materia);
          if (!escolhida) {
            const opcoes = r.listas.filter((a, i) => r.listas.findIndex((b) => chave(b) === chave(a)) === i);
            html += `<div class="qd-gab-materias"><span>A questão ${esc(n)} aparece em mais de uma matéria. Qual você quer ver?</span>${opcoes.map((a) => `<button class="qd-chip" data-materia="${esc(chave(a))}">${esc(gabNomeMateria(a, opcoes))}</button>`).join("")}</div>`;
            res.innerHTML = html;
            res.querySelectorAll("[data-materia]").forEach((b) => (b.onclick = () => {
              materia = b.dataset.materia;
              mostrar(valor, ++atual);
            }));
            return;
          }
          prim = escolhida;
        }
        const letra = r.resolucao && r.resolucao.q.letra;
        const nomeLista = prim ? (varias ? gabNomeMateria(prim, r.listas) : gabNomeMateria(prim, [prim])) : gabSemExt(r.resolucao.g.nome);
        const k = gabChaveQ(prim ? chave(prim) : null, prim ? prim.g : r.resolucao.g, n);
        const extra = { nome: nomeLista };
        const q = gabEstudo()[k] || {};
        if (prim) html += `<div class="qd-gab-resp"><b data-revelar>${esc(prim.resposta)}</b><small>${esc(varias ? gabNomeMateria(prim, r.listas) : prim.s.titulo)} · pág. ${prim.s.pag}${varias ? ` · <a href="#" data-trocar-materia>trocar matéria</a>` : ""}</small></div>`;
        else if (letra) html += `<div class="qd-gab-resp"><b data-revelar>${esc(letra)}</b><small>marcada na resolução</small></div>`;
        html += `<div class="qd-gab-acoes">
          <button class="qd-chip certo ${q.r === "c" ? "ativo" : ""}" data-marcar="c" title="Acertei">✓<span>Acertei</span></button>
          <button class="qd-chip errado ${q.r === "e" ? "ativo" : ""}" data-marcar="e" title="Errei (vai para a lista de refazer)">✗<span>Errei</span></button>
          <button class="qd-chip rev ${q.rev ? "ativo" : ""}" data-revisar title="Marca para revisar depois">${svg("marcador")}<span>Revisar</span></button>
          <button class="qd-chip" data-ir-questao title="Leva a tela até a questão no PDF">${svg("ir")}<span>Ir à questão</span></button>
          ${q.t ? `<small class="qd-gab-tempo">${fmtTempo(q.t)}</small>` : ""}
        </div>`;
        if (r.resolucao) html += `<div class="qd-gab-resol ${gabPreto() ? "preto" : ""}"><div class="qd-gab-resol-topo"><small>Resolução (${esc(gabSemExt(r.resolucao.g.nome))})</small><button class="qd-chip ${gabPreto() ? "ativo" : ""}" data-gab-preto title="Mostra a resolução com fundo preto">${svg("fundoPreto")}<span>Fundo preto</span></button></div><div data-recortes data-revelar><span class="qd-dica">Carregando…</span></div></div>`;
        res.innerHTML = html;
        res.querySelectorAll("[data-revelar]").forEach((x) => (x.onclick = () => res.classList.remove("oculto")));
        res.querySelectorAll("[data-marcar]").forEach((b) => (b.onclick = () => {
          const ja = (gabEstudo()[k] || {}).r === b.dataset.marcar;
          const t = ja ? null : cronDaQuestao();
          const novo = ja ? gabMarcar(k, "r", b.dataset.marcar, extra) : gabRegistrar(k, b.dataset.marcar, t != null ? { ...extra, t } : extra);
          if (!ja && b.dataset.marcar === "e" && pref.gabCaderno) gabParaCaderno(n, prim, nomeLista);
          res.querySelectorAll("[data-marcar]").forEach((o) => o.classList.toggle("ativo", !!novo && novo.r === o.dataset.marcar));
          res.classList.remove("oculto");
        }));
        res.querySelector("[data-revisar]").onclick = (e) => {
          const novo = gabMarcar(k, "rev", 1, extra);
          e.currentTarget.classList.toggle("ativo", !!(novo && novo.rev));
        };
        res.querySelector("[data-ir-questao]").onclick = async () => {
          if (!(await gabIrQuestao(n, prim))) avisar(`Não achei onde a questão ${n} começa nos PDFs deste quadro.`, true);
        };
        const tm = res.querySelector("[data-trocar-materia]");
        if (tm) tm.onclick = (e) => {
          e.preventDefault();
          materia = null;
          mostrar(valor, ++atual);
        };
        const bp = res.querySelector("[data-gab-preto]");
        if (bp) bp.onclick = () => {
          ed.doc.gabPreto = !gabPreto();
          agendarSalvar();
          bp.classList.toggle("ativo", ed.doc.gabPreto);
          res.querySelector(".qd-gab-resol").classList.toggle("preto", ed.doc.gabPreto);
        };
        if (r.resolucao) {
          const alvo = res.querySelector("[data-recortes]");
          try {
            const tmp = document.createElement("div");
            await gabDesenharResolucao(tmp, r.resolucao.g, r.resolucao.q, Math.max(200, alvo.clientWidth || 380));
            if (vez !== atual) return;
            alvo.innerHTML = "";
            alvo.append(...tmp.childNodes);
          } catch (erro) {
            alvo.innerHTML = `<span class="qd-dica">Não foi possível mostrar a resolução: ${esc(String(erro && erro.message ? erro.message : erro))}</span>`;
          }
        }
      };
      pop.querySelector("[data-gab-add]").onclick = async () => {
        await adicionarPdfGabarito();
        if (pop.isConnected) desenhar();
      };
      desenhar();
    });
  }

  // ======================================================================
  // Popovers da barra de cima: cenas e fundo
  // ======================================================================
  function fecharPopovers() {
    if (!ed) return;
    ed.raiz.querySelectorAll(".qd-pop").forEach((p) => p.remove());
  }

  function popover(botao, html, ligar) {
    const aberto = ed.raiz.querySelector(`.qd-pop[data-de="${botao.dataset.acao}"]`);
    fecharPopovers();
    if (aberto) return;
    const pop = document.createElement("div");
    pop.className = "qd-pop";
    pop.dataset.de = botao.dataset.acao;
    pop.innerHTML = html;
    ed.raiz.appendChild(pop);
    const r = botao.getBoundingClientRect(), rr = ed.raiz.getBoundingClientRect();
    pop.style.top = `${r.bottom - rr.top + 8}px`;
    pop.style.left = `${Math.min(r.left - rr.left, rr.width - pop.offsetWidth - 10)}px`;
    ligar(pop);
  }

  function popoverCenas(botao) {
    const desenhar = () => {
      const cenas = ed.doc.cenas;
      return `<h4>Cenas</h4><p class="qd-dica">Guarde partes do quadro para voltar a elas com um clique.</p>
        <div class="qd-cenas">${cenas.length ? cenas
          .map((c, i) => `<div class="qd-cena"><button class="qd-cena-ir" data-ir="${i}">${esc(c.nome)}</button>
            <button class="qd-icone" data-renomear="${i}" title="Renomear">${svg("lapis")}</button>
            <button class="qd-icone perigo" data-tirar="${i}" title="Remover">${svg("lixo")}</button></div>`)
          .join("") : '<p class="qd-dica">Nenhuma cena ainda.</p>'}</div>
        <button class="botao primario" data-nova>${svg("mais")}Guardar a vista atual</button>`;
    };
    popover(botao, desenhar(), function ligar(pop) {
      const refazer = () => { pop.innerHTML = desenhar(); ligar(pop); };
      pop.querySelector("[data-nova]").onclick = () => {
        ed.doc.cenas.push({ nome: `Cena ${ed.doc.cenas.length + 1}`, ...ed.cam });
        ed.conteudoSujo = ed.editado = true;
        agendarSalvar();
        refazer();
      };
      pop.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => {
        const c = ed.doc.cenas[Number(b.dataset.ir)];
        ed.cam = { x: c.x, y: c.y, z: c.z };
        camMudou();
      }));
      pop.querySelectorAll("[data-tirar]").forEach((b) => (b.onclick = () => {
        ed.doc.cenas.splice(Number(b.dataset.tirar), 1);
        agendarSalvar();
        refazer();
      }));
      pop.querySelectorAll("[data-renomear]").forEach((b) => (b.onclick = () => {
        const i = Number(b.dataset.renomear);
        const linha = b.closest(".qd-cena");
        linha.innerHTML = `<input class="campo" value="${esc(ed.doc.cenas[i].nome)}" maxlength="60">`;
        const campo = linha.querySelector("input");
        campo.focus();
        campo.select();
        const ok = () => {
          if (campo.value.trim()) ed.doc.cenas[i].nome = campo.value.trim();
          agendarSalvar();
          refazer();
        };
        campo.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") ok(); if (e.key === "Escape") refazer(); };
        campo.onblur = ok;
      }));
    });
  }

  /** Telas estreitas (celular): o que não cabe na barra de cima fica neste menu. */
  function popoverMenu(botao) {
    const item = (acao, icone, nome) => `<button class="qd-menu-item" data-item="${acao}">${svg(icone)}<span>${nome}</span></button>`;
    popover(botao, `
      <div class="qd-menu-zoom">
        <button class="qd-icone" data-item="menos" title="Diminuir zoom">${svg("menos")}</button>
        <button class="qd-zoom" data-item="enquadrar">${Math.round(ed.cam.z * 100)}%</button>
        <button class="qd-icone" data-item="mais" title="Aumentar zoom">${svg("mais")}</button>
      </div>
      ${item("enquadrar", "fundo", "Ver tudo")}
      ${item("inserir", "inserir", "Inserir PDF ou imagem")}
      ${item("fundo", "fundo", "Fundo e tema")}
      ${item("cenas", "cenas", "Cenas (vistas salvas)")}
      ${item("exportarPdf", "exportar", "Exportar como PDF")}
      ${item("exportar", "inserir", "Exportar como imagem")}
      ${item("apresentar", "apresentar", "Modo apresentação")}
      ${ANDROID ? "" : item("ajuda", "ajuda", "Atalhos")}`, (pop) => {
      pop.classList.add("qd-pop-menu");
      // Os popovers de fundo e cenas abrem ancorados no botão "⋯".
      const ancora = (acao) => ({ dataset: { acao }, getBoundingClientRect: () => botao.getBoundingClientRect() });
      pop.querySelectorAll("[data-item]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.item;
        if (a === "menos" || a === "mais") {
          zoomEm(a === "mais" ? 1.25 : 0.8);
          pop.querySelector(".qd-zoom").textContent = `${Math.round(ed.cam.z * 100)}%`;
          return;
        }
        fecharPopovers();
        if (a === "enquadrar") enquadrar(caixaDe(ed.doc.els));
        else if (a === "inserir") inserirArquivos();
        else if (a === "fundo") popoverFundo(ancora("fundo"));
        else if (a === "cenas") popoverCenas(ancora("cenas"));
        else if (a === "exportar") exportar();
        else if (a === "exportarPdf") exportarPdf();
        else if (a === "apresentar") apresentar();
        else if (a === "ajuda") ajuda();
      }));
    });
  }

  function popoverFundo(botao) {
    const desenhar = () => {
      const f = ed.doc.fundo;
      const opc = (attr, valor, nome, atual) => `<button class="qd-chip ${atual === valor ? "ativo" : ""}" ${attr}="${valor}">${nome}</button>`;
      return `<h4>Tema (vale para todos os quadros)</h4>
        <div class="qd-linha">${opc("data-tema", "claro", "Claro", f.tema)}${opc("data-tema", "escuro", "Escuro", f.tema)}</div>
        <h4>Fundo do quadro</h4>
        <div class="qd-linha">${opc("data-padrao", "pontos", "Pontos", f.padrao)}${opc("data-padrao", "quadriculado", "Quadriculado", f.padrao)}
        ${opc("data-padrao", "pautado", "Pautado", f.padrao)}${opc("data-padrao", "liso", "Liso", f.padrao)}</div>
        <h4>Modelo só desta página (pág. ${paginaAtual() + 1})</h4>
        <div class="qd-linha qd-linha-quebra">${MODELOS.map(([v, nome]) => opc("data-modelo", v, nome, (f.modelos || {})[paginaAtual()] || "")).join("")}</div>`;
    };
    popover(botao, desenhar(), function ligar(pop) {
      pop.querySelectorAll("[data-tema]").forEach((b) => (b.onclick = () => {
        ed.doc.fundo.tema = config.tema = b.dataset.tema;
        gravarConfig();
        ed.conteudoSujo = ed.editado = true;
        ed.raiz.classList.toggle("fundo-escuro", ed.doc.fundo.tema === "escuro");
        agendarSalvar();
        pedirBase();
        pop.innerHTML = desenhar();
        ligar(pop);
      }));
      pop.querySelectorAll("[data-modelo]").forEach((b) => (b.onclick = () => {
        const p = paginaAtual(), m = { ...(ed.doc.fundo.modelos || {}) };
        if (b.dataset.modelo) m[p] = b.dataset.modelo;
        else delete m[p];
        ed.doc.fundo.modelos = m;
        ed.conteudoSujo = ed.editado = true;
        agendarSalvar();
        pedirBase();
        pop.innerHTML = desenhar();
        ligar(pop);
      }));
      pop.querySelectorAll("[data-padrao]").forEach((b) => (b.onclick = () => {
        ed.doc.fundo.padrao = b.dataset.padrao;
        ed.conteudoSujo = ed.editado = true;
        agendarSalvar();
        pedirBase();
        pop.innerHTML = desenhar();
        ligar(pop);
      }));
    });
  }

  function ajuda() {
    const linhas = [
      [teclaDe("selecionar"), "Selecionar (clique, arraste para selecionar várias)"],
      [teclaDe("caneta"), "Caneta (sente a pressão da mesa digitalizadora)"],
      [teclaDe("marca"), "Marca-texto"],
      [teclaDe("borracha"), `Borracha (aperte ${teclaDe("borracha")} de novo: parte do traço ↔ traço inteiro)`],
      [teclaDe("laser"), "Caneta laser"],
      [teclaDe("formas"), "Formas prontas (Shift: proporção 1:1)"],
      [teclaDe("texto"), "Texto"],
      [teclaDe("nota"), "Nota adesiva"],
      [teclaDe("conector"), "Conector (arraste de um objeto até outro)"],
      [`${teclaDe("mao")} / Espaço`, "Mover a tela (segure o Espaço com outra ferramenta)"],
      [teclaDe("inserir"), "Inserir PDF ou imagem (ou arraste o arquivo para o quadro)"],
      [teclaDe("estilo"), "Linha contínua → tracejada → pontilhada (caneta e formas)"],
      ["1 – 9", "Cor da ferramenta atual"],
      ["Segurar no fim", "Traço vira forma perfeita (círculo, quadrado, triângulo, seta…)"],
      ["Ctrl + Z / Ctrl + Y", "Desfazer / refazer"],
      ["Ctrl + C / X / V", "Copiar / recortar / colar (também cola imagens e textos)"],
      ["Ctrl + D", "Duplicar"],
      ["Ctrl + A", "Selecionar tudo"],
      ["Delete", "Apagar seleção"],
      ["[  ]", "Enviar para trás / trazer para frente"],
      ["Setas", "Mover a seleção (Shift: 10x)"],
      ["Bolinha embaixo", "Girar a seleção (Shift: de 15 em 15°)"],
      ["Ctrl + roda", "Zoom (roda sozinha rola; Shift + roda rola para o lado)"],
      ["Shift + 1 / Shift + 2", "Ver tudo / ver a seleção"],
      ["Ctrl + 0", "Zoom 100%"],
      ["Ctrl + E", "Exportar como PNG"],
      ["Esc", "Cancelar / tirar seleção / voltar para Selecionar"],
      ["Tab", "Ocultar / mostrar as barras de ferramentas"],
    ];
    abrirModal(`<h2>Atalhos do quadro</h2>
      <p class="subtitulo">Na caneta da mesa digitalizadora, a ponta de borracha (ou o botão lateral) apaga. As teclas de uma letra podem ser trocadas em Configurações.</p>
      <div class="qd-atalhos">${linhas.map(([k, d]) => `<kbd>${esc(k)}</kbd><span>${esc(d)}</span>`).join("")}</div>
      <div class="rodape-modal"><button class="botao primario" data-fechar>Entendi</button></div>`, { largo: true });
    document.querySelector("#modal [data-fechar]").onclick = fecharModal;
  }

  // ======================================================================
  // Abrir e fechar o editor
  // ======================================================================
  /** Esconde a barra de ferramentas da esquerda e a de opções de baixo (os atalhos continuam valendo). */
  function aplicarBarras() {
    if (!ed) return;
    ed.raiz.classList.toggle("sem-barras", !!pref.semBarras);
    const b = ed.raiz.querySelector('[data-acao="barras"]');
    if (b) b.classList.toggle("ativo", !!pref.semBarras);
  }
  function alternarBarras() {
    pref.semBarras = !pref.semBarras;
    gravarPref();
    aplicarBarras();
    avisar(pref.semBarras ? (ANDROID ? "Barras ocultas (o mesmo botão mostra de novo)" : "Barras ocultas (Tab mostra de novo)") : "Barras visíveis");
  }

  function htmlEditor(nome) {
    const ferramentas = FERRAMENTAS.map((f) => `<button class="qd-ferramenta" data-ferramenta="${f.id}" title="${f.nome} (${teclaDe(f.id)})">${svg(f.id)}<kbd>${teclaDe(f.id)}</kbd></button>`).join("")
      // No Android o botão de inserir da barra de cima fica escondido no fim (a barra rola); aqui ele fica à vista.
      + (ANDROID ? `<span class="qd-ferr-sep"></span><button class="qd-ferramenta qd-ferr-pdf" data-inserir title="Inserir PDF ou imagem">${svg("inserir")}<span>PDF</span></button>` : "");
    return `
      <div class="qd-barra">
        <button class="qd-icone" data-acao="voltar" title="Voltar para a lista de quadros">${svg("voltar")}</button>
        <button class="qd-nome" data-acao="renomear" title="Renomear">${esc(nome)}</button>
        ${ANDROID ? `<button class="qd-icone" data-acao="barras" title="Ocultar/mostrar as barras de ferramentas">${svg("barras")}</button>
        <button class="qd-icone" data-acao="pagMais" title="Adicionar uma página depois desta">${svg("pagMais")}</button>
        <button class="qd-icone" data-acao="pagMenos" title="Apagar esta página">${svg("pagMenos")}</button>` : ""}
        <button class="qd-icone qd-so-estreito" data-acao="menu" title="Mais opções">${svg("menu")}</button>
        <span class="qd-salvo" data-salvo>Salvo</span>
        <span class="qd-espaco"></span>
        <button class="qd-icone" data-acao="desfazer" title="Desfazer (Ctrl+Z)" disabled>${svg("desfazer")}</button>
        <button class="qd-icone" data-acao="refazer" title="Refazer (Ctrl+Y)" disabled>${svg("refazer")}</button>
        <span class="qd-sep qd-so-largo"></span>
        <button class="qd-icone qd-so-largo" data-acao="menos" title="Diminuir zoom (−)">${svg("menos")}</button>
        <button class="qd-zoom qd-so-largo" data-acao="enquadrar" data-zoom title="Ver tudo (Shift+1)">100%</button>
        <button class="qd-icone qd-so-largo" data-acao="mais" title="Aumentar zoom (+)">${svg("mais")}</button>
        <span class="qd-sep"></span>
        ${ANDROID ? "" : `<button class="qd-icone" data-acao="pagMais" title="Adicionar uma página depois desta">${svg("pagMais")}</button>
        <button class="qd-icone" data-acao="pagMenos" title="Apagar esta página (Ctrl+Z desfaz)">${svg("pagMenos")}</button>
        <span class="qd-sep"></span>`}
        <button class="qd-icone" data-acao="buscar" title="Buscar no texto dos PDFs e do quadro (Ctrl+F)">${svg("lupa")}</button>
        <button class="qd-icone qd-gab-botao" data-acao="gabarito" title="Gabarito: ver a resposta pelo número da questão">${svg("gabarito")}</button>
        <button class="qd-icone qd-so-largo" data-acao="cenas" title="Cenas">${svg("cenas")}</button>
        <button class="qd-icone qd-so-largo" data-acao="fundo" title="Fundo do quadro">${svg("fundo")}</button>
        <button class="qd-icone qd-so-largo" data-acao="inserir" title="Inserir PDF ou imagem (${teclaDe("inserir")})">${svg("inserir")}</button>
        <button class="qd-icone qd-so-largo" data-acao="exportar" title="Exportar como PDF ou imagem">${svg("exportar")}</button>
        <button class="qd-icone qd-so-largo" data-acao="apresentar" title="Modo apresentação: tela cheia, só caneta e laser">${svg("apresentar")}</button>
        ${ANDROID ? "" : `<button class="qd-icone" data-acao="barras" title="Ocultar/mostrar as barras de ferramentas (Tab)">${svg("barras")}</button>`}
        <button class="qd-icone qd-so-largo" data-acao="ajuda" title="Atalhos (?)">${svg("ajuda")}</button>
      </div>
      <div class="qd-area">
        <canvas class="qd-base"></canvas>
        <canvas class="qd-sobre"></canvas>
        <div class="qd-ferramentas">${ferramentas}</div>
        <div class="qd-rolagem" data-rolagem title="Arraste para percorrer as páginas">
          <div class="qd-rol-trilho"><div class="qd-rol-marcas"></div><div class="qd-rol-cursor"><span class="qd-rol-num"></span></div></div>
        </div>
        <div class="qd-rolagem-h cabe-tudo" data-rolagem-h title="Arraste para mover a tela para os lados">
          <div class="qd-rolh-trilho"><div class="qd-rolh-cursor"></div></div>
        </div>
        <div class="qd-opcoes" hidden></div>
        <div class="qd-contexto" hidden></div>
        <div class="qd-carregando" hidden><div class="qd-giro"></div><span></span></div>
      </div>`;
  }

  window.addEventListener("popstate", () => {
    if (ed) fechar().then(() => desenharLista(document.getElementById("pagina")));
  });

  async function abrir(id) {
    let q;
    try {
      q = await invoke("abrir_quadro", { id });
    } catch (erro) {
      avisar(String(erro), true);
      return;
    }
    if (ed) await fechar();
    let doc = {};
    try { doc = q.dados ? JSON.parse(q.dados) : {}; } catch { avisar("O conteúdo deste quadro estava corrompido; abrindo vazio.", true); }
    doc = {
      ...doc, // o resto (gabarito, acertos, páginas marcadas...) fica como estava
      v: 1,
      // O tema (claro/escuro) é o mesmo para todos os quadros e vem de Configurações.
      fundo: { padrao: "pontos", ...(doc.fundo || {}), tema: config.tema },
      cenas: Array.isArray(doc.cenas) ? doc.cenas : [],
      els: Array.isArray(doc.els) ? doc.els : [],
      cam: doc.cam,
      modo: doc.modo,
      paginas: doc.paginas,
      gabaritos: Array.isArray(doc.gabaritos) ? doc.gabaritos : [],
    };
    const pagina = document.getElementById("pagina");
    document.querySelector(".app").classList.add("modo-quadro");
    pagina.innerHTML = `<div class="qd ${doc.fundo.tema === "escuro" ? "fundo-escuro" : ""}">${htmlEditor(q.nome)}</div>`;
    const raiz = pagina.querySelector(".qd");
    const base = raiz.querySelector(".qd-base"), sobre = raiz.querySelector(".qd-sobre");
    ed = {
      id: q.id, nome: q.nome, raiz, base, sobre, ctxBase: base.getContext("2d"), ctxSobre: sobre.getContext("2d"),
      dpr: 1, w: 1, h: 1, doc, cam: { x: 0, y: 0, z: 1 }, sel: new Set(), ferramenta: "caneta",
      hist: [], futuro: [], g: null, laser: [], laserFim: null, toques: new Map(), ultimaCaneta: -1e9,
      ultimaMini: Date.now(), pendente: false, editando: null, ponteiro: null, espaco: false,
    };
    ligarEditor();
    atualizarBotaoGabarito();
    setTimeout(verificarPdfsDoQuadro, 1500); // gabarito dentro de PDFs que já estavam no quadro
    history[history.state && history.state.quadro ? "replaceState" : "pushState"]({ quadro: q.id }, "");
    aplicarBarras();
    redimensionarTela();
    let converteu = false;
    if (doc.modo !== "paginas") {
      doc.els = converterParaPaginas(doc.els);
      doc.modo = "paginas";
      doc.cam = null;
      converteu = doc.els.length > 0;
    }
    if (doc.cam && doc.cam.z) {
      ed.cam = { x: doc.cam.x, y: doc.cam.y, z: doc.cam.z };
    } else {
      inicioPaginas();
    }
    escolherFerramenta("caneta");
    camMudou();
    ed.camSuja = false;
    clearTimeout(ed.timerSalvar);
    ed.pendente = false;
    estadoSalvo("Salvo");
    if (converteu) {
      ed.conteudoSujo = ed.editado = true;
      agendarSalvar();
    }
    ouvirArquivos();
  }

  function redimensionarTela() {
    if (!ed) return;
    const area = ed.raiz.querySelector(".qd-area");
    const r = area.getBoundingClientRect();
    const antes = { w: ed.w, h: ed.h };
    ed.dpr = window.devicePixelRatio || 1;
    ed.w = Math.max(1, r.width);
    ed.h = Math.max(1, r.height);
    // Janela mudou de tamanho (maximizar, tela cheia, voltar): mantém o mesmo ponto no meio da
    // tela na horizontal e o mesmo topo; a folha continua centralizada.
    if (antes.w > 1 && (antes.w !== ed.w || antes.h !== ed.h)) {
      ed.cam.x += (antes.w - ed.w) / 2 / ed.cam.z;
      prenderCamera();
      posicionarContexto();
    }
    for (const c of [ed.base, ed.sobre]) {
      c.width = Math.round(ed.w * ed.dpr);
      c.height = Math.round(ed.h * ed.dpr);
      c.style.width = `${ed.w}px`;
      c.style.height = `${ed.h}px`;
    }
    pedirBase();
    pedirSobre();
    posicionarContexto();
  }

  function ligarEditor() {
    const r = ed.raiz;
    const sobre = ed.sobre;
    sobre.addEventListener("pointerdown", aoPressionar);
    sobre.addEventListener("pointermove", aoMover);
    sobre.addEventListener("pointerup", aoSoltar);
    sobre.addEventListener("pointercancel", (e) => { if (ed) { ed.toques.delete(e.pointerId); cancelarGesto(); } });
    // Se a janela perder o ponteiro no meio do traço, conclui o gesto em vez de travar o quadro.
    sobre.addEventListener("lostpointercapture", (e) => { if (ed && ed.g && ed.g.tipo !== "pinca") aoSoltar(e); });
    sobre.addEventListener("pointerleave", () => { if (ed && !ed.g) { ed.ponteiro = null; ed.passando = null; pedirSobre(); } });
    sobre.addEventListener("wheel", aoRolar, { passive: false });
    sobre.addEventListener("contextmenu", (e) => e.preventDefault());
    sobre.addEventListener("dblclick", (e) => {
      if (!ed || ed.ferramenta !== "selecionar") return;
      const s = posEvento(e), p = mundo(s.x, s.y);
      const el = elementoEm(p.x, p.y, { travados: false });
      if (el && (el.t === "texto" || el.t === "nota" || el.t === "forma")) editarTexto(el);
    });
    ligarRolagem();
    ligarRolagemH();
    ed.observador = new ResizeObserver(() => redimensionarTela());
    ed.observador.observe(r.querySelector(".qd-area"));
    r.querySelectorAll("[data-ferramenta]").forEach((b) => (b.onclick = () => escolherFerramenta(b.dataset.ferramenta)));
    r.querySelectorAll("[data-inserir]").forEach((b) => (b.onclick = () => inserirArquivos()));
    const acoes = {
      voltar: () => voltarParaLista(),
      renomear: () => renomearAqui(),
      desfazer, refazer,
      menos: () => zoomEm(0.8),
      mais: () => zoomEm(1.25),
      enquadrar: () => enquadrar(caixaDe(ed.doc.els)),
      cenas: (b) => popoverCenas(b),
      fundo: (b) => popoverFundo(b),
      gabarito: (b) => popoverGabarito(b),
      buscar: (b) => popoverBusca(b),
      inserir: () => inserirArquivos(),
      exportar: (b) => popoverExportar(b),
      apresentar: () => apresentar(),
      ajuda,
      barras: () => alternarBarras(),
      menu: (b) => popoverMenu(b),
      pagMais: () => adicionarPagina(),
      pagMenos: () => apagarPagina(),
    };
    r.querySelectorAll(".qd-barra [data-acao]").forEach((b) => (b.onclick = () => acoes[b.dataset.acao](b)));
    r.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".qd-pop") && !e.target.closest(".qd-barra")) fecharPopovers();
    });
  }

  function renomearAqui() {
    const botao = ed.raiz.querySelector(".qd-nome");
    const campo = document.createElement("input");
    campo.className = "qd-nome-campo";
    campo.value = ed.nome;
    campo.maxLength = 120;
    botao.replaceWith(campo);
    campo.focus();
    campo.select();
    let feito = false;
    const concluir = async (gravar) => {
      if (feito) return;
      feito = true;
      const nome = campo.value.trim();
      if (gravar && nome && nome !== ed.nome) {
        try {
          await invoke("renomear_quadro", { id: ed.id, nome });
          ed.nome = nome;
        } catch (erro) {
          avisar(String(erro), true);
        }
      }
      botao.textContent = ed.nome;
      campo.replaceWith(botao);
    };
    campo.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === "Enter") concluir(true);
      if (e.key === "Escape") concluir(false);
    };
    campo.onblur = () => concluir(true);
  }

  async function fechar() {
    if (!ed) return;
    terminarEdicao();
    const e = ed;
    cronParar();
    sessao = null;
    clearInterval(sessaoTimer);
    if (e.raiz.classList.contains("apresentando")) apresentar(false);
    await salvar({ miniatura: true }); // sempre: assim miniaturas antigas também se atualizam
    e.observador.disconnect();
    if (e.raf) cancelAnimationFrame(e.raf);
    clearTimeout(e.timerForma);
    clearTimeout(e.timerSalvar);
    if (ed === e) ed = null;
    document.querySelector(".app").classList.remove("modo-quadro");
    lista.itens = null;
    sincronizarNuvem(false); // o quadro fechado vai para a nuvem (e recebe o que mudou nele lá)
  }

  async function voltarParaLista() {
    // No Android o botão "voltar" do sistema também fecha o quadro (veja popstate em abrir()).
    if (history.state && history.state.quadro) {
      history.back();
      return;
    }
    await fechar();
    desenharLista(document.getElementById("pagina"));
  }

  // ======================================================================
  // Lista de quadros
  // ======================================================================
  function quando(texto) {
    const [d, h = ""] = texto.split(" ");
    const [a, m, dia] = d.split("-");
    const data = new Date(Number(a), Number(m) - 1, Number(dia));
    const hojeD = new Date();
    const mesmoDia = data.toDateString() === hojeD.toDateString();
    const ontem = new Date(hojeD.getFullYear(), hojeD.getMonth(), hojeD.getDate() - 1).toDateString() === data.toDateString();
    const hora = h.slice(0, 5);
    if (mesmoDia) return `hoje às ${hora}`;
    if (ontem) return `ontem às ${hora}`;
    return `${dia}/${m}/${a}`;
  }

  async function recarregarLista() {
    try {
      lista.itens = await invoke("listar_quadros");
    } catch (erro) {
      lista.itens = [];
      avisar(String(erro), true);
    }
  }

  // ======================================================================
  // Levar quadros para outro aparelho (arquivo .nissin) e backups automáticos
  // ======================================================================
  // ---------------------------------------------------------------------
  // Sincronização automática pela nuvem (Cloudflare): ao abrir o app, a cada 3 minutos,
  // ao fechar um quadro e quando o app volta para a frente.
  // ---------------------------------------------------------------------
  let nuvemLigada = null; // null = ainda não sabe
  let nuvemErro = "";
  let nuvemRodando = null; // a sincronização em andamento (uma por vez)
  async function sincronizarNuvem(manual) {
    if (!window.__TAURI__) return null;
    if (nuvemLigada === false && !manual) return null;
    if (nuvemRodando) {
      if (!manual) return nuvemRodando;
      await nuvemRodando.catch(() => {}); // espera a automática e roda de novo
    }
    nuvemRodando = rodarSincronizacao(manual);
    try { return await nuvemRodando; } finally { nuvemRodando = null; }
  }
  async function rodarSincronizacao(manual) {
    const botao = document.getElementById("qd-sync");
    if (botao) botao.classList.add("sincronizando");
    try {
      const r = await invoke("sincronizar", { aberto: ed ? ed.id : null });
      nuvemLigada = !!r.ligado;
      nuvemErro = "";
      if (r.conflitos) avisar(`${r.conflitos} quadro(s) foram editados nos dois aparelhos: a versão do outro ficou como “… (outro aparelho)”.`);
      if (manual && r.ligado) {
        const partes = [];
        if (r.enviados) partes.push(`${r.enviados} enviado(s)`);
        if (r.recebidos) partes.push(`${r.recebidos} recebido(s)`);
        if (r.excluidos) partes.push(`${r.excluidos} apagado(s)`);
        avisar(partes.length ? `Sincronizado: ${partes.join(", ")}.` : "Tudo sincronizado.");
      }
      if (r.mudaram && r.mudaram.length && !ed && ui.aba === "quadros") {
        lista.itens = null;
        desenharLista(document.getElementById("pagina"));
      }
      return r;
    } catch (erro) {
      nuvemErro = String(erro);
      if (manual) avisar("Não foi possível sincronizar: " + nuvemErro, true);
      else console.warn("sincronização:", erro);
      return null;
    } finally {
      const b = document.getElementById("qd-sync");
      if (b) {
        b.classList.remove("sincronizando");
        b.classList.toggle("erro", !!nuvemErro);
        b.title = nuvemErro ? `Sincronização com erro: ${nuvemErro}` : "Outro aparelho: sincronização, exportar/importar e backups";
      }
    }
  }
  if (window.__TAURI__) {
    setTimeout(() => sincronizarNuvem(false), 3000);
    setInterval(() => { if (!document.hidden) sincronizarNuvem(false); }, 3 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) sincronizarNuvem(false); });
  }

  /** Parte "Sincronização automática" da tela Outro aparelho. */
  async function blocoNuvem(m) {
    const alvo = m.querySelector("[data-nuvem]");
    if (!alvo) return;
    let c;
    try { c = await invoke("sinc_config"); } catch { alvo.remove(); return; }
    nuvemLigada = c.ligado;
    const ag = () => blocoNuvem(m);
    if (!c.ligado) {
      alvo.innerHTML = `<h3>Sincronização automática</h3>
        <p class="suave">Com ela ligada, os quadros ficam iguais em todos os aparelhos (pela nuvem da Cloudflare). Cole aqui o código de conexão, que começa com <b>NISSIN-SINC:</b>.</p>
        <div class="qd-nuvem-linha"><input class="campo" data-nv-cod placeholder="NISSIN-SINC:…" autocomplete="off" spellcheck="false"><button class="botao primario" data-nv-ligar>Conectar</button></div>`;
      const campo = alvo.querySelector("[data-nv-cod]");
      campo.onkeydown = (e) => e.stopPropagation();
      alvo.querySelector("[data-nv-ligar]").onclick = async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = "Conectando…";
        try {
          await invoke("sinc_ligar", { codigo: campo.value });
          nuvemLigada = true;
          avisar("Sincronização ligada. Enviando e recebendo os quadros…");
          await ag();
          await sincronizarNuvem(true);
          if (typeof window.agendarProgresso === "function") window.agendarProgresso(300); // Controle de Estudos: o progresso também
          await ag();
        } catch (erro) {
          avisar(String(erro), true);
          b.disabled = false;
          b.textContent = "Conectar";
        }
      };
      return;
    }
    const ultima = c.ultima ? `Última vez: ${quando(c.ultima)}.` : "Ainda não sincronizou.";
    alvo.innerHTML = `<h3>Sincronização automática <span class="qd-nuvem-ok">ligada</span></h3>
      <p class="suave">${ultima}${nuvemErro ? ` <span class="qd-nuvem-erro">${esc(nuvemErro)}</span>` : ""} Sincroniza sozinha ao abrir o app, a cada 3 minutos e ao fechar um quadro.</p>
      <div class="linha-botoes"><button class="botao" data-nv-agora>${svg("sincronizar")}Sincronizar agora</button>
        <button class="botao" data-nv-mostrar>Código para outro aparelho</button>
        <button class="botao fantasma" data-nv-desligar>Desligar</button></div>
      <div data-nv-codigo hidden>
        <p class="suave">Cole este código no outro aparelho (Outro aparelho → Sincronização automática). Ele dá acesso aos seus quadros: mande só para você mesmo.</p>
        <textarea class="campo qd-nuvem-cod" readonly rows="3">${esc(c.codigo || "")}</textarea>
        <div class="linha-botoes"><button class="botao" data-nv-copiar>Copiar</button></div></div>`;
    alvo.querySelector("[data-nv-agora]").onclick = async (e) => {
      e.currentTarget.disabled = true;
      await sincronizarNuvem(true);
      ag();
    };
    alvo.querySelector("[data-nv-mostrar]").onclick = () => { alvo.querySelector("[data-nv-codigo]").hidden = false; };
    alvo.querySelector("[data-nv-copiar]").onclick = async () => {
      const t = alvo.querySelector("textarea");
      try { await navigator.clipboard.writeText(t.value); }
      catch { t.select(); document.execCommand("copy"); }
      avisar("Código copiado.");
    };
    alvo.querySelector("[data-nv-desligar]").onclick = async (e) => {
      const b = e.currentTarget;
      if (b.dataset.confirma !== "1") { b.dataset.confirma = "1"; b.textContent = "Toque de novo para desligar"; return; }
      await invoke("sinc_desligar");
      nuvemLigada = false;
      avisar("Sincronização desligada neste aparelho (os quadros daqui continuam aqui).");
      ag();
    };
  }

  function modalSincronizar() {
    const m = abrirModal(`<h2>Levar quadros para outro aparelho</h2>
      <p class="subtitulo">Exporte os quadros num arquivo <b>.nissin</b> (com os PDFs e as anotações), passe para o outro aparelho (Drive, WhatsApp, cabo…) e importe lá. Quadros com o mesmo nome são atualizados.</p>
      <div class="qd-sync-opcoes">
        <button class="qd-menu-item" data-s="exportar">${svg("exportar")}<span><b>Exportar todos os quadros</b><small>${ANDROID ? "Vai para a pasta Download/Nissin Whiteboard" : "Você escolhe onde salvar"}</small></span></button>
        <button class="qd-menu-item" data-s="importar">${svg("inserir")}<span><b>Importar um arquivo .nissin</b><small>Você escolhe quais quadros entram</small></span></button>
        <button class="qd-menu-item" data-s="backup">${svg("relogio")}<span><b>Restaurar um backup automático</b><small>O app guarda o conteúdo dos quadros uma vez por dia (últimos 14 dias)</small></span></button>
      </div>
      <div class="config-bloco qd-sync-completo" data-nuvem></div>
      ${ANDROID ? "" : `<div class="config-bloco qd-sync-completo" data-backup-completo></div>`}
      <div class="rodape-modal"><button class="botao fantasma" data-fechar>Fechar</button></div>`);
    m.querySelector("[data-fechar]").onclick = fecharModal;
    blocoBackupCompleto(m);
    blocoNuvem(m);
    m.querySelectorAll("[data-s]").forEach((b) => (b.onclick = async () => {
      const s = b.dataset.s;
      if (s === "exportar") {
        fecharModal();
        await exportarPacote(null);
      } else if (s === "importar") {
        let previa;
        try {
          if (ANDROID) {
            const arq = await escolherArquivo(".nissin,application/octet-stream");
            if (!arq) return;
            avisar("Lendo o arquivo…");
            previa = await invoke("ler_pacote", { base64: await arquivoBase64(arq) });
          } else {
            previa = await invoke("ler_pacote", {});
          }
        } catch (erro) {
          avisar(String(erro), true);
          return;
        }
        if (previa) modalPrevia(previa, false);
      } else {
        let nomes = [];
        try { nomes = await invoke("listar_backups_quadros"); } catch (erro) { avisar(String(erro), true); return; }
        if (!nomes.length) { avisar("Ainda não há backups automáticos (o primeiro é feito ao abrir o app)."); return; }
        const lista = m.querySelector(".qd-sync-opcoes");
        lista.innerHTML = `<p class="suave">Escolha o dia do backup:</p>` + nomes.map((n) => {
          const d = n.replace(/^quadros-|\.nissin$/g, "").split("-").reverse().join("/");
          return `<button class="qd-menu-item" data-b="${esc(n)}">${svg("relogio")}<span><b>${esc(d)}</b></span></button>`;
        }).join("");
        lista.querySelectorAll("[data-b]").forEach((x) => (x.onclick = async () => {
          try {
            const previa = await invoke("ler_pacote", { backup: x.dataset.b });
            if (previa) modalPrevia(previa, true);
          } catch (erro) {
            avisar(String(erro), true);
          }
        }));
      }
    }));
  }

  async function exportarPacote(ids) {
    try {
      avisar("Exportando…");
      const r = await invoke("exportar_quadros", { ids });
      if (r) avisar(`Exportado: ${r}`);
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  function escolherArquivo(aceita) {
    return new Promise((ok) => {
      const campo = document.createElement("input");
      campo.type = "file";
      campo.accept = aceita;
      campo.style.display = "none";
      document.body.appendChild(campo);
      campo.onchange = () => { ok(campo.files[0] || null); campo.remove(); };
      campo.oncancel = () => { ok(null); campo.remove(); };
      campo.click();
    });
  }
  function arquivoBase64(arq) {
    return new Promise((ok, erro) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(String(leitor.result).split(",")[1] || "");
      leitor.onerror = erro;
      leitor.readAsDataURL(arq);
    });
  }

  /** O que tem no arquivo: marca os quadros novos ou mais novos que os daqui (num backup, todos). */
  function modalPrevia(previa, ehBackup) {
    const estado = (q) => (!q.local ? "novo" : q.atualizado > q.local ? "mais-novo" : q.atualizado === q.local ? "igual" : "mais-antigo");
    const rotulo = { novo: "novo aqui", "mais-novo": "mais novo que o daqui", igual: "igual ao daqui", "mais-antigo": "mais antigo que o daqui" };
    const marcado = (q) => (ehBackup ? estado(q) !== "igual" : estado(q) === "novo" || estado(q) === "mais-novo");
    const m = abrirModal(`<h2>${ehBackup ? "Restaurar backup" : "Importar quadros"}</h2>
      <p class="subtitulo">${ehBackup
        ? "Os quadros marcados voltam ao conteúdo daquele dia (os PDFs e imagens continuam os da pasta do app)."
        : "Os marcados entram; um quadro com o mesmo nome é substituído pelo do arquivo."}</p>
      <div class="qd-sync-lista">${previa.map((q) => `
        <label class="qd-sync-item"><input type="checkbox" data-i="${q.i}" ${marcado(q) ? "checked" : ""}>
          <span><b>${esc(q.nome)}</b><small>editado ${esc(quando(q.atualizado))} · ${rotulo[estado(q)]}${q.arquivos ? ` · ${q.arquivos} arquivo(s)` : ""}</small></span></label>`).join("")}</div>
      <div class="rodape-modal"><button class="botao fantasma" data-r="0">Cancelar</button><button class="botao primario" data-r="1">${ehBackup ? "Restaurar" : "Importar"} marcados</button></div>`, { largo: true });
    m.querySelector('[data-r="0"]').onclick = fecharModal;
    m.querySelector('[data-r="1"]').onclick = async () => {
      const escolhidos = [...m.querySelectorAll("[data-i]")].filter((c) => c.checked).map((c) => Number(c.dataset.i));
      fecharModal();
      if (!escolhidos.length) return;
      try {
        const n = await invoke("aplicar_pacote", { escolhidos });
        avisar(`${n} quadro(s) ${ehBackup ? "restaurado(s)" : "importado(s)"}.`);
        await recarregarLista();
        const pagina = document.getElementById("pagina");
        if (pagina && !ed) desenharLista(pagina);
      } catch (erro) {
        avisar(String(erro), true);
      }
    };
  }

  async function desenharLista(pagina) {
    document.querySelector(".app").classList.remove("modo-quadro");
    if (!lista.itens) await recarregarLista();
    if (ed || ui.aba !== "quadros") return;
    const itens = lista.itens.filter((q) => !lista.busca || combina(`${q.nome} ${q.texto}`, lista.busca));
    pagina.innerHTML = `
      <div class="qd-lista">
        <div class="linha-ferramentas qd-lista-topo">
          <div class="busca"><i>${icone("busca")}</i>
            <input class="campo" id="qd-busca" placeholder="Buscar nos quadros (nome, textos, PDFs)…" value="${esc(lista.busca)}"></div>
          ${ANDROID ? `<button class="botao" id="qd-abrir-pdf">${svg("inserir")}Abrir PDF</button>` : ""}
          <button class="botao" id="qd-sync" title="Exportar/importar quadros (.nissin) e backups automáticos">${svg("sincronizar")}${ANDROID ? "" : "Outro aparelho"}</button>
          <button class="botao" id="qd-desempenho" title="Desempenho: acertos por matéria em todos os quadros">${svg("grafico")}${ANDROID ? "" : "Desempenho"}</button>
          <button class="botao" id="qd-lixeira" title="Lixeira: quadros excluídos nos últimos 30 dias">${svg("lixo")}</button>
          <button class="botao primario" id="qd-novo">${svg("mais")}Novo quadro</button>
        </div>
        <p class="suave qd-lista-dica">${ANDROID
          ? "Toque em “Abrir PDF” para criar um quadro com um PDF, ou no botão PDF dentro de um quadro."
          : "Arraste um PDF para cá para criar um quadro com ele, ou para dentro de um quadro aberto."}</p>
        ${lista.itens.length === 0 ? `
          <div class="cartao qd-vazio">${svg("vazio")}<h3>Nenhum quadro ainda</h3>
            <p class="suave">Crie um quadro para escrever com a caneta, desenhar formas e anotar em cima dos PDFs.</p>
            <button class="botao primario" id="qd-novo-2">${svg("mais")}Criar o primeiro quadro</button></div>` : ""}
        ${lista.itens.length && !itens.length ? `<p class="suave">Nenhum quadro encontrado para “${esc(lista.busca)}”.</p>` : ""}
        <div class="qd-grade">${itens
          .map((q) => `
            <div class="qd-card" data-id="${q.id}" tabindex="0">
              <div class="qd-mini">${q.miniatura ? `<img src="${q.miniatura}" alt="">` : svg("vazio")}</div>
              <div class="qd-card-info">
                <strong title="${esc(q.nome)}">${esc(q.nome)}</strong>
                <span>Editado ${quando(q.atualizado)}</span>
              </div>
              <div class="qd-card-acoes">
                <button class="qd-icone" data-renomear="${q.id}" title="Renomear">${svg("lapis")}</button>
                <button class="qd-icone" data-duplicar="${q.id}" title="Duplicar">${svg("duplicar")}</button>
                <button class="qd-icone" data-exportar="${q.id}" title="Exportar este quadro (.nissin, para abrir no outro aparelho)">${svg("exportar")}</button>
                <button class="qd-icone perigo" data-excluir="${q.id}" title="Excluir">${svg("lixo")}</button>
              </div>
            </div>`)
          .join("")}</div>
      </div>`;
    const busca = pagina.querySelector("#qd-busca");
    busca.oninput = () => {
      lista.busca = busca.value;
      const pos = busca.selectionStart;
      desenharLista(pagina).then(() => {
        const b = pagina.querySelector("#qd-busca");
        if (b) { b.focus(); b.setSelectionRange(pos, pos); }
      });
    };
    pagina.querySelectorAll("#qd-novo, #qd-novo-2").forEach((b) => (b.onclick = novoQuadro));
    pagina.querySelector("#qd-sync").onclick = modalSincronizar;
    pagina.querySelector("#qd-lixeira").onclick = modalLixeira;
    pagina.querySelector("#qd-desempenho").onclick = modalDesempenho;
    marcarRevisoesNaLista(pagina);
    pagina.querySelectorAll("[data-exportar]").forEach((b) => (b.onclick = () => exportarPacote([Number(b.dataset.exportar)])));
    const abrirPdf = pagina.querySelector("#qd-abrir-pdf");
    if (abrirPdf) abrirPdf.onclick = novoQuadroComPdf;
    pagina.querySelectorAll(".qd-card").forEach((c) => {
      c.onclick = (e) => { if (!e.target.closest("button")) abrir(Number(c.dataset.id)); };
      c.onkeydown = (e) => { if (e.key === "Enter") abrir(Number(c.dataset.id)); };
    });
    pagina.querySelectorAll("[data-renomear]").forEach((b) => (b.onclick = () => renomearDaLista(Number(b.dataset.renomear))));
    pagina.querySelectorAll("[data-duplicar]").forEach((b) => (b.onclick = async () => {
      const q = lista.itens.find((x) => x.id === Number(b.dataset.duplicar));
      try {
        await invoke("duplicar_quadro", { id: q.id, nome: `${q.nome} (cópia)` });
        await recarregarLista();
        desenharLista(pagina);
      } catch (erro) {
        avisar(String(erro), true);
      }
    }));
    pagina.querySelectorAll("[data-excluir]").forEach((b) => (b.onclick = async () => {
      const q = lista.itens.find((x) => x.id === Number(b.dataset.excluir));
      const ok = await confirmar("Excluir quadro?", `O quadro <strong>${esc(q.nome)}</strong> vai para a lixeira. Dá para restaurar por 30 dias (botão da lixeira, ao lado de “Novo quadro”); depois ele é apagado de vez.`, "Excluir");
      if (!ok) return;
      try {
        await invoke("excluir_quadro", { id: q.id });
        await recarregarLista();
        desenharLista(pagina);
        avisar("Quadro movido para a lixeira (30 dias para restaurar).");
      } catch (erro) {
        avisar(String(erro), true);
      }
    }));
  }

  function formularioNome(titulo, valor, rotulo) {
    return new Promise((ok) => {
      const m = abrirModal(`<h2>${esc(titulo)}</h2>
        <input class="campo grande" id="qd-nome" maxlength="120" value="${esc(valor)}" placeholder="Ex.: Física — Ondulatória">
        <div class="rodape-modal"><button class="botao fantasma" data-r="0">Cancelar</button><button class="botao primario" data-r="1">${esc(rotulo)}</button></div>`);
      const campo = m.querySelector("#qd-nome");
      setTimeout(() => campo.select(), 40);
      const fim = (sim) => { const v = campo.value.trim(); fecharModal(); ok(sim && v ? v : null); };
      m.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => fim(b.dataset.r === "1")));
      campo.onkeydown = (e) => { if (e.key === "Enter") fim(true); };
    });
  }

  /** Android: escolhe um PDF e cria um quadro com ele (no PC isso é arrastar o PDF para a lista). */
  async function novoQuadroComPdf() {
    const arquivos = (await escolherNoSistema()).filter((a) => /\.pdf$/i.test(a.name) || a.type === "application/pdf");
    if (!arquivos.length) return;
    try {
      const id = await invoke("criar_quadro", { nome: arquivos[0].name.replace(/\.pdf$/i, "") || "PDF" });
      await abrir(id);
      await importarArquivosWeb(arquivos);
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  /** Android: PDF aberto com "Abrir com" / "Compartilhar" em outro app vira um quadro novo. */
  let recebendoPdf = false;
  async function abrirPdfsRecebidos() {
    if (!ANDROID || !window.__TAURI__ || recebendoPdf) return;
    recebendoPdf = true;
    try {
      for (const r of await invoke("pdfs_recebidos")) {
        const bin = atob(r.base64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const arq = new File([bytes], r.nome, { type: "application/pdf" });
        const id = await invoke("criar_quadro", { nome: r.nome.replace(/\.pdf$/i, "") || "PDF" });
        await abrir(id);
        await importarArquivosWeb([arq]);
      }
    } catch (erro) {
      avisar("Não foi possível abrir o PDF recebido: " + erro, true);
    } finally {
      recebendoPdf = false;
    }
  }
  if (ANDROID) {
    // A cópia do arquivo termina um pouco depois do app abrir: confere algumas vezes.
    const conferir = () => [600, 2500, 6000].forEach((t) => setTimeout(abrirPdfsRecebidos, t));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) conferir(); });
    conferir();
  }

  async function novoQuadro() {
    const nome = await formularioNome("Novo quadro", `Quadro ${(lista.itens || []).length + 1}`, "Criar");
    if (!nome) return;
    try {
      const id = await invoke("criar_quadro", { nome });
      await abrir(id);
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  async function renomearDaLista(id) {
    const q = lista.itens.find((x) => x.id === id);
    const nome = await formularioNome("Renomear quadro", q.nome, "Salvar");
    if (!nome) return;
    try {
      await invoke("renomear_quadro", { id, nome });
      await recarregarLista();
      desenharLista(document.getElementById("pagina"));
    } catch (erro) {
      avisar(String(erro), true);
    }
  }

  // ------------------------------------------------------- eventos globais
  document.addEventListener("keydown", aoTeclar);
  document.addEventListener("keyup", aoSoltarTecla);
  document.addEventListener("paste", aoColar);
  window.addEventListener("blur", () => { if (ed) { ed.espaco = false; atualizarCursor(); } });

  return {
    /** Chamado por `desenhar()` do app.js quando a aba Quadros está aberta. */
    desenhar(pagina, novaAba) {
      ouvirArquivos();
      if (ed) return;
      if (novaAba) lista.itens = null;
      desenharLista(pagina);
    },
    /** Saindo da aba: grava e fecha o quadro aberto. */
    sair() {
      if (ed) fechar();
      document.querySelector(".app").classList.remove("modo-quadro");
    },
    aberto: () => !!ed,
    /** Atalhos de uma tecla, editados em Configurações. */
    atalhos: {
      lista: () => ACOES_TECLA.map((a) => ({ id: a.id, nome: a.nome, tecla: nomeTecla(atalhos[a.id]), padrao: nomeTecla(a.padrao) })),
      /** Grava a tecla; se outra ação já usava essa tecla, as duas trocam. Devolve o nome da outra ação ou null. */
      definir(id, tecla) {
        const k = String(tecla || "").toLowerCase();
        if (!teclaLivre(k)) throw new Error("Use uma letra (ou 0 , . ; / ' \\ `). Números de 1 a 9, Espaço, + - ? [ ] já têm outra função.");
        const outra = ACOES_TECLA.find((a) => a.id !== id && atalhos[a.id] === k);
        if (outra) atalhos[outra.id] = atalhos[id];
        atalhos[id] = k;
        gravarAtalhos();
        return outra ? { nome: outra.nome, tecla: nomeTecla(atalhos[outra.id]) } : null;
      },
      restaurar() {
        for (const a of ACOES_TECLA) atalhos[a.id] = a.padrao;
        gravarAtalhos();
      },
    },
    /** Tema dos quadros e fundo preto dos PDFs, editados em Configurações. */
    config: {
      ler: () => ({ ...config }),
      definir(chave, valor) {
        config[chave] = valor;
        gravarConfig();
      },
    },
    areaGlobal: null,
    /** Só para inspeção nos testes automatizados. */
    _teste: { doc: () => ed && ed.doc, pdf: async () => { try { return gabBase64(await gerarPdf(ed)); } finally { carregando(null); } }, gabarito: (arq) => adicionarPdfGabarito(arq), gabaritos: () => ed && ed.doc.gabaritos,  pdfWeb: (arquivos) => importarArquivosWeb(arquivos, null), els: () => (ed ? ed.doc.els : []), cam: () => ed && ed.cam, paginas: () => ed && numPaginas(ed.doc.els, ed.doc.paginas), importar: (c, pos) => importarCaminhos(c, pos) },
  };
})();
