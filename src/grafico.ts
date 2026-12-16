// grafico.ts — grafico.svg determinístico: confiança por região da demo,
// com a cor final de cada barra.
import { colorizar, escapar, FOTO_DEMO } from "./nucleo.ts";

export function graficoSvg(): string {
  const res = colorizar(FOTO_DEMO);
  const ordenadas = [...res.regioes].sort((a, b) => b.confianca - a.confianca);
  const barras = ordenadas
    .map((r, i) => {
      const y = 70 + i * 30;
      const largura = (r.confianca / 100) * 380;
      return `<text x="48" y="${y + 16}" font-family="sans-serif" font-size="14" fill="#e6dcc4">${escapar(r.nome)}</text>
<rect x="230" y="${y}" width="${largura.toFixed(1)}" height="20" rx="4" fill="${r.cor}"/>
<text x="${(238 + largura).toFixed(0)}" y="${y + 16}" font-family="sans-serif" font-size="14" fill="#f2e3c2">${r.confianca}% ${r.cor}</text>`;
    })
    .join("\n");
  const altura = 70 + ordenadas.length * 30 + 56;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${altura}" viewBox="0 0 720 ${altura}">
<title>ARA 849 — confiança da colorização por região</title>
<rect width="720" height="${altura}" fill="#2e2418"/>
<text x="48" y="40" font-family="sans-serif" font-size="19" fill="#f2e3c2">Confiança por região — retrato de 1942 (paleta 1940)</text>
${barras}
<text x="48" y="${altura - 18}" font-family="sans-serif" font-size="12" fill="#b8a888">ARA 849 · Colorização Histórica · confiança média ${res.confiancaMedia}% · determinístico, gerado pelo comando grafico</text>
</svg>
`;
}
