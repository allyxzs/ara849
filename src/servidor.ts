// servidor.ts — HTTP local do ARA 849, só em 127.0.0.1:8490.
// Sem log de acesso, Cache-Control: no-store, sem rede externa.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { FOTO_DEMO } from "./demo.ts";
import { colorizar, fotoDeJson } from "./nucleo.ts";
import { PAGINA_HTML } from "./pagina.ts";

export const PORTA_PADRAO = 8490;
const LIMITE_CORPO = 512 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new Error("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  return JSON.parse(Buffer.concat(pedacos).toString("utf-8"));
}

function resultadoJson(foto: Parameters<typeof colorizar>[0]): unknown {
  const res = colorizar(foto);
  return {
    foto: res.foto,
    regioes: res.regioes,
    confianca_media: res.confiancaMedia,
    fidelidade_luma: res.fidelidadeLuma,
    avisos: res.avisos,
    antes_depois_svg: res.antesDepoisSvg,
  };
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    void tratar(req, res).catch((erro: Error) => {
      responderJson(res, 400, { ok: false, erro: erro.message });
    });
  });
}

async function tratar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;

  if (caminho === "/" && req.method === "GET") {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'",
    });
    res.end(PAGINA_HTML);
    return;
  }
  if (caminho === "/api/health" && req.method === "GET") {
    responderJson(res, 200, {
      ok: true, agente: "ara849", nome: "Colorização Histórica",
      porta: PORTA_PADRAO, versao: "1.0.0",
    });
    return;
  }
  if (caminho === "/api/demo" && req.method === "GET") {
    responderJson(res, 200, resultadoJson(FOTO_DEMO));
    return;
  }
  if (caminho === "/api/colorizar" && req.method === "POST") {
    const foto = fotoDeJson(await lerJson(req));
    responderJson(res, 200, resultadoJson(foto));
    return;
  }
  responderJson(res, 404, { ok: false, erro: "página não encontrada neste álbum" });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(
      `ARA 849 — álbum de família aberto em http://127.0.0.1:${porta} (só nesta máquina; Ctrl+C fecha o álbum)`,
    );
  });
  return servidor;
}
