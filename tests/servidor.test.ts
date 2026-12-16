import assert from "node:assert/strict";
import { test } from "node:test";
import { criarServidor } from "../src/servidor.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  const porta = typeof endereco === "object" && endereco ? endereco.port : 0;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.close();
  }
}

test("health, demo, colorizar, página e 404", async () => {
  await comServidor(async (base) => {
    const health = await (await fetch(`${base}/api/health`)).json() as any;
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara849");
    assert.equal(health.porta, 8490);

    const demo = await (await fetch(`${base}/api/demo`)).json() as any;
    assert.equal(demo.foto.ano, 1942);
    assert.equal(demo.regioes.length, 10);
    assert.ok(demo.antes_depois_svg.includes("<svg"));

    const resp = await fetch(`${base}/api/colorizar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        titulo: "Praça em 1925", ano: 1925, epoca: "1920",
        regioes: [
          { nome: "céu", cinza: 205, categoria: "ceu", areaPct: 40 },
          { nome: "vestido", cinza: 80, categoria: "roupa", areaPct: 10 },
        ],
      }),
    });
    assert.equal(resp.status, 200);
    const colorido = await resp.json() as any;
    assert.equal(colorido.regioes.length, 2);
    assert.match(colorido.regioes[0].cor, /^#[0-9a-f]{6}$/);

    const ruim = await fetch(`${base}/api/colorizar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ titulo: "", regioes: [] }),
    });
    assert.equal(ruim.status, 400);

    const pagina = await (await fetch(`${base}/`)).text();
    assert.ok(pagina.includes("Álbum de Família"));
    assert.ok(pagina.includes("cantoneira"));

    const naoAchou = await fetch(`${base}/nada`);
    assert.equal(naoAchou.status, 404);
  });
});
