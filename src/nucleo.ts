// nucleo.ts — ARA 849 Colorização Histórica.
//
// Entrada: cena P&B descrita por regiões (nome, cinza 0–255, categoria,
// área %) + época. Saída: cada região colorizada com paleta de época
// ajustada à luminância original (o cinza manda no claro/escuro, a época
// manda no matiz), justificativa histórica da cor, confiança e checagens
// de fidelidade. SVG antes/depois procedural e determinístico.
// Zero dependências; nada sai da máquina.

export type Categoria =
  | "pele" | "ceu" | "vegetacao" | "roupa" | "madeira"
  | "pedra" | "metal" | "tecido-claro" | "terra" | "agua";

export interface Regiao {
  nome: string;
  cinza: number; // 0..255
  categoria: Categoria;
  areaPct: number;
}

export interface FotoPB {
  titulo: string;
  ano: number;
  epoca: string; // "1900" | "1920" | "1940" | "1960"
  regioes: Regiao[];
}

export interface RegiaoColorida extends Regiao {
  cor: string; // #rrggbb
  justificativa: string;
  confianca: number; // 0..100
  deltaLuma: number; // diferença de luminância antes/depois (0..255)
}

export interface Resultado {
  foto: FotoPB;
  regioes: RegiaoColorida[];
  confiancaMedia: number;
  fidelidadeLuma: number; // 0..100, 100 = luminância intacta
  avisos: string[];
  antesDepoisSvg: string;
}

// Paletas de época: cor-base por categoria + nota histórica.
// 1900: corantes naturais/anilina inicial, tons terrosos e desbotados.
// 1920: Art Déco, cores mais saturadas e tecidos sintéticos surgindo.
// 1940: austeridade de guerra, tecidos utilitários, tons sóbrios.
// 1960: cor industrial plena, plásticos e tintas vivas.
const PALETAS: Record<string, Record<Categoria, { cor: string; nota: string }>> = {
  "1900": {
    pele: { cor: "#c99a72", nota: "pele ao natural, sem maquiagem industrial" },
    ceu: { cor: "#a8bfd0", nota: "céu lavado das emulsões ortocromáticas da época" },
    vegetacao: { cor: "#6a7d4f", nota: "verde de corante natural, pouco saturado" },
    roupa: { cor: "#4a3f3a", nota: "lã escura tingida com anilina inicial" },
    madeira: { cor: "#7a5a3e", nota: "madeira encerada, verniz de goma-laca" },
    pedra: { cor: "#9a948a", nota: "pedra e cal sem pintura industrial" },
    metal: { cor: "#6e6a62", nota: "ferro fundido e latão fosco" },
    "tecido-claro": { cor: "#e6dcc4", nota: "linho e algodão crus, amarelados" },
    terra: { cor: "#8a6f4d", nota: "terra batida sem pavimento" },
    agua: { cor: "#5d7d84", nota: "água esverdeada de rio/poço" },
  },
  "1920": {
    pele: { cor: "#d2a07a", nota: "pó de arroz e batom começam a aparecer" },
    ceu: { cor: "#8fb8d8", nota: "céu mais azul com filmes pancromáticos" },
    vegetacao: { cor: "#55803f", nota: "verde vivo de jardins urbanos" },
    roupa: { cor: "#5a3d5e", nota: "roxo e bordô Art Déco em rayon" },
    madeira: { cor: "#8a5f36", nota: "móveis de imbuia envernizada" },
    pedra: { cor: "#a39a8c", nota: "fachadas em tom pastel" },
    metal: { cor: "#8a8d90", nota: "cromados dos primeiros automóveis" },
    "tecido-claro": { cor: "#f0e8d4", nota: "algodão branqueado industrial" },
    terra: { cor: "#97754f", nota: "ruas de terra e paralelepípedo" },
    agua: { cor: "#4d7d96", nota: "azul-esverdeado de piscina e mar" },
  },
  "1940": {
    pele: { cor: "#c98f66", nota: "pele sem cosmético, trabalho ao sol" },
    ceu: { cor: "#93b4cc", nota: "céu sóbrio, filmes de guerra" },
    vegetacao: { cor: "#4f7a42", nota: "verde de horta e quintal produtivo" },
    roupa: { cor: "#4d5468", nota: "tecido utilitário azul-acinzentado do racionamento" },
    madeira: { cor: "#77522f", nota: "madeira reaproveitada, pouco verniz" },
    pedra: { cor: "#99917f", nota: "concreto e pedra sem pintura nova" },
    metal: { cor: "#777c80", nota: "metal escasso, fosco e remendado" },
    "tecido-claro": { cor: "#e9e0ca", nota: "algodão de lençol e camisa de domingo" },
    terra: { cor: "#8f6c44", nota: "terra de quintal e estrada" },
    agua: { cor: "#527f8f", nota: "água de tanque e rio" },
  },
  "1960": {
    pele: { cor: "#cf9a6e", nota: "bronzeado de praia vira moda" },
    ceu: { cor: "#6fb0e0", nota: "azul pleno dos filmes coloridos" },
    vegetacao: { cor: "#3f8a3a", nota: "verde saturado de gramado cuidado" },
    roupa: { cor: "#c24a3a", nota: "vermelho vivo de tecido sintético" },
    madeira: { cor: "#9a6a3c", nota: "fórmica e madeira clara escandinava" },
    pedra: { cor: "#a8a294", nota: "concreto aparente modernista" },
    metal: { cor: "#9aa0a4", nota: "cromo brilhante de eletrodoméstico" },
    "tecido-claro": { cor: "#f4f0e2", nota: "branco ótico com alvejante moderno" },
    terra: { cor: "#a07a4e", nota: "asfalto chegando, terra mais clara" },
    agua: { cor: "#3d84b0", nota: "azul de piscina de azulejo" },
  },
};

export const EPOCAS = Object.keys(PALETAS);
export const CATEGORIAS = Object.keys(PALETAS["1940"]) as Categoria[];

// Confiança base por categoria: pele/céu/vegetação são previsíveis;
// roupa e tecido dependem de moda e tingimento — menos certeza.
const CONFIANCA_BASE: Record<Categoria, number> = {
  pele: 82, ceu: 88, vegetacao: 84, agua: 80, terra: 78,
  madeira: 72, pedra: 74, metal: 68, roupa: 55, "tecido-claro": 62,
};

function hexParaRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function rgbParaHex(r: number, g: number, b: number): string {
  const q = (c: number) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0");
  return `#${q(r)}${q(g)}${q(b)}`;
}

export function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Escala a cor-base para ter exatamente a luminância do cinza original. */
export function ajustarLuma(corBase: string, cinza: number): string {
  const [r, g, b] = hexParaRgb(corBase);
  const l = luma(r, g, b);
  if (l < 1) return rgbParaHex(cinza, cinza, cinza);
  const k = cinza / l;
  // mistura com o cinza quando a escala estouraria o gamut, preservando a luma
  const estourou = Math.max(r * k, g * k, b * k) > 255;
  if (!estourou) return rgbParaHex(r * k, g * k, b * k);
  let t = 0; // fração de cinza misturada
  for (let i = 0; i <= 20; i++) {
    t = i / 20;
    const mr = r * (1 - t) + l * t, mg = g * (1 - t) + l * t, mb = b * (1 - t) + l * t;
    const kk = cinza / luma(mr, mg, mb);
    if (Math.max(mr * kk, mg * kk, mb * kk) <= 255) {
      return rgbParaHex(mr * kk, mg * kk, mb * kk);
    }
  }
  return rgbParaHex(cinza, cinza, cinza);
}

export function validarFoto(f: FotoPB): void {
  if (!f.titulo?.trim()) throw new Error("foto sem título");
  if (!EPOCAS.includes(f.epoca)) {
    throw new Error(`época desconhecida: ${f.epoca} (use ${EPOCAS.join(", ")})`);
  }
  if (!Array.isArray(f.regioes) || f.regioes.length === 0) {
    throw new Error("foto sem regiões para colorizar");
  }
  for (const r of f.regioes) {
    if (!CATEGORIAS.includes(r.categoria)) {
      throw new Error(`região "${r.nome}": categoria desconhecida "${r.categoria}" (use ${CATEGORIAS.join(", ")})`);
    }
    if (r.cinza < 0 || r.cinza > 255) throw new Error(`região "${r.nome}": cinza ${r.cinza} fora de 0..255`);
    if (r.areaPct < 0 || r.areaPct > 100) throw new Error(`região "${r.nome}": área ${r.areaPct}% fora de 0..100`);
  }
}

export function fotoDeJson(dados: unknown): FotoPB {
  const o = dados as Partial<FotoPB>;
  const foto: FotoPB = {
    titulo: String(o.titulo ?? ""),
    ano: Number(o.ano ?? 0),
    epoca: String(o.epoca ?? "1940"),
    regioes: (o.regioes ?? []).map((r) => ({
      nome: String(r.nome ?? "região"),
      cinza: Number(r.cinza),
      categoria: r.categoria as Categoria,
      areaPct: Number(r.areaPct ?? r.area_pct ?? 0),
    })),
  };
  validarFoto(foto);
  return foto;
}

export function colorizar(foto: FotoPB): Resultado {
  validarFoto(foto);
  const paleta = PALETAS[foto.epoca];
  const regioes: RegiaoColorida[] = foto.regioes.map((r) => {
    const base = paleta[r.categoria];
    const cor = ajustarLuma(base.cor, r.cinza);
    const [cr, cg, cb] = hexParaRgb(cor);
    // cinza extremo (quase preto/branco) esconde o matiz: menos confiança
    const extremo = Math.min(r.cinza, 255 - r.cinza) / 255;
    const confianca = Math.round(CONFIANCA_BASE[r.categoria] * (0.55 + 0.45 * Math.min(1, extremo * 3)));
    return {
      ...r,
      cor,
      justificativa: base.nota,
      confianca,
      deltaLuma: Math.round(Math.abs(luma(cr, cg, cb) - r.cinza) * 10) / 10,
    };
  });
  const areaTotal = regioes.reduce((s, r) => s + r.areaPct, 0) || 1;
  const confiancaMedia =
    Math.round((regioes.reduce((s, r) => s + r.confianca * r.areaPct, 0) / areaTotal) * 10) / 10;
  const deltaMedio = regioes.reduce((s, r) => s + r.deltaLuma * r.areaPct, 0) / areaTotal;
  const fidelidadeLuma = Math.round(Math.max(0, 100 - deltaMedio * 2) * 10) / 10;
  const avisos = [
    "Colorização é interpretação histórica, não recuperação: o P&B não guardou as cores originais.",
  ];
  const roupas = regioes.filter((r) => r.categoria === "roupa");
  if (roupas.length > 0) {
    avisos.push(`Roupa é o palpite mais fraco (${roupas.map((r) => r.nome).join(", ")}): tingimento e moda variam; trate como sugestão.`);
  }
  if (foto.ano > 0 && Math.abs(foto.ano - Number(foto.epoca)) > 15) {
    avisos.push(`Foto de ${foto.ano} com paleta de ${foto.epoca}: confira se a época é a pretendida.`);
  }
  return {
    foto, regioes, confiancaMedia, fidelidadeLuma, avisos,
    antesDepoisSvg: antesDepoisSvg(foto, regioes),
  };
}

// --- cena procedural: formas fixas por categoria, cor da região ---

function corDa(regioes: RegiaoColorida[], categoria: Categoria, padrao: string, cinza: boolean): string {
  const r = regioes.find((x) => x.categoria === categoria);
  if (!r) return padrao;
  return cinza ? rgbParaHex(r.cinza, r.cinza, r.cinza) : r.cor;
}

function cenaSvg(dx: number, regioes: RegiaoColorida[], cinza: boolean): string {
  const c = (cat: Categoria, padrao: string) => corDa(regioes, cat, padrao, cinza);
  return `<g transform="translate(${dx},0)">
<rect x="0" y="0" width="320" height="240" fill="${c("ceu", "#b8c8d4")}"/>
<circle cx="272" cy="40" r="20" fill="${c("tecido-claro", "#f0e8d4")}"/>
<rect x="30" y="92" width="126" height="88" fill="${c("pedra", "#a39a8c")}"/>
<polygon points="22,94 93,54 164,94" fill="${c("madeira", "#7a5a3e")}"/>
<rect x="80" y="126" width="26" height="54" fill="${c("madeira", "#7a5a3e")}"/>
<rect x="42" y="106" width="20" height="24" fill="${c("metal", "#8a8d90")}"/>
<circle cx="250" cy="102" r="38" fill="${c("vegetacao", "#55803f")}"/>
<rect x="244" y="130" width="12" height="50" fill="${c("madeira", "#7a5a3e")}"/>
<rect x="0" y="180" width="320" height="60" fill="${c("terra", "#97754f")}"/>
<ellipse cx="70" cy="214" rx="52" ry="12" fill="${c("agua", "#4d7d96")}"/>
<circle cx="196" cy="148" r="12" fill="${c("pele", "#d2a07a")}"/>
<rect x="183" y="160" width="26" height="44" rx="7" fill="${c("roupa", "#5a3d5e")}"/>
<circle cx="240" cy="152" r="11" fill="${c("pele", "#d2a07a")}"/>
<rect x="228" y="163" width="24" height="41" rx="7" fill="${c("tecido-claro", "#f0e8d4")}"/>
</g>`;
}

export function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function antesDepoisSvg(foto: FotoPB, regioes: RegiaoColorida[]): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="656" height="268" viewBox="0 0 656 268">
<title>antes e depois — ${escapar(foto.titulo)}</title>
<rect width="656" height="268" fill="#2e2418"/>
${cenaSvg(0, regioes, true)}
${cenaSvg(336, regioes, false)}
<text x="160" y="260" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#d8cbb2">antes (P&amp;B original)</text>
<text x="496" y="260" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#ffd27a">depois (paleta de ${escapar(foto.epoca)})</text>
</svg>
`;
}

export function relatorio(res: Resultado): string {
  const { foto } = res;
  const linhas = [
    `ARA 849 · Colorização Histórica — ${foto.titulo}${foto.ano ? ` (${foto.ano})` : ""}`,
    `paleta da época de ${foto.epoca} · ${res.regioes.length} regiões`,
    "",
    " região              cinza  cor       conf.  justificativa",
  ];
  for (const r of res.regioes) {
    linhas.push(
      ` ${r.nome.padEnd(19)} ${String(r.cinza).padStart(4)}  ${r.cor}  ${String(r.confianca).padStart(3)}%  ${r.justificativa}`,
    );
  }
  linhas.push(
    "",
    `confiança média ${res.confiancaMedia}% · fidelidade de luminância ${res.fidelidadeLuma}/100`,
    "",
    "avisos:",
    ...res.avisos.map((a) => ` - ${a}`),
  );
  return linhas.join("\n") + "\n";
}

export const FOTO_DEMO: FotoPB = {
  titulo: "Retrato de família na varanda",
  ano: 1942,
  epoca: "1940",
  regioes: [
    { nome: "céu da tarde", cinza: 196, categoria: "ceu", areaPct: 26 },
    { nome: "parede da casa", cinza: 168, categoria: "pedra", areaPct: 18 },
    { nome: "telhado e porta", cinza: 96, categoria: "madeira", areaPct: 12 },
    { nome: "árvore do quintal", cinza: 88, categoria: "vegetacao", areaPct: 14 },
    { nome: "chão de terra", cinza: 128, categoria: "terra", areaPct: 12 },
    { nome: "rosto da mãe", cinza: 158, categoria: "pele", areaPct: 3 },
    { nome: "vestido da mãe", cinza: 74, categoria: "roupa", areaPct: 5 },
    { nome: "camisa do pai", cinza: 214, categoria: "tecido-claro", areaPct: 4 },
    { nome: "tanque d'água", cinza: 110, categoria: "agua", areaPct: 4 },
    { nome: "bicicleta", cinza: 66, categoria: "metal", areaPct: 2 },
  ],
};
