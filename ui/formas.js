"use strict";
// ======================================================================
// Formas geométricas do quadro: geometria, biblioteca e reconhecimento de
// formas desenhadas à mão (segure a caneta parada no fim do traço).
//
// Geometria (campo `g` de um elemento "forma"):
//   { k: "poli",   pts: [x, y, ...], f: true }        polígono (f: fechado)
//   { k: "elipse", cx, cy, rx, ry, a }               elipse (a: rotação em rad)
//   { k: "linha",  pts: [x1, y1, x2, y2], s: 0|1|2 } linha (s: setas na ponta)
//   { k: "solido", n: "cubo"|..., x, y, w, h }       sólido em perspectiva
//   { k: "eixos",  x, y, w, h }                       eixos cartesianos
// ======================================================================
(function (global) {
  const TAU = Math.PI * 2;
  const GRAU = Math.PI / 180;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  // ---------------------------------------------------------------- geometria

  function elipsePts(cx, cy, rx, ry, a = 0, ini = 0, fim = TAU, n = 96) {
    const out = [];
    const c = Math.cos(a), s = Math.sin(a);
    const passos = Math.max(6, Math.ceil((n * Math.abs(fim - ini)) / TAU));
    for (let i = 0; i <= passos; i++) {
      const t = ini + ((fim - ini) * i) / passos;
      const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
      out.push(cx + ex * c - ey * s, cy + ex * s + ey * c);
    }
    return out;
  }

  /** Ponta de seta cheia em (x2, y2), vindo de (x1, y1). */
  function ponta(x1, y1, x2, y2, larg) {
    const tam = 9 + larg * 2.6;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const ab = 26 * GRAU;
    return [
      x2, y2,
      x2 - tam * Math.cos(ang - ab), y2 - tam * Math.sin(ang - ab),
      x2 - tam * Math.cos(ang + ab), y2 - tam * Math.sin(ang + ab),
    ];
  }

  /** Recua (x2, y2) em direção a (x1, y1) para a haste não passar da ponta. */
  function recuar(x1, y1, x2, y2, quanto) {
    const d = dist(x1, y1, x2, y2) || 1;
    const t = Math.min(quanto / d, 0.5);
    return [x2 + (x1 - x2) * t, y2 + (y1 - y2) * t];
  }

  function linhaPartes(pts, setas, larg) {
    let [x1, y1, x2, y2] = pts;
    const out = [];
    const rec = (9 + larg * 2.6) * 0.7;
    if (setas >= 1) out.push({ pts: ponta(x1, y1, x2, y2, larg), fechado: true, cheio: true });
    if (setas >= 2) out.push({ pts: ponta(x2, y2, x1, y1, larg), fechado: true, cheio: true });
    let a = [x1, y1], b = [x2, y2];
    if (setas >= 1) b = recuar(x1, y1, x2, y2, rec);
    if (setas >= 2) a = recuar(x2, y2, x1, y1, rec);
    out.unshift({ pts: [a[0], a[1], b[0], b[1]], fechado: false });
    return out;
  }

  /** Sólidos geométricos desenhados dentro da caixa (x, y, w, h), com arestas ocultas tracejadas. */
  function solidoPartes(n, x, y, w, h) {
    const seg = (...p) => ({ pts: p, fechado: false });
    const trac = (...p) => ({ pts: p, fechado: false, trac: true });
    const cx = x + w / 2;
    switch (n) {
      case "cubo":
      case "paralelepipedo": {
        const d = Math.min(w, h) * (n === "cubo" ? 0.3 : 0.26);
        const A = [x, y + d], B = [x + w - d, y + d], C = [x + w - d, y + h], D = [x, y + h];
        const A2 = [x + d, y], B2 = [x + w, y], C2 = [x + w, y + h - d], D2 = [x + d, y + h - d];
        return [
          { pts: [...A, ...B, ...C, ...D], fechado: true },
          seg(...A, ...A2, ...B2, ...B), seg(...B2, ...C2, ...C),
          trac(...D, ...D2), trac(...D2, ...A2), trac(...D2, ...C2),
        ];
      }
      case "cilindro": {
        const ry = Math.min(h * 0.14, w * 0.3);
        const topo = y + ry, base = y + h - ry;
        return [
          { pts: elipsePts(cx, topo, w / 2, ry), fechado: true },
          seg(x, topo, x, base), seg(x + w, topo, x + w, base),
          { pts: elipsePts(cx, base, w / 2, ry, 0, 0, Math.PI, 48), fechado: false },
          { pts: elipsePts(cx, base, w / 2, ry, 0, Math.PI, TAU, 48), fechado: false, trac: true },
        ];
      }
      case "cone": {
        const ry = Math.min(h * 0.14, w * 0.3);
        const base = y + h - ry;
        return [
          seg(x, base, cx, y, x + w, base),
          { pts: elipsePts(cx, base, w / 2, ry, 0, 0, Math.PI, 48), fechado: false },
          { pts: elipsePts(cx, base, w / 2, ry, 0, Math.PI, TAU, 48), fechado: false, trac: true },
        ];
      }
      case "piramide": {
        const FL = [x, y + h], FR = [x + w * 0.72, y + h], BR = [x + w, y + h * 0.78], BL = [x + w * 0.28, y + h * 0.78];
        const V = [x + w * 0.5, y];
        return [
          seg(...FL, ...FR, ...BR), seg(...FL, ...V, ...FR), seg(...V, ...BR),
          trac(...BR, ...BL, ...FL), trac(...V, ...BL),
        ];
      }
      case "esfera": {
        const r = Math.min(w, h) / 2, cy = y + h / 2;
        const ry = r * 0.3;
        return [
          { pts: elipsePts(cx, cy, w / 2, h / 2), fechado: true },
          { pts: elipsePts(cx, cy, w / 2, ry, 0, 0, Math.PI, 48), fechado: false },
          { pts: elipsePts(cx, cy, w / 2, ry, 0, Math.PI, TAU, 48), fechado: false, trac: true },
        ];
      }
      case "prisma": {
        const P1 = [x, y + h], P2 = [x + w * 0.68, y + h], P3 = [x + w * 0.34, y + h * 0.32];
        const Q1 = [x + w * 0.32, y + h * 0.68], Q2 = [x + w, y + h * 0.68], Q3 = [x + w * 0.66, y];
        return [
          { pts: [...P1, ...P2, ...P3], fechado: true },
          seg(...P2, ...Q2, ...Q3, ...P3),
          trac(...P1, ...Q1, ...Q2), trac(...Q1, ...Q3),
        ];
      }
      default:
        return [{ pts: [x, y, x + w, y, x + w, y + h, x, y + h], fechado: true }];
    }
  }

  function eixosPartes(x, y, w, h, larg) {
    const cx = x + w / 2, cy = y + h / 2;
    const out = [...linhaPartes([x, cy, x + w, cy], 1, larg), ...linhaPartes([cx, y + h, cx, y], 1, larg)];
    const passo = Math.min(w, h) / 10;
    if (Math.min(w, h) < 60) return out; // pequeno demais (ícone): sem marcas
    const t = Math.max(4, passo * 0.18);
    for (let i = 1; i < 5; i++) {
      for (const sgn of [-1, 1]) {
        const px = cx + sgn * i * passo, py = cy + sgn * i * passo;
        if (px > x + t && px < x + w - passo * 0.8) out.push({ pts: [px, cy - t, px, cy + t], fechado: false });
        if (py > y + passo * 0.8 && py < y + h - t) out.push({ pts: [cx - t, py, cx + t, py], fechado: false });
      }
    }
    return out;
  }

  /**
   * Partes desenháveis de uma geometria: polilinhas `{pts, fechado, trac, cheio}`.
   * A primeira parte fechada que não é ponta de seta é a área do preenchimento.
   */
  function partes(g, larg = 3) {
    switch (g.k) {
      case "poli": return [{ pts: g.pts, fechado: g.f !== false }];
      case "elipse": return [{ pts: elipsePts(g.cx, g.cy, g.rx, g.ry, g.a || 0), fechado: true }];
      case "linha": return linhaPartes(g.pts, g.s || 0, larg);
      case "solido": return solidoPartes(g.n, g.x, g.y, g.w, g.h);
      case "eixos": return eixosPartes(g.x, g.y, g.w, g.h, larg);
      case "partes": return g.ps; // sólido/eixos já girados: guarda as linhas prontas
      default: return [];
    }
  }

  /** Aplica `f(x, y) → [x, y]` (mover/redimensionar). `sx`, `sy`: fatores de escala. */
  function transformar(g, f, sx = 1, sy = 1) {
    const mapa = (pts) => {
      const out = new Array(pts.length);
      for (let i = 0; i < pts.length; i += 2) {
        const [a, b] = f(pts[i], pts[i + 1]);
        out[i] = a;
        out[i + 1] = b;
      }
      return out;
    };
    switch (g.k) {
      case "poli":
      case "linha":
        return { ...g, pts: mapa(g.pts) };
      case "partes":
        return { ...g, ps: g.ps.map((p) => ({ ...p, pts: mapa(p.pts) })) };
      case "elipse": {
        const [cx, cy] = f(g.cx, g.cy);
        const a = g.a || 0;
        const reto = Math.abs(Math.sin(2 * a)) < 0.02;
        const trocado = reto && Math.abs(Math.sin(a)) > 0.7;
        let fx = Math.abs(trocado ? sy : sx), fy = Math.abs(trocado ? sx : sy);
        if (!reto) fx = fy = Math.sqrt(Math.abs(sx * sy));
        return { ...g, cx, cy, rx: g.rx * fx, ry: g.ry * fy };
      }
      default: {
        const [x1, y1] = f(g.x, g.y);
        const [x2, y2] = f(g.x + g.w, g.y + g.h);
        return { ...g, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
      }
    }
  }

  function caixaPartes(ps) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of ps) {
      for (let i = 0; i < p.pts.length; i += 2) {
        const x = p.pts[i], y = p.pts[i + 1];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /** Distância de (px, py) ao segmento (ax, ay)-(bx, by). */
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function distPolilinha(pts, fechado, x, y) {
    let m = Infinity;
    const n = pts.length;
    for (let i = 0; i + 3 < n; i += 2) m = Math.min(m, distSeg(x, y, pts[i], pts[i + 1], pts[i + 2], pts[i + 3]));
    if (fechado && n >= 4) m = Math.min(m, distSeg(x, y, pts[n - 2], pts[n - 1], pts[0], pts[1]));
    if (n === 2) m = Math.hypot(x - pts[0], y - pts[1]);
    return m;
  }

  function dentroPoligono(pts, x, y) {
    let dentro = false;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
    }
    return dentro;
  }

  // --------------------------------------------------------------- biblioteca

  function regular(n, x, y, w, h, giro = -Math.PI / 2) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = giro + (i * TAU) / n;
      pts.push(x + w / 2 + (w / 2) * Math.cos(t), y + h / 2 + (h / 2) * Math.sin(t));
    }
    return pts;
  }

  function estrela(x, y, w, h, pontas = 5, interno = 0.42) {
    const pts = [];
    for (let i = 0; i < pontas * 2; i++) {
      const t = -Math.PI / 2 + (i * Math.PI) / pontas;
      const r = i % 2 ? interno : 1;
      pts.push(x + w / 2 + (w / 2) * r * Math.cos(t), y + h / 2 + (h / 2) * r * Math.sin(t));
    }
    return pts;
  }

  const poli = (pts) => ({ k: "poli", pts, f: true });

  /** Formas prontas. `quadrada`: proporção 1:1 por padrão. */
  const BIBLIOTECA = [
    { grupo: "Linhas", id: "linha", nome: "Linha", gerar: (x, y, w, h) => ({ k: "linha", pts: [x, y + h, x + w, y], s: 0 }) },
    { grupo: "Linhas", id: "seta", nome: "Seta", gerar: (x, y, w, h) => ({ k: "linha", pts: [x, y + h, x + w, y], s: 1 }) },
    { grupo: "Linhas", id: "seta2", nome: "Seta dupla", gerar: (x, y, w, h) => ({ k: "linha", pts: [x, y + h, x + w, y], s: 2 }) },
    { grupo: "Linhas", id: "eixos", nome: "Eixos cartesianos", quadrada: true, gerar: (x, y, w, h) => ({ k: "eixos", x, y, w, h }) },
    { grupo: "Planas", id: "retangulo", nome: "Retângulo", proporcao: 1.5, gerar: (x, y, w, h) => poli([x, y, x + w, y, x + w, y + h, x, y + h]) },
    { grupo: "Planas", id: "quadrado", nome: "Quadrado", quadrada: true, gerar: (x, y, w, h) => poli([x, y, x + w, y, x + w, y + h, x, y + h]) },
    { grupo: "Planas", id: "circulo", nome: "Círculo", quadrada: true, gerar: (x, y, w, h) => ({ k: "elipse", cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, a: 0 }) },
    { grupo: "Planas", id: "elipse", nome: "Elipse", proporcao: 1.6, gerar: (x, y, w, h) => ({ k: "elipse", cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, a: 0 }) },
    { grupo: "Planas", id: "triangulo", nome: "Triângulo", proporcao: 1.15, gerar: (x, y, w, h) => poli([x + w / 2, y, x + w, y + h, x, y + h]) },
    { grupo: "Planas", id: "triretangulo", nome: "Triângulo retângulo", gerar: (x, y, w, h) => poli([x, y, x + w, y + h, x, y + h]) },
    { grupo: "Planas", id: "losango", nome: "Losango", proporcao: 0.75, gerar: (x, y, w, h) => poli([x + w / 2, y, x + w, y + h / 2, x + w / 2, y + h, x, y + h / 2]) },
    { grupo: "Planas", id: "trapezio", nome: "Trapézio", proporcao: 1.6, gerar: (x, y, w, h) => poli([x + w * 0.25, y, x + w * 0.75, y, x + w, y + h, x, y + h]) },
    { grupo: "Planas", id: "paralelogramo", nome: "Paralelogramo", proporcao: 1.6, gerar: (x, y, w, h) => poli([x + w * 0.25, y, x + w, y, x + w * 0.75, y + h, x, y + h]) },
    { grupo: "Planas", id: "pentagono", nome: "Pentágono", quadrada: true, gerar: (x, y, w, h) => poli(regular(5, x, y, w, h)) },
    { grupo: "Planas", id: "hexagono", nome: "Hexágono", quadrada: true, gerar: (x, y, w, h) => poli(regular(6, x, y, w, h, 0)) },
    { grupo: "Planas", id: "octogono", nome: "Octógono", quadrada: true, gerar: (x, y, w, h) => poli(regular(8, x, y, w, h, Math.PI / 8)) },
    { grupo: "Planas", id: "estrela", nome: "Estrela", quadrada: true, gerar: (x, y, w, h) => poli(estrela(x, y, w, h)) },
    { grupo: "Sólidos", id: "cubo", nome: "Cubo", quadrada: true, gerar: (x, y, w, h) => ({ k: "solido", n: "cubo", x, y, w, h }) },
    { grupo: "Sólidos", id: "paralelepipedo", nome: "Paralelepípedo", proporcao: 1.6, gerar: (x, y, w, h) => ({ k: "solido", n: "paralelepipedo", x, y, w, h }) },
    { grupo: "Sólidos", id: "cilindro", nome: "Cilindro", proporcao: 0.75, gerar: (x, y, w, h) => ({ k: "solido", n: "cilindro", x, y, w, h }) },
    { grupo: "Sólidos", id: "cone", nome: "Cone", proporcao: 0.8, gerar: (x, y, w, h) => ({ k: "solido", n: "cone", x, y, w, h }) },
    { grupo: "Sólidos", id: "piramide", nome: "Pirâmide", proporcao: 1.1, gerar: (x, y, w, h) => ({ k: "solido", n: "piramide", x, y, w, h }) },
    { grupo: "Sólidos", id: "esfera", nome: "Esfera", quadrada: true, gerar: (x, y, w, h) => ({ k: "solido", n: "esfera", x, y, w, h }) },
    { grupo: "Sólidos", id: "prisma", nome: "Prisma", proporcao: 1.2, gerar: (x, y, w, h) => ({ k: "solido", n: "prisma", x, y, w, h }) },
  ];

  /** Miniatura SVG de uma forma da biblioteca (para o menu). */
  function svgForma(item) {
    const g = item.gerar(3, 3, 26, item.quadrada ? 26 : Math.min(26, 26 / (item.proporcao || 1)));
    const b = caixaPartes(partes(g, 1.2));
    const dx = 16 - (b.x + b.w / 2), dy = 16 - (b.y + b.h / 2);
    const corpo = partes(g, 1.2)
      .map((p) => {
        const d = [];
        for (let i = 0; i < p.pts.length; i += 2) d.push(`${i ? "L" : "M"}${(p.pts[i] + dx).toFixed(1)} ${(p.pts[i + 1] + dy).toFixed(1)}`);
        if (p.fechado) d.push("Z");
        const extra = p.cheio ? ' fill="currentColor"' : p.trac ? ' stroke-dasharray="2 2" opacity=".7"' : "";
        return `<path d="${d.join("")}"${extra}/>`;
      })
      .join("");
    return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${corpo}</svg>`;
  }

  // ----------------------------------------------------------- reconhecimento

  function comprimento(P) {
    let l = 0;
    for (let i = 1; i < P.length; i++) l += dist(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y);
    return l;
  }

  function reamostrar(P, n) {
    const L = comprimento(P);
    if (L === 0) return P.slice();
    const passo = L / (n - 1);
    const out = [P[0]];
    let acum = 0;
    let ant = P[0];
    for (let i = 1; i < P.length; i++) {
      let atual = P[i];
      let d = dist(ant.x, ant.y, atual.x, atual.y);
      while (acum + d >= passo && d > 0) {
        const t = (passo - acum) / d;
        const novo = { x: ant.x + (atual.x - ant.x) * t, y: ant.y + (atual.y - ant.y) * t };
        out.push(novo);
        ant = novo;
        d = dist(ant.x, ant.y, atual.x, atual.y);
        acum = 0;
      }
      acum += d;
      ant = atual;
    }
    while (out.length < n) out.push(P[P.length - 1]);
    return out.slice(0, n);
  }

  /** Ramer–Douglas–Peucker: índices dos vértices que sobram. */
  function rdp(P, eps, i0 = 0, i1 = P.length - 1, out = null) {
    out = out || [i0];
    let maxD = -1, idx = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const d = distSeg(P[i].x, P[i].y, P[i0].x, P[i0].y, P[i1].x, P[i1].y);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps) {
      rdp(P, eps, i0, idx, out);
      rdp(P, eps, idx, i1, out);
    } else {
      out.push(i1);
    }
    return out;
  }

  /** Ângulo `a` aproximado para o múltiplo de `passo` mais próximo, se estiver a menos de `tol`. */
  function encaixarAngulo(a, passo, tol) {
    const alvo = Math.round(a / passo) * passo;
    return Math.abs(a - alvo) <= tol ? alvo : a;
  }

  const angDe = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

  function caixaPts(P) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of P) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, diag: Math.hypot(x1 - x0, y1 - y0) };
  }

  /** Linha reta de a até b, com o ângulo encaixado em 0°/45°/90° quando perto. */
  function linhaReta(a, b, setas) {
    const L = dist(a.x, a.y, b.x, b.y);
    const ang = encaixarAngulo(angDe(a.x, a.y, b.x, b.y), Math.PI / 4, 6 * GRAU);
    return { k: "linha", pts: [a.x, a.y, a.x + L * Math.cos(ang), a.y + L * Math.sin(ang)], s: setas };
  }

  /** Ajuste de elipse por componentes principais e erro radial médio. */
  function ajustarElipse(Q) {
    let mx = 0, my = 0;
    for (const p of Q) { mx += p.x; my += p.y; }
    mx /= Q.length; my /= Q.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of Q) {
      const dx = p.x - mx, dy = p.y - my;
      sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    const a = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    const uv = Q.map((p) => {
      const dx = p.x - mx, dy = p.y - my;
      const u = dx * c + dy * s, v = -dx * s + dy * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u);
      v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      return [u, v];
    });
    const rx = (u1 - u0) / 2, ry = (v1 - v0) / 2;
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    let erro = 0;
    for (const [u, v] of uv) erro += Math.abs(Math.hypot((u - cu) / (rx || 1), (v - cv) / (ry || 1)) - 1);
    erro /= uv.length;
    return { cx: mx + cu * c - cv * s, cy: my + cu * s + cv * c, rx, ry, a, erro };
  }

  function erroPoligono(Q, V, raio) {
    const pts = V.flatMap((v) => [v.x, v.y]);
    let soma = 0;
    for (const p of Q) soma += distPolilinha(pts, true, p.x, p.y);
    return soma / Q.length / (raio || 1);
  }

  /** Vértices de um traço fechado: RDP, tira os quase retos e junta os muito próximos. */
  function vertices(P, L, diag) {
    let V = rdp(P, L * 0.028).map((i) => P[i]);
    if (V.length > 1 && dist(V[0].x, V[0].y, V[V.length - 1].x, V[V.length - 1].y) < diag * 0.02) V.pop();
    for (let mudou = true; mudou && V.length > 3; ) {
      mudou = false;
      // Junta vértices muito próximos (um canto que virou dois).
      for (let i = 0; i < V.length && V.length > 3; i++) {
        const a = V[i], b = V[(i + 1) % V.length];
        const j = (i + 1) % V.length;
        if (dist(a.x, a.y, b.x, b.y) < diag * 0.1) {
          const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          if (j === 0) {
            V[0] = m;
            V.splice(i, 1);
          } else {
            V.splice(i, 2, m);
          }
          mudou = true;
          break;
        }
      }
      if (mudou) continue;
      // Tira o vértice mais "reto" se a curva nele for pequena.
      let menor = Infinity, idx = -1;
      for (let i = 0; i < V.length; i++) {
        const a = V[(i - 1 + V.length) % V.length], b = V[i], c = V[(i + 1) % V.length];
        let d = Math.abs(angDe(b.x, b.y, c.x, c.y) - angDe(a.x, a.y, b.x, b.y));
        if (d > Math.PI) d = TAU - d;
        if (d < menor) { menor = d; idx = i; }
      }
      if (menor < 28 * GRAU) {
        V.splice(idx, 1);
        mudou = true;
      }
    }
    return V;
  }

  const lado = (V, i) => {
    const a = V[i], b = V[(i + 1) % V.length];
    return dist(a.x, a.y, b.x, b.y);
  };

  /** Ângulo interno no vértice i (0..π). */
  function anguloInterno(V, i) {
    const a = V[(i - 1 + V.length) % V.length], b = V[i], c = V[(i + 1) % V.length];
    const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
    return Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) || 1))));
  }

  const centro = (V) => ({ x: V.reduce((s, p) => s + p.x, 0) / V.length, y: V.reduce((s, p) => s + p.y, 0) / V.length });

  function girar(p, c, ang) {
    const co = Math.cos(ang), si = Math.sin(ang);
    const dx = p.x - c.x, dy = p.y - c.y;
    return { x: c.x + dx * co - dy * si, y: c.y + dx * si + dy * co };
  }

  /** Polígono regular de n lados com o primeiro vértice no ângulo `fase`. */
  function poligonoRegular(c, R, n, fase) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(c.x + R * Math.cos(fase + (i * TAU) / n), c.y + R * Math.sin(fase + (i * TAU) / n));
    return pts;
  }

  /** Fase "bonita" (vértice para cima ou lado na horizontal) se estiver perto. */
  function faseEncaixada(fase, n, tol = 12 * GRAU) {
    const passo = TAU / n;
    const candidatos = [-Math.PI / 2, -Math.PI / 2 + passo / 2];
    for (const base of candidatos) {
      const k = Math.round((fase - base) / passo);
      const alvo = base + k * passo;
      if (Math.abs(fase - alvo) <= tol) return alvo;
    }
    return fase;
  }

  function triangulo(V) {
    const L = [0, 1, 2].map((i) => lado(V, i)); // L[i]: lado V[i]→V[i+1]
    const max = Math.max(...L), min = Math.min(...L);
    const c = centro(V);
    if (max / min < 1.16) {
      const R = V.reduce((s, p) => s + dist(p.x, p.y, c.x, c.y), 0) / 3;
      const fase = faseEncaixada(angDe(c.x, c.y, V[0].x, V[0].y), 3);
      return poli(poligonoRegular(c, R, 3, fase));
    }
    // Retângulo: canto perto de 90°.
    for (let i = 0; i < 3; i++) {
      if (Math.abs(anguloInterno(V, i) - Math.PI / 2) < 11 * GRAU) {
        const C = V[i], A = V[(i + 1) % 3], B = V[(i + 2) % 3];
        const la = dist(C.x, C.y, A.x, A.y), lb = dist(C.x, C.y, B.x, B.y);
        const angA = encaixarAngulo(angDe(C.x, C.y, A.x, A.y), Math.PI / 2, 9 * GRAU);
        // B fica do mesmo lado em que foi desenhado.
        const cruz = (A.x - C.x) * (B.y - C.y) - (A.y - C.y) * (B.x - C.x);
        const angB = angA + (cruz >= 0 ? 1 : -1) * (Math.PI / 2);
        return poli([C.x, C.y, C.x + la * Math.cos(angA), C.y + la * Math.sin(angA), C.x + lb * Math.cos(angB), C.y + lb * Math.sin(angB)]);
      }
    }
    // Isósceles: dois lados parecidos.
    for (let i = 0; i < 3; i++) {
      const l1 = L[(i + 2) % 3], l2 = L[i]; // lados que chegam/saem do vértice i
      if (Math.abs(l1 - l2) / Math.max(l1, l2) < 0.1) {
        const apice = V[i], A = V[(i + 1) % 3], B = V[(i + 2) % 3];
        const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        const meia = dist(A.x, A.y, B.x, B.y) / 2;
        let angBase = encaixarAngulo(angDe(B.x, B.y, A.x, A.y), Math.PI / 2, 9 * GRAU);
        const nx = -Math.sin(angBase), ny = Math.cos(angBase);
        const alt = (apice.x - M.x) * nx + (apice.y - M.y) * ny;
        const ux = Math.cos(angBase), uy = Math.sin(angBase);
        return poli([M.x + nx * alt, M.y + ny * alt, M.x + ux * meia, M.y + uy * meia, M.x - ux * meia, M.y - uy * meia]);
      }
    }
    return poli(V.flatMap((p) => [p.x, p.y]));
  }

  function paralelas(a1, a2, tol) {
    let d = Math.abs(a1 - a2) % Math.PI;
    if (d > Math.PI / 2) d = Math.PI - d;
    return d < tol;
  }

  function quadrilatero(V) {
    const angs = [0, 1, 2, 3].map((i) => anguloInterno(V, i));
    const c = centro(V);
    const dir = [0, 1, 2, 3].map((i) => angDe(V[i].x, V[i].y, V[(i + 1) % 4].x, V[(i + 1) % 4].y));
    // Losango: diagonais perpendiculares, de tamanhos diferentes, e lados parecidos.
    const d1 = angDe(V[0].x, V[0].y, V[2].x, V[2].y), d2 = angDe(V[1].x, V[1].y, V[3].x, V[3].y);
    const p = dist(V[0].x, V[0].y, V[2].x, V[2].y) / 2, q = dist(V[1].x, V[1].y, V[3].x, V[3].y) / 2;
    const L = [0, 1, 2, 3].map((i) => lado(V, i));
    if (Math.min(p, q) / Math.max(p, q) < 0.88 && paralelas(d1 + Math.PI / 2, d2, 13 * GRAU) && Math.max(...L) / Math.min(...L) < 1.25) {
      const th = encaixarAngulo(d1, Math.PI / 2, 12 * GRAU);
      const C = { x: (V[0].x + V[2].x + V[1].x + V[3].x) / 4, y: (V[0].y + V[2].y + V[1].y + V[3].y) / 4 };
      const ux = Math.cos(th), uy = Math.sin(th), nx = -uy, ny = ux;
      // Mantém o sentido em que foi desenhado.
      const sentido = (V[1].x - C.x) * nx + (V[1].y - C.y) * ny >= 0 ? 1 : -1;
      return poli([
        C.x - ux * p, C.y - uy * p,
        C.x + nx * q * sentido, C.y + ny * q * sentido,
        C.x + ux * p, C.y + uy * p,
        C.x - nx * q * sentido, C.y - ny * q * sentido,
      ]);
    }
    // Retângulo / quadrado.
    if (angs.every((a) => Math.abs(a - Math.PI / 2) < 16 * GRAU)) {
      let sx = 0, sy = 0;
      for (const a of dir) { sx += Math.cos(4 * a); sy += Math.sin(4 * a); }
      const th = encaixarAngulo(Math.atan2(sy, sx) / 4, Math.PI / 4, 9 * GRAU);
      const co = Math.cos(th), si = Math.sin(th);
      const us = V.map((p) => (p.x - c.x) * co + (p.y - c.y) * si).sort((a, b) => a - b);
      const vs = V.map((p) => -(p.x - c.x) * si + (p.y - c.y) * co).sort((a, b) => a - b);
      let w = (us[2] + us[3] - us[0] - us[1]) / 2, h = (vs[2] + vs[3] - vs[0] - vs[1]) / 2;
      const cu = (us[0] + us[1] + us[2] + us[3]) / 4, cv = (vs[0] + vs[1] + vs[2] + vs[3]) / 4;
      if (Math.abs(w - h) / Math.max(w, h) < 0.12) w = h = (w + h) / 2;
      const C = { x: c.x + cu * co - cv * si, y: c.y + cu * si + cv * co };
      const cantos = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
      return poli(cantos.flatMap(([u, v]) => [C.x + u * co - v * si, C.y + u * si + v * co]));
    }
    const par02 = paralelas(dir[0], dir[2], 10 * GRAU), par13 = paralelas(dir[1], dir[3], 10 * GRAU);
    // Paralelogramo.
    if (par02 && par13) {
      const e1x = (V[1].x - V[0].x + V[2].x - V[3].x) / 2, e1y = (V[1].y - V[0].y + V[2].y - V[3].y) / 2;
      let e2x = (V[3].x - V[0].x + V[2].x - V[1].x) / 2, e2y = (V[3].y - V[0].y + V[2].y - V[1].y) / 2;
      const a1 = encaixarAngulo(Math.atan2(e1y, e1x), Math.PI / 2, 9 * GRAU), l1 = Math.hypot(e1x, e1y);
      const ex = l1 * Math.cos(a1), ey = l1 * Math.sin(a1);
      const A = { x: c.x - (ex + e2x) / 2, y: c.y - (ey + e2y) / 2 };
      return poli([A.x, A.y, A.x + ex, A.y + ey, A.x + ex + e2x, A.y + ey + e2y, A.x + e2x, A.y + e2y]);
    }
    // Trapézio: um par de lados paralelos.
    if (par02 || par13) {
      const k = par02 ? 0 : 1; // lados k e k+2 paralelos
      const A = V[k], B = V[k + 1], Cc = V[(k + 2) % 4], D = V[(k + 3) % 4];
      let ux = B.x - A.x + Cc.x - D.x, uy = B.y - A.y + Cc.y - D.y;
      const ang = encaixarAngulo(Math.atan2(uy, ux), Math.PI / 2, 9 * GRAU);
      ux = Math.cos(ang); uy = Math.sin(ang);
      const mAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, mCD = { x: (Cc.x + D.x) / 2, y: (Cc.y + D.y) / 2 };
      const lAB = dist(A.x, A.y, B.x, B.y) / 2, lCD = dist(Cc.x, Cc.y, D.x, D.y) / 2;
      // Normal: distância entre as bases.
      const nx = -uy, ny = ux;
      const h = (mCD.x - mAB.x) * nx + (mCD.y - mAB.y) * ny;
      let desl = (mCD.x - mAB.x) * ux + (mCD.y - mAB.y) * uy;
      // Pernas parecidas → trapézio isósceles.
      const p1 = dist(B.x, B.y, Cc.x, Cc.y), p2 = dist(D.x, D.y, A.x, A.y);
      if (Math.abs(p1 - p2) / Math.max(p1, p2) < 0.14) desl = 0;
      const m2 = { x: mAB.x + ux * desl + nx * h, y: mAB.y + uy * desl + ny * h };
      return poli([
        mAB.x - ux * lAB, mAB.y - uy * lAB, mAB.x + ux * lAB, mAB.y + uy * lAB,
        m2.x + ux * lCD, m2.y + uy * lCD, m2.x - ux * lCD, m2.y - uy * lCD,
      ]);
    }
    return poli(V.flatMap((p) => [p.x, p.y]));
  }

  function poligono(V) {
    const n = V.length;
    if (n === 3) return triangulo(V);
    if (n === 4) return quadrilatero(V);
    const c = centro(V);
    const raios = V.map((p) => dist(p.x, p.y, c.x, c.y));
    // Estrela de 5 pontas: raios alternando entre grande e pequeno.
    if (n === 10) {
      const pares = raios.filter((_, i) => i % 2 === 0), impares = raios.filter((_, i) => i % 2 === 1);
      const mp = pares.reduce((s, r) => s + r, 0) / 5, mi = impares.reduce((s, r) => s + r, 0) / 5;
      const alterna = Math.min(...(mp > mi ? pares : impares)) > Math.max(...(mp > mi ? impares : pares));
      const ext = mp > mi ? 0 : 1;
      // As pontas de uma estrela são agudas (36° na estrela regular).
      const pontasAgudas = [0, 2, 4, 6, 8].every((i) => anguloInterno(V, i + ext) < 70 * GRAU);
      if (alterna && pontasAgudas && Math.min(mp, mi) / Math.max(mp, mi) < 0.75) {
        const R = Math.max(mp, mi), r = Math.min(mp, mi);
        const fase = faseEncaixada(angDe(c.x, c.y, V[ext].x, V[ext].y), 5);
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const t = fase + (i * Math.PI) / 5;
          const rr = i % 2 ? r : R;
          pts.push(c.x + rr * Math.cos(t), c.y + rr * Math.sin(t));
        }
        return poli(pts);
      }
    }
    // Polígonos regulares (5, 6, 7, 8 lados).
    if (n >= 5 && n <= 8) {
      const L = V.map((_, i) => lado(V, i));
      const media = L.reduce((s, l) => s + l, 0) / n;
      const desvio = Math.sqrt(L.reduce((s, l) => s + (l - media) ** 2, 0) / n) / media;
      const mr = raios.reduce((s, r) => s + r, 0) / n;
      const desvioR = Math.sqrt(raios.reduce((s, r) => s + (r - mr) ** 2, 0) / n) / mr;
      if (desvio < 0.24 && desvioR < 0.14) {
        return poli(poligonoRegular(c, mr, n, faseEncaixada(angDe(c.x, c.y, V[0].x, V[0].y), n)));
      }
    }
    // Polígono qualquer: só se tiver poucos lados e não se cruzar (senão é rabisco).
    if (n > 6 || seCruza(V)) return null;
    return poli(V.flatMap((p) => [p.x, p.y]));
  }

  function seCruza(V) {
    const n = V.length;
    const cruza = (a, b, c, d) => {
      const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
      return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
    };
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (cruza(V[i], V[(i + 1) % n], V[j], V[(j + 1) % n])) return true;
      }
    }
    return false;
  }

  /**
   * Reconhece um traço feito à mão. `pts`: [x, y, ...] em coordenadas do quadro.
   * `minimo`: tamanho mínimo (em unidades do quadro) para tentar reconhecer.
   * Devolve uma geometria ou `null`.
   */
  function reconhecer(pts, minimo = 10) {
    let P = [];
    for (let i = 0; i < pts.length; i += 2) {
      const p = { x: pts[i], y: pts[i + 1] };
      const u = P[P.length - 1];
      if (!u || u.x !== p.x || u.y !== p.y) P.push(p);
    }
    if (P.length < 3) return null;
    const caixa = caixaPts(P);
    if (caixa.diag < minimo) return null;
    const L = comprimento(P);
    const ini = P[0], fim = P[P.length - 1];

    // Fechado? Ou o fim chega perto do início, ou passa por ele (corta o excesso).
    let fechado = false;
    let melhor = Infinity, corte = -1;
    for (let i = Math.floor(P.length * 0.6); i < P.length; i++) {
      const d = dist(P[i].x, P[i].y, ini.x, ini.y);
      if (d < melhor) { melhor = d; corte = i; }
    }
    if (comprimento(P.slice(0, corte + 1)) > caixa.diag * 1.6 && melhor < caixa.diag * 0.2) {
      fechado = true;
      P = P.slice(0, corte + 1);
    } else if (dist(ini.x, ini.y, fim.x, fim.y) < caixa.diag * 0.22 && L > caixa.diag * 1.8) {
      fechado = true;
    }

    if (!fechado) {
      const corda = dist(ini.x, ini.y, fim.x, fim.y);
      if (corda / L > 0.9) return linhaReta(ini, fim, 0);
      // Quase reta com tremor da mão: nenhum ponto se afasta muito da reta início→fim.
      if (corda > caixa.diag * 0.85) {
        let desvio = 0;
        for (const p of P) desvio = Math.max(desvio, distSeg(p.x, p.y, ini.x, ini.y, fim.x, fim.y));
        if (desvio < corda * 0.1) return linhaReta(ini, fim, 0);
      }
      // Seta: haste longa e uma ponta pequena perto do fim da haste.
      const idx = rdp(P, Math.max(L * 0.035, minimo * 0.3));
      if (idx.length >= 3) {
        const A = P[idx[0]], T = P[idx[1]];
        const haste = dist(A.x, A.y, T.x, T.y);
        const resto = P.slice(idx[1]);
        const compResto = comprimento(resto);
        const ux = (T.x - A.x) / haste, uy = (T.y - A.y) / haste;
        const perto = resto.every((p) => dist(p.x, p.y, T.x, T.y) < haste * 0.5);
        const volta = resto.some((p) => (T.x - p.x) * ux + (T.y - p.y) * uy > haste * 0.08);
        const retaHaste = comprimento(P.slice(0, idx[1] + 1)) / haste < 1.08;
        if (haste > L * 0.45 && perto && volta && retaHaste && compResto > haste * 0.12) return linhaReta(A, T, 1);
      }
      // Arco aberto (ex.: a curva da meia-lua, feita depois da reta da base).
      const arco = arcoAberto(P, caixa.diag);
      if (arco) return arco;
      // Linha quebrada com poucos segmentos retos.
      const V = rdp(P, caixa.diag * 0.04).map((i) => P[i]);
      if (V.length >= 3 && V.length <= 5) {
        const ptsV = V.flatMap((p) => [p.x, p.y]);
        let erro = 0;
        for (const p of P) erro += distPolilinha(ptsV, false, p.x, p.y);
        erro /= P.length;
        const curtos = V.some((p, i) => i > 0 && dist(p.x, p.y, V[i - 1].x, V[i - 1].y) < caixa.diag * 0.12);
        if (erro < caixa.diag * 0.018 && !curtos) return { k: "poli", pts: ptsV, f: false };
      }
      return null;
    }

    const Q = reamostrar(P, 96);
    const el = ajustarElipse(Q);
    const raio = (el.rx + el.ry) / 2;
    const V = vertices(P, comprimento(P), caixa.diag);
    const ePoli = V.length >= 3 ? erroPoligono(Q, V, raio) : Infinity;

    // Quanto mais lados, mais o polígono parece um círculo: exige vantagem maior.
    const vantagem = V.length <= 5 ? 0.85 : V.length <= 6 ? 0.7 : 0.55;
    const usarPoligono = V.length >= 3 && V.length <= 10 && ePoli < 0.075 && ePoli < el.erro * vantagem;
    // Um lado reto e o resto curvo (ex.: semicírculo): ganha se encaixar melhor que o polígono e a elipse.
    const ac = arcoComCorda(Q, raio, caixa.diag);
    // Polígono de 5+ lados imita bem uma curva: para ganhar do arco, ele precisa encaixar bem melhor.
    const exigencia = V.length >= 5 ? 0.7 : 0.9;
    if (ac && ac.erro < 0.07 && !(ePoli < ac.erro * exigencia) && ac.erro < el.erro * 0.9) return ac.forma;
    // Mão tremida: o polígono acompanha cada tremida e encaixa "melhor". Mas se, tirando as duas
    // quinas da reta, todos os cantos viram pouco (curva suave, sem quina), é um arco.
    if (ac && ac.erro < 0.1 && V.length >= 5 && ac.erro < el.erro) {
      const giros = V.map((p, i) => {
        const a = V[(i - 1 + V.length) % V.length], c = V[(i + 1) % V.length];
        let d = Math.atan2(c.y - p.y, c.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x);
        d = Math.atan2(Math.sin(d), Math.cos(d));
        return Math.abs(d);
      }).sort((x, y) => y - x);
      const resto = giros.slice(2);
      if (resto.every((g) => g < 62 * GRAU) && resto.filter((g) => g > 12 * GRAU).length >= 3) return ac.forma;
    }
    if (!usarPoligono && el.erro < 0.11 && el.rx > 0 && el.ry > 0) {
      let { cx, cy, rx, ry, a } = el;
      if (Math.min(rx, ry) / Math.max(rx, ry) > 0.86) {
        rx = ry = (rx + ry) / 2;
        a = 0;
      } else {
        a = encaixarAngulo(a, Math.PI / 2, 10 * GRAU);
        // Guarda sempre com a rotação entre -45° e 45°.
        if (Math.abs(Math.abs(a) - Math.PI / 2) < 1e-6) { [rx, ry] = [ry, rx]; a = 0; }
      }
      return { k: "elipse", cx, cy, rx, ry, a };
    }
    if (V.length >= 3 && V.length <= 10 && ePoli < 0.1) return poligono(V);
    return null;
  }

  /**
   * Forma fechada com um lado reto e o resto em curva (semicírculo, arco de círculo apoiado
   * numa reta). Devolve { forma, erro } ou null. `erro` na mesma escala de erroPoligono.
   */
  function arcoComCorda(Q, raio, diag) {
    const n = Q.length;
    if (n < 24) return null;
    const tol = diag * 0.045;
    // Maior trecho reto, dando a volta (o traço é fechado).
    let melhor = null;
    for (let i = 0; i < n; i++) {
      const A = Q[i];
      for (let k = Math.floor(n * 0.25); k <= Math.floor(n * 0.55); k++) {
        const B = Q[(i + k) % n];
        let ok = true;
        for (let t = 1; t < k && ok; t++) {
          const q = Q[(i + t) % n];
          if (distSeg(q.x, q.y, A.x, A.y, B.x, B.y) > tol) ok = false;
        }
        if (!ok) break;
        if (!melhor || k > melhor.k) melhor = { i, k };
      }
    }
    if (!melhor) return null;
    // Reta ajustada (mínimos quadrados) aos pontos do trecho reto; as pontas são projetadas nela.
    const run = [];
    for (let t = 0; t <= melhor.k; t++) run.push(Q[(melhor.i + t) % n]);
    const gx = run.reduce((s, q) => s + q.x, 0) / run.length, gy = run.reduce((s, q) => s + q.y, 0) / run.length;
    let sxx = 0, sxy = 0, syy = 0;
    for (const q of run) { sxx += (q.x - gx) ** 2; sxy += (q.x - gx) * (q.y - gy); syy += (q.y - gy) ** 2; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const proj = (q) => { const t = (q.x - gx) * dx + (q.y - gy) * dy; return { x: gx + t * dx, y: gy + t * dy }; };
    const A = proj(run[0]), B = proj(run[run.length - 1]);
    const c = dist(A.x, A.y, B.x, B.y);
    if (c < diag * 0.4) return null;
    // Lado do arco e a altura dele (flecha) em relação à reta.
    const ux = (B.x - A.x) / c, uy = (B.y - A.y) / c;
    let nx = -uy, ny = ux;
    const arco = [];
    for (let t = melhor.k + 1; t < n; t++) arco.push(Q[(melhor.i + t) % n]);
    if (arco.length < 6) return null;
    let soma = 0;
    for (const q of arco) soma += (q.x - A.x) * nx + (q.y - A.y) * ny;
    if (soma < 0) { nx = -nx; ny = -ny; }
    let h = 0, voltou = 0;
    for (const q of arco) {
      const s = (q.x - A.x) * nx + (q.y - A.y) * ny;
      h = Math.max(h, s);
      if (s < -tol) voltou++;
    }
    if (voltou > arco.length * 0.1 || h < c * 0.15) return null;
    if (Math.abs(h - c / 2) < c * 0.12) h = c / 2; // quase meia-volta: semicírculo perfeito
    // Círculo que passa por A e B com essa flecha.
    const r = (c * c / 4 + h * h) / (2 * h);
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const cx = mx + nx * (h - r), cy = my + ny * (h - r);
    const a0 = Math.atan2(A.y - cy, A.x - cx), a1 = Math.atan2(B.y - cy, B.x - cx);
    const topo = Math.atan2(my + ny * h - cy, mx + nx * h - cx);
    // Vai de A até B passando pelo topo do arco.

    const norm = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const passaTopo = norm(topo - a0) <= norm(a1 - a0);
    let varre = passaTopo ? norm(a1 - a0) : norm(a1 - a0) - 2 * Math.PI;
    const passos = Math.max(16, Math.round(Math.abs(varre) / (Math.PI / 36)));
    const pts = [];
    for (let s = 0; s <= passos; s++) {
      const ang = a0 + (varre * s) / passos;
      pts.push(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
    }
    const erroDe = (ps) => {
      let e = 0;
      for (const q of Q) e += Math.min(distPolilinha(ps, false, q.x, q.y), distSeg(q.x, q.y, A.x, A.y, B.x, B.y));
      return e / n / (raio || 1);
    };
    let erro = erroDe(pts);
    let forma = { k: "poli", pts, f: true };
    // Meia-elipse com a reta como eixo: acompanha melhor a "meia-lua" mais achatada ou mais alta.
    // Só quando a curva é alta o bastante (senão o arco de círculo raso fica melhor).
    if (h > c * 0.25) {
      const hElipse = Math.abs(h - c / 2) < c * 0.12 ? c / 2 : h;
      const pe = [];
      for (let s = 0; s <= 48; s++) {
        const t = (Math.PI * s) / 48;
        pe.push(mx - ux * (c / 2) * Math.cos(t) + nx * hElipse * Math.sin(t), my - uy * (c / 2) * Math.cos(t) + ny * hElipse * Math.sin(t));
      }
      const erroE = erroDe(pe);
      if (erroE < erro) { erro = erroE; forma = { k: "poli", pts: pe, f: true }; }
    }
    return { forma, erro };
  }

  /** Traço aberto que é um arco liso de uma ponta à outra: devolve o arco de círculo
   *  (ou meia-elipse) pelas duas pontas, ou null se tiver quina / não encaixar. */
  function arcoAberto(P, diag) {
    const A = P[0], B = P[P.length - 1];
    const c = dist(A.x, A.y, B.x, B.y);
    if (c < diag * 0.5) return null;
    const Q = reamostrar(P, 64);
    const ux = (B.x - A.x) / c, uy = (B.y - A.y) / c;
    let nx = -uy, ny = ux, soma = 0;
    for (const q of Q) soma += (q.x - A.x) * nx + (q.y - A.y) * ny;
    if (soma < 0) { nx = -nx; ny = -ny; }
    let h = 0, voltou = 0;
    for (const q of Q) {
      const s = (q.x - A.x) * nx + (q.y - A.y) * ny;
      h = Math.max(h, s);
      if (s < -c * 0.04) voltou++;
    }
    if (voltou > 2 || h < c * 0.12 || h > c * 1.2) return null;
    // Sem quina: a direção do traço vira sempre para o mesmo lado e aos poucos.
    const passo = 4, dirs = [];
    for (let i = 0; i + passo < Q.length; i += passo) dirs.push(Math.atan2(Q[i + passo].y - Q[i].y, Q[i + passo].x - Q[i].x));
    const giros = [];
    for (let i = 1; i < dirs.length; i++) {
      let d = dirs[i] - dirs[i - 1];
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      giros.push(d);
    }
    const sinal = Math.sign(giros.reduce((a, d) => a + d, 0)) || 1;
    let contra = 0, maior = 0;
    for (const d of giros) {
      if (d * sinal < -12 * GRAU) contra++;
      maior = Math.max(maior, Math.abs(d));
    }
    if (contra > 1 || maior > 55 * GRAU) return null;
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const erroDe = (ps) => {
      let e = 0;
      for (const q of Q) e += distPolilinha(ps, false, q.x, q.y);
      return e / Q.length / Math.max(c, h);
    };
    const candidatos = [];
    // Arco de círculo pelas pontas com essa flecha.
    const hc = Math.abs(h - c / 2) < c * 0.1 ? c / 2 : h;
    {
      const r = (c * c / 4 + hc * hc) / (2 * hc);
      const cx = mx + nx * (hc - r), cy = my + ny * (hc - r);
      const a0 = Math.atan2(A.y - cy, A.x - cx), a1 = Math.atan2(B.y - cy, B.x - cx);
      const topo = Math.atan2(my + ny * hc - cy, mx + nx * hc - cx);
      const norm = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const varre = norm(topo - a0) <= norm(a1 - a0) ? norm(a1 - a0) : norm(a1 - a0) - 2 * Math.PI;
      const passos = Math.max(16, Math.round(Math.abs(varre) / (Math.PI / 36)));
      const pts = [];
      for (let s = 0; s <= passos; s++) {
        const ang = a0 + (varre * s) / passos;
        pts.push(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
      }
      candidatos.push(pts);
    }
    // Meia-elipse com a corda como eixo.
    if (h > c * 0.2) {
      const pe = [];
      for (let s = 0; s <= 48; s++) {
        const t = (Math.PI * s) / 48;
        pe.push(mx - ux * (c / 2) * Math.cos(t) + nx * hc * Math.sin(t), my - uy * (c / 2) * Math.cos(t) + ny * hc * Math.sin(t));
      }
      candidatos.push(pe);
    }
    // Arco torto (topo fora do meio): círculo pelas duas pontas e pelo ponto do meio do traço.
    {
      const M = Q[Math.floor(Q.length / 2)];
      const ax = A.x, ay = A.y, bx = M.x, by = M.y, qx = B.x, qy = B.y;
      const dd = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by));
      if (Math.abs(dd) > 1e-6) {
        const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, q2 = qx * qx + qy * qy;
        const cx = (a2 * (by - qy) + b2 * (qy - ay) + q2 * (ay - by)) / dd;
        const cy = (a2 * (qx - bx) + b2 * (ax - qx) + q2 * (bx - ax)) / dd;
        const r = dist(cx, cy, ax, ay);
        const a0 = Math.atan2(ay - cy, ax - cx), am = Math.atan2(by - cy, bx - cx), a1 = Math.atan2(qy - cy, qx - cx);
        const norm = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const varre = norm(am - a0) <= norm(a1 - a0) ? norm(a1 - a0) : norm(a1 - a0) - 2 * Math.PI;
        const passos = Math.max(16, Math.round(Math.abs(varre) / (Math.PI / 36)));
        const pts = [];
        for (let s = 0; s <= passos; s++) {
          const ang = a0 + (varre * s) / passos;
          pts.push(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
        }
        candidatos.push(pts);
      }
    }
    let melhor = null, erro = Infinity;
    for (const ps of candidatos) {
      const e = erroDe(ps);
      if (e < erro) { erro = e; melhor = ps; }
    }
    if (globalThis.DEPURAR) console.log("arcoAberto", { c, h, contra, maior: maior / GRAU, erro });
    return erro < 0.03 ? { k: "poli", pts: melhor, f: false } : null;
  }

  /** Para o marca-texto: segurar no fim deixa o traço reto. */
  function retificar(pts) {
    const n = pts.length;
    if (n < 4) return null;
    const g = linhaReta({ x: pts[0], y: pts[1] }, { x: pts[n - 2], y: pts[n - 1] }, 0);
    return g.pts;
  }

  const api = {
    partes, transformar, caixaPartes, distPolilinha, distSeg, dentroPoligono,
    reconhecer, retificar, linhaReta, BIBLIOTECA, svgForma, elipsePts,
  };
  global.Formas = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
