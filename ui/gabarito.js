// Gabarito: lê o texto de um PDF (com o pdf.js) e acha
//  - listas de respostas ("GABARITO  1) A  2) B", "1: C", "3.1. Gabarito  1. d"), e
//  - listas resolvidas à mão (cada questão "N- ..." com a alternativa certa marcada "Xc)"),
//    guardando onde cada questão está na página, para mostrar a resolução.
// Funciona igual no navegador (app) e no Node (testes).
(function (global) {
  "use strict";

  /** Junta os pedaços de texto de uma página em linhas, e cada linha em colunas (trechos separados por um vão grande). */
  function linhasDaPagina(itens) {
    const vis = itens.filter((i) => i.s && i.s.trim());
    vis.sort((a, b) => b.y - a.y || a.x - b.x);
    const linhas = [];
    for (const it of vis) {
      const tol = Math.max(2, (it.h || 10) * 0.45);
      let l = linhas.find((l) => Math.abs(l.y - it.y) < tol);
      if (!l) { l = { y: it.y, h: it.h || 10, itens: [] }; linhas.push(l); }
      l.itens.push(it);
    }
    linhas.sort((a, b) => b.y - a.y);
    for (const l of linhas) {
      l.itens.sort((a, b) => a.x - b.x);
      const trechos = [];
      let atual = null, fimX = -Infinity;
      for (const it of l.itens) {
        const vao = it.x - fimX;
        if (!atual || vao > Math.max(18, l.h * 1.6)) {
          atual = { x: it.x, s: it.s };
          trechos.push(atual);
        } else {
          atual.s += (vao > l.h * 0.15 && !/\s$/.test(atual.s) && !/^\s/.test(it.s) ? " " : "") + it.s;
        }
        fimX = it.x + (it.w || 0);
      }
      for (const t of trechos) t.s = t.s.replace(/\s+/g, " ").trim();
      l.trechos = trechos.filter((t) => t.s);
      l.texto = l.trechos.map((t) => t.s).join("   ");
    }
    return linhas;
  }

  // ---------- Listas de respostas ----------

  const CABECALHO = /^(?:\d+(?:\.\d+)*\.?\s*)?gabarito\b(?!\s*[:“"”])/i;
  const FIM_LISTA = /^(?:\d+(?:\.\d+)*\.?\s*)?(resolu[cç][aã]o|coment[aá]rios|quest[oõ]es resolvidas)\b/i;
  // "12) B", "3. d", "1: E", "17. t = 0,4 s" (o número não pode ser parte de "3.1." nem de "2,5").
  // Também "10.d" e "21.B" (sem espaço depois do ponto, quando vem letra).
  const ITEM = /(?<![\w.,/])(\d{1,3})\s*(?:[).:]\s+|[.)](?=[A-Za-zÀ-ú—–-]))(.+?)(?=\s+\d{1,3}\s*(?:[).:]\s|[.)](?=[A-Za-zÀ-ú—–-]))|$)/g;
  const CONTINUA = /^(?:[a-h]|[IVX]{1,4})\s*\)/;
  // Rodapés/cabeçalhos que aparecem no meio da lista e não a encerram.
  const RUIDO = /@|^prof\.?\s|^aula\b|^p[aá]g(ina)?\b|^\d{1,4}$|^[-–—\s]*$/i;

  function respostaValida(t) {
    return t.length > 0 && t.length <= 140 && !/^(resolu|coment|quest|exerc|aula|prof|lista de|refer[eê]ncia|considera)/i.test(t);
  }

  /** Acha as listas de respostas. Devolve [{ titulo, pag, respostas: { "1": "C", ... } }]. */
  function acharListas(paginas) {
    const secoes = [];
    let sec = null, ultimo = null, vazias = 0;
    const fechar = () => {
      if (sec) for (const k in sec.respostas) if (!sec.respostas[k]) sec.respostas[k] = "veja no PDF";
      if (sec && Object.keys(sec.respostas).length >= 2) secoes.push(sec);
      sec = null; ultimo = null;
    };
    for (const p of paginas) {
      for (const l of p.linhas) {
        for (let i = 0; i < l.trechos.length; i++) {
          let s = l.trechos[i].s;
          // "100." numa coluna e a resposta ("b") na coluna ao lado: junta os dois.
          const prox = l.trechos[i + 1];
          if (/^\d{1,3}\s*[).:]$/.test(s) && prox && !/^\d{1,3}\s*[).:]/.test(prox.s)) { s += " " + prox.s; i++; }
          const cab = s.match(CABECALHO);
          if (cab && s.length < 90) {
            fechar();
            // O título é o cabeçalho sem itens grudados ("Gabarito - Semana 01 - Álgebra 35: A").
            const titulo = s.replace(/\s+\d{1,3}\s*[).:]\s.*$/, "").trim();
            sec = { titulo, pag: p.pag, respostas: {} };
            vazias = 0;
            lerItens(s.slice(titulo.length));
            continue;
          }
          if (!sec) continue;
          if (FIM_LISTA.test(s)) { fechar(); continue; }
          if (lerItens(s)) { vazias = 0; continue; }
          if (CONTINUA.test(s) && ultimo) {
            sec.respostas[ultimo] += (sec.respostas[ultimo] ? "; " : "") + s;
            vazias = 0;
            continue;
          }
          if (RUIDO.test(s)) continue;
          if (++vazias >= 3) fechar();
        }
      }
    }
    fechar();
    return secoes;

    function lerItens(s) {
      let achou = false;
      // "9:" sozinho: a resposta vem nas linhas de baixo ("a) ...", "b) ...").
      const so = s.match(/^(\d{1,3})\s*[).:]$/);
      if (so) {
        const n = String(Number(so[1]));
        if (sec.respostas[n] !== undefined) return false;
        sec.respostas[n] = "";
        ultimo = n;
        return true;
      }
      ITEM.lastIndex = 0;
      for (const m of s.matchAll(ITEM)) {
        const n = String(Number(m[1]));
        let r = m[2].trim();
        if (!respostaValida(r)) continue;
        // Só um ponto/traço: a resposta é uma figura ou conta no PDF, não texto.
        if (!/[\p{L}\p{N}]/u.test(r)) r = "veja no PDF";
        // Mesmo número duas vezes na mesma lista: é outra coisa (ex.: enunciado), ignora.
        if (sec.respostas[n] !== undefined) continue;
        sec.respostas[n] = r;
        ultimo = n;
        achou = true;
      }
      return achou;
    }
  }

  // ---------- Lista resolvida (questão por questão) ----------

  const INICIO_Q = /^(\d{1,3})\s*[-–)]\s*\S/;
  const MARCA = /^X\s*([a-eA-E])\s*\)/;

  /** Acha as questões "1- ...", "2- ..." em sequência, onde cada uma começa e termina, e a alternativa marcada com X. */
  function acharResolucoes(paginas) {
    const inicios = [];
    let esperado = 1;
    for (const p of paginas) {
      for (const l of p.linhas) {
        for (const t of l.trechos) {
          const m = t.s.match(INICIO_Q);
          if (!m) continue;
          const n = Number(m[1]);
          // Só aceita o próximo número (ou um pulo pequeno): evita contas como "20-4A".
          if (!(n === esperado || (n > esperado && n <= esperado + 2 && inicios.length))) continue;
          // E só na margem de uma coluna: onde outra questão já começou, ou numa coluna nova
          // ao lado de uma questão desta mesma página e altura (evita contas como "35 - 20").
          const naMargem = !inicios.length || inicios.some((q) => Math.abs(q.x - t.x) < 15) ||
            inicios.some((q) => q.pag === p.pag && Math.abs(q.y - (l.y + l.h)) < 40 && t.x > q.x + 150);
          if (naMargem) {
            inicios.push({ n, pag: p.pag, x: t.x, y: l.y + l.h });
            esperado = n + 1;
          }
        }
      }
    }
    if (inicios.length < 3) return null;
    const questoes = {};
    inicios.forEach((q, i) => {
      const prox = inicios[i + 1];
      // Região: do começo desta até o começo da próxima (se a próxima está ao lado, na outra coluna, vai até o fim da página).
      let fim;
      if (prox && prox.pag === q.pag && prox.y < q.y - 30) fim = { pag: q.pag, y: prox.y };
      else if (prox && prox.pag > q.pag) fim = { pag: prox.pag, y: prox.y };
      else fim = { pag: q.pag, y: 0 };
      // Alternativa marcada (X antes da letra) dentro da região.
      let letra = "";
      for (const p of paginas) {
        if (p.pag < q.pag || p.pag > fim.pag) continue;
        for (const l of p.linhas) {
          if (p.pag === q.pag && l.y > q.y + 2) continue;
          if (p.pag === fim.pag && fim.y && l.y < fim.y) continue;
          for (const t of l.trechos) {
            const m = t.s.match(MARCA);
            if (m && !letra) letra = m[1].toUpperCase();
          }
        }
      }
      questoes[q.n] = { ini: { pag: q.pag, y: q.y, x: Math.round(q.x) }, fim, letra };
    });
    return questoes;
  }

  /** Onde cada questão pode começar no PDF (para ir até ela no quadro): linhas que começam com
   *  "12." / "12-" / "12)" na margem de uma coluna. Sem exigir sequência (PDFs com várias matérias
   *  recomeçam do 1 e têm colunas). Devolve [[n, pág, fração da altura a partir do topo, coluna], ...] em ordem de leitura. */
  const INICIO_QQ = /^(\d{1,3})\s*(?:[-–)]\s*\S|\.(?!\d)\s*\S.{2,})/;
  function acharQuestoes(paginas) {
    const achadas = [];
    for (const p of paginas) {
      const daPag = [];
      for (const l of p.linhas) {
        // Cada bloco da linha (as duas colunas podem cair na mesma linha): começa no início
        // ou depois de um espaço grande.
        const tr = l.trechos;
        for (let i = 0; i < tr.length; i++) {
          const t = tr[i];
          if (i && t.x - (tr[i - 1].x + tr[i - 1].w) < 15) continue;
          let j = i + 1;
          while (j < tr.length && tr[j].x - (tr[j - 1].x + tr[j - 1].w) < 15) j++;
          const m = tr.slice(i, j).map((x) => x.s).join(" ").trim().match(INICIO_QQ);
          if (!m) continue;
          const col = t.x < p.w * 0.2 ? 0 : Math.abs(t.x - p.w / 2) < p.w * 0.08 ? 1 : -1;
          if (col < 0) continue;
          daPag.push([Number(m[1]), p.pag, Math.round((1 - (l.y + l.h) / p.h) * 1000) / 1000, col]);
        }
      }
      daPag.sort((a, b) => a[3] - b[3] || a[2] - b[2]);
      for (const q of daPag) achadas.push(q);
    }
    return achadas;
  }

  /** Lê um PDF já aberto pelo pdf.js. */
  async function analisarDocumento(doc, aoProgredir) {
    const paginas = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p);
      const vp = pg.getViewport({ scale: 1 });
      const tc = await pg.getTextContent();
      const itens = tc.items.filter((i) => i.str !== undefined).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || i.height }));
      paginas.push({ pag: p, w: vp.width, h: vp.height, linhas: linhasDaPagina(itens) });
      if (aoProgredir) aoProgredir(p, doc.numPages);
    }
    return {
      paginas: doc.numPages,
      tamanhos: paginas.map((p) => [Math.round(p.w), Math.round(p.h)]),
      listas: acharListas(paginas),
      resolucoes: acharResolucoes(paginas),
      questoes: acharQuestoes(paginas),
      // Texto de cada linha (para a busca no quadro): [pág, fração da altura a partir do topo, texto].
      textos: paginas.flatMap((p) => p.linhas
        .map((l) => [p.pag, Math.round((1 - (l.y + l.h) / p.h) * 1000) / 1000, l.trechos.map((t) => t.s).join(" ").replace(/\s+/g, " ").trim()])
        .filter((l) => l[2])),
    };
  }

  /** Procura a resposta da questão n. pagAtual: página do PDF que está na tela (escolhe a lista
   *  que vem logo depois dela, quando o PDF tem várias listas com a numeração recomeçando). */
  function procurar(gabaritos, n, pagAtual) {
    const chave = String(Number(n));
    const achados = [];
    for (const g of gabaritos || []) {
      for (const s of g.listas || []) {
        if (s.respostas[chave] !== undefined) achados.push({ tipo: "lista", g, s, resposta: s.respostas[chave] });
      }
      if (g.resolucoes && g.resolucoes[chave]) achados.push({ tipo: "resolucao", g, q: g.resolucoes[chave] });
    }
    const listas = achados.filter((a) => a.tipo === "lista");
    if (listas.length > 1 && pagAtual) {
      // Mesmo PDF da tela: a lista logo depois da página atual vem primeiro.
      const nota = (a) => (a.g.doQuadro && a.s.pag >= pagAtual ? a.s.pag - pagAtual : 1e6 + a.s.pag);
      listas.sort((a, b) => nota(a) - nota(b));
    }
    return { listas, resolucao: achados.find((a) => a.tipo === "resolucao") || null };
  }

  const api = { linhasDaPagina, acharListas, acharResolucoes, acharQuestoes, analisarDocumento, procurar };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.Gabarito = api;
})(typeof window !== "undefined" ? window : globalThis);
