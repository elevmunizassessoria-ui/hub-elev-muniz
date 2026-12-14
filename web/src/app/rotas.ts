import { useSyncExternalStore } from "react";

/**
 * Navegação pelo endereço depois do "#": #/clientes/3/operacoes/7.
 * Assim o F5 e o Voltar do navegador funcionam sem servidor de rotas.
 */

function ler(): string {
  const h = window.location.hash.replace(/^#/, "");
  return h.startsWith("/") ? h : "/";
}

function assinar(aviso: () => void) {
  window.addEventListener("hashchange", aviso);
  return () => window.removeEventListener("hashchange", aviso);
}

export function useRota(): { caminho: string; partes: string[] } {
  const caminho = useSyncExternalStore(assinar, ler);
  return { caminho, partes: caminho.split("/").filter(Boolean) };
}

export function navegar(caminho: string) {
  if (ler() !== caminho) window.location.hash = caminho;
}

export const linkPara = (caminho: string) => `#${caminho}`;

/*
 * O "Voltar" do celular: cada tela aberta dentro do sistema ganha um número no histórico do navegador (hubIdx). Com
 * número acima de zero há uma tela do sistema antes desta, e o Voltar volta para ela; sem, vai para a tela de cima.
 */
let posicao = 0;
if (typeof window !== "undefined") {
  const estado = window.history.state as { hubIdx?: number } | null;
  if (estado?.hubIdx === undefined) window.history.replaceState({ ...(estado ?? {}), hubIdx: 0 }, "");
  else posicao = estado.hubIdx;
  window.addEventListener("hashchange", () => {
    const s = window.history.state as { hubIdx?: number } | null;
    if (s?.hubIdx === undefined) {
      posicao += 1;
      window.history.replaceState({ ...(s ?? {}), hubIdx: posicao }, "");
    } else posicao = s.hubIdx;
  });
}

export function voltar(telaDeCima: string) {
  const s = window.history.state as { hubIdx?: number } | null;
  if ((s?.hubIdx ?? 0) > 0) window.history.back();
  else navegar(telaDeCima);
}
