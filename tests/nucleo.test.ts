import assert from "node:assert/strict";
import { test } from "node:test";
import { demoTexto } from "../src/demo.ts";
import { graficoSvg } from "../src/grafico.ts";
import {
  ajustarLuma,
  colorizar,
  EPOCAS,
  fotoDeJson,
  FOTO_DEMO,
  luma,
} from "../src/nucleo.ts";

function rgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

test("ajustarLuma preserva a luminância do cinza", () => {
  for (const cinza of [40, 90, 128, 180, 220]) {
    const cor = ajustarLuma("#4d5468", cinza);
    const [r, g, b] = rgb(cor);
    assert.ok(Math.abs(luma(r, g, b) - cinza) <= 2, `${cor} luma ${luma(r, g, b)} != ${cinza}`);
  }
});

test("demo fixa: 10 regiões, confiança e fidelidade sãs", () => {
  const res = colorizar(FOTO_DEMO);
  assert.equal(res.regioes.length, 10);
  assert.ok(res.confiancaMedia > 50 && res.confiancaMedia < 95);
  assert.ok(res.fidelidadeLuma > 90, `fidelidade ${res.fidelidadeLuma}`);
  for (const r of res.regioes) {
    assert.match(r.cor, /^#[0-9a-f]{6}$/);
    assert.ok(r.justificativa.length > 10);
    assert.ok(r.deltaLuma <= 3, `${r.nome} delta ${r.deltaLuma}`);
  }
});

test("roupa tem menos confiança que céu", () => {
  const res = colorizar(FOTO_DEMO);
  const ceu = res.regioes.find((r) => r.categoria === "ceu")!;
  const roupa = res.regioes.find((r) => r.categoria === "roupa")!;
  assert.ok(roupa.confianca < ceu.confianca);
  assert.ok(res.avisos.some((a) => a.includes("palpite")));
});

test("épocas mudam a paleta da mesma foto", () => {
  const cores = EPOCAS.map((epoca) => {
    const res = colorizar({ ...FOTO_DEMO, epoca, ano: Number(epoca) + 2 });
    return res.regioes.find((r) => r.categoria === "roupa")!.cor;
  });
  assert.equal(new Set(cores).size, EPOCAS.length, `cores repetidas: ${cores}`);
});

test("antes/depois determinístico com rótulos", () => {
  const a = colorizar(FOTO_DEMO).antesDepoisSvg;
  const b = colorizar(FOTO_DEMO).antesDepoisSvg;
  assert.equal(a, b);
  assert.ok(a.includes("antes (P&amp;B original)"));
  assert.ok(a.includes("paleta de 1940"));
});

test("validação rejeita entrada ruim", () => {
  assert.throws(() => fotoDeJson({ titulo: "", epoca: "1940", regioes: [] }));
  assert.throws(() =>
    fotoDeJson({ titulo: "x", epoca: "1850", regioes: [{ nome: "a", cinza: 1, categoria: "ceu", areaPct: 1 }] }),
  );
  assert.throws(() =>
    fotoDeJson({ titulo: "x", epoca: "1940", regioes: [{ nome: "a", cinza: 300, categoria: "ceu", areaPct: 1 }] }),
  );
  assert.throws(() =>
    fotoDeJson({ titulo: "x", epoca: "1940", regioes: [{ nome: "a", cinza: 10, categoria: "neon", areaPct: 1 }] }),
  );
});

test("fotoDeJson aceita area_pct", () => {
  const foto = fotoDeJson({
    titulo: "x", ano: 1925, epoca: "1920",
    regioes: [{ nome: "céu", cinza: 200, categoria: "ceu", area_pct: 40 }],
  });
  assert.equal(foto.regioes[0].areaPct, 40);
});

test("gráfico e demo determinísticos", () => {
  assert.equal(graficoSvg(), graficoSvg());
  assert.ok(graficoSvg().includes("Confiança por região"));
  assert.ok(demoTexto().includes("Retrato de família na varanda"));
  assert.ok(demoTexto().includes("1942"));
});
