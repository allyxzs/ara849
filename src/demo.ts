// demo.ts — demo determinística offline: retrato fictício de 1942.
import { colorizar, FOTO_DEMO, relatorio } from "./nucleo.ts";

export { FOTO_DEMO };

export function demoTexto(): string {
  return relatorio(colorizar(FOTO_DEMO));
}
