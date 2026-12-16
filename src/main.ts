// main.ts — CLI do ARA 849 Colorização Histórica.
import { readFileSync, writeFileSync } from "node:fs";
import { demoTexto } from "./demo.ts";
import { graficoSvg } from "./grafico.ts";
import { colorizar, fotoDeJson, relatorio } from "./nucleo.ts";
import { PORTA_PADRAO, servir } from "./servidor.ts";

function uso(): void {
  console.error(`ARA 849 · Colorização Histórica — P&B ganhando cor fiel, local e privado

uso:
  ara849 demo
  ara849 colorizar <foto.json> [--svg saida.svg]
  ara849 grafico [saida.svg]
  ara849 serve [--porta N]
  ara849 --version`);
}

const args = process.argv.slice(2);
const cmd = args[0] ?? "";

try {
  switch (cmd) {
    case "--version":
    case "-V":
      console.log("ara849 1.0.0");
      break;
    case "demo":
      process.stdout.write(demoTexto());
      break;
    case "colorizar": {
      if (!args[1]) {
        uso();
        process.exit(1);
      }
      const foto = fotoDeJson(JSON.parse(readFileSync(args[1], "utf-8")));
      const res = colorizar(foto);
      process.stdout.write(relatorio(res));
      const i = args.indexOf("--svg");
      if (i >= 0 && args[i + 1]) {
        writeFileSync(args[i + 1], res.antesDepoisSvg);
        console.log(`\nantes/depois gravado em ${args[i + 1]}`);
      }
      break;
    }
    case "grafico": {
      const svg = graficoSvg();
      if (args[1]) writeFileSync(args[1], svg);
      else process.stdout.write(svg);
      break;
    }
    case "serve": {
      const i = args.indexOf("--porta");
      const porta = i >= 0 && args[i + 1] ? Number(args[i + 1]) : PORTA_PADRAO;
      servir(porta);
      break;
    }
    default:
      uso();
      process.exit(1);
  }
} catch (erro) {
  console.error((erro as Error).message);
  process.exit(1);
}
