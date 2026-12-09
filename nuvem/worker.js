// Sincronização dos quadros do Nissin Whiteboard e do Controle de Estudos (Cloudflare Workers + D1).
// Tudo exige "Authorization: Bearer <CHAVE>" (a CHAVE é um segredo do Worker).
//
//   GET  /ping                      → { ok: true }
//   GET  /quadros                   → [{ uid, etag, nome, atualizado, excluido, apagado }]
//   GET  /quadro/<uid>              → o quadro (JSON), com o etag no cabeçalho ETag
//   PUT  /quadro/<uid>              → grava o corpo (JSON). Cabeçalhos: X-Base (etag que o app conhece,
//                                     "novo" para quadro novo, "*" para sobrescrever; 412 se mudou),
//                                     X-Nome (codificado como URL), X-Atualizado, X-Excluido, X-Apagado ("1"/"0").
//   GET  /arquivos/<uid>            → nomes dos arquivos (páginas de PDF, imagens) do quadro
//   GET  /arquivo/<uid>/<nome>      → o arquivo, em base64
//   PUT  /arquivo/<uid>/<nome>      → grava o arquivo (corpo em base64)
//   GET  /dado/<nome>               → um documento avulso (ex.: "progresso" do Controle de Estudos), com ETag
//   PUT  /dado/<nome>               → grava; X-Base como no quadro ("novo", etag ou "*"); 412 se mudou
//
// O servidor não lê o conteúdo: só corta em pedaços e junta (o plano grátis dá pouco processamento).
const UID = /^[a-f0-9]{32}$/;
const DADO = /^[a-z0-9_-]{1,40}$/;
const NOME = /^[\w.\-]{1,200}$/;
const PEDACO = 600000; // caracteres por linha (no máximo ~1,8 MB em UTF-8; o limite do D1 é 2 MB)

const json = (v, status = 200, extra = {}) =>
  new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", ...extra } });

function igual(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

async function gravarPartes(db, chave, texto) {
  await db.prepare("DELETE FROM partes WHERE chave = ?1").bind(chave).run();
  const n = Math.max(1, Math.ceil(texto.length / PEDACO));
  for (let i = 0; i < n; i++) {
    await db.prepare("INSERT INTO partes (chave, n, texto) VALUES (?1, ?2, ?3)").bind(chave, i, texto.slice(i * PEDACO, (i + 1) * PEDACO)).run();
  }
}

async function lerPartes(db, chave) {
  // Uma a uma, para não juntar vários MB numa só resposta do banco.
  const { results } = await db.prepare("SELECT n FROM partes WHERE chave = ?1 ORDER BY n").bind(chave).all();
  if (!results.length) return null;
  const pedacos = [];
  for (const r of results) {
    pedacos.push(await db.prepare("SELECT texto FROM partes WHERE chave = ?1 AND n = ?2").bind(chave, r.n).first("texto"));
  }
  return pedacos.join("");
}

const apagarPartes = (db, prefixo) => db.prepare("DELETE FROM partes WHERE chave >= ?1 AND chave < ?2").bind(prefixo, prefixo + "\uffff").run();

export default {
  async fetch(req, env) {
    if (!env.CHAVE || !igual(req.headers.get("authorization") || "", `Bearer ${env.CHAVE}`)) return json({ erro: "sem acesso" }, 401);
    const db = env.BANCO;
    const p = new URL(req.url).pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const m = req.method;

    if (m === "GET" && p.length === 1 && p[0] === "ping") return json({ ok: true });

    if (m === "GET" && p.length === 1 && p[0] === "quadros") {
      const { results } = await db.prepare("SELECT uid, etag, nome, atualizado, excluido, apagado FROM quadros").all();
      return json(results.map((r) => ({ ...r, excluido: !!r.excluido, apagado: !!r.apagado })));
    }

    if (p.length === 2 && p[0] === "quadro" && UID.test(p[1])) {
      const uid = p[1];
      const atual = await db.prepare("SELECT etag FROM quadros WHERE uid = ?1").bind(uid).first("etag");
      if (m === "GET") {
        if (!atual) return json({ erro: "não existe" }, 404);
        const texto = await lerPartes(db, `q/${uid}/${atual}`);
        if (texto === null) return json({ erro: "não existe" }, 404);
        return new Response(texto, { headers: { "content-type": "application/json", etag: atual } });
      }
      if (m === "PUT") {
        const base = req.headers.get("x-base");
        if (base === null) return json({ erro: "falta X-Base" }, 400);
        if (base !== "*" && (atual || "novo") !== base) return json({ erro: "mudou", etag: atual || "" }, 412);
        const etag = crypto.randomUUID().replaceAll("-", "");
        const h = (k) => req.headers.get(k) || "";
        const meta = [decodeURIComponent(h("x-nome")).slice(0, 300), decodeURIComponent(h("x-atualizado")).slice(0, 40), h("x-excluido") === "1" ? 1 : 0, h("x-apagado") === "1" ? 1 : 0];
        // O conteúdo novo vai numa chave nova; só troca o etag se ninguém gravou no meio.
        await gravarPartes(db, `q/${uid}/${etag}`, await req.text());
        const r = atual
          ? await db.prepare("UPDATE quadros SET etag = ?2, nome = ?3, atualizado = ?4, excluido = ?5, apagado = ?6 WHERE uid = ?1 AND etag = ?7").bind(uid, etag, ...meta, atual).run()
          : await db.prepare("INSERT INTO quadros (uid, etag, nome, atualizado, excluido, apagado) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (uid) DO NOTHING").bind(uid, etag, ...meta).run();
        if (!r.meta.changes) {
          await apagarPartes(db, `q/${uid}/${etag}`);
          return json({ erro: "mudou" }, 412);
        }
        if (atual) await apagarPartes(db, `q/${uid}/${atual}`);
        if (meta[3]) {
          // Apagado de vez: os arquivos também saem.
          await apagarPartes(db, `a/${uid}/`);
          await db.prepare("DELETE FROM arquivos WHERE uid = ?1").bind(uid).run();
        }
        return json({ etag });
      }
    }

    if (m === "GET" && p.length === 2 && p[0] === "arquivos" && UID.test(p[1])) {
      const { results } = await db.prepare("SELECT nome FROM arquivos WHERE uid = ?1").bind(p[1]).all();
      return json(results.map((r) => r.nome));
    }

    if (p.length === 3 && p[0] === "arquivo" && UID.test(p[1]) && NOME.test(p[2])) {
      const chave = `a/${p[1]}/${p[2]}`;
      if (m === "GET") {
        const texto = await lerPartes(db, chave);
        if (texto === null) return json({ erro: "não existe" }, 404);
        return new Response(texto, { headers: { "content-type": "text/plain" } });
      }
      if (m === "PUT") {
        await gravarPartes(db, chave, await req.text());
        await db.prepare("INSERT OR IGNORE INTO arquivos (uid, nome) VALUES (?1, ?2)").bind(p[1], p[2]).run();
        return json({ ok: true });
      }
    }

    if (p.length === 2 && p[0] === "dado" && DADO.test(p[1])) {
      const nome = p[1];
      const atual = await db.prepare("SELECT etag FROM dados WHERE nome = ?1").bind(nome).first("etag");
      if (m === "GET") {
        const texto = atual ? await lerPartes(db, `d/${nome}/${atual}`) : null;
        if (texto === null) return json({ erro: "não existe" }, 404);
        return new Response(texto, { headers: { "content-type": "application/json", etag: atual } });
      }
      if (m === "PUT") {
        const base = req.headers.get("x-base");
        if (base === null) return json({ erro: "falta X-Base" }, 400);
        if (base !== "*" && (atual || "novo") !== base) return json({ erro: "mudou", etag: atual || "" }, 412);
        const etag = crypto.randomUUID().replaceAll("-", "");
        await gravarPartes(db, `d/${nome}/${etag}`, await req.text());
        const r = atual
          ? await db.prepare("UPDATE dados SET etag = ?2 WHERE nome = ?1 AND etag = ?3").bind(nome, etag, atual).run()
          : await db.prepare("INSERT INTO dados (nome, etag) VALUES (?1, ?2) ON CONFLICT (nome) DO NOTHING").bind(nome, etag).run();
        if (!r.meta.changes) {
          await apagarPartes(db, `d/${nome}/${etag}`);
          return json({ erro: "mudou" }, 412);
        }
        if (atual) await apagarPartes(db, `d/${nome}/${atual}`);
        return json({ etag });
      }
    }

    return json({ erro: "caminho desconhecido" }, 404);
  },
};
