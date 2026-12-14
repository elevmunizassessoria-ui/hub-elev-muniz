import { useEffect, useSyncExternalStore } from "react";

import { usePreferencias } from "./preferencias";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribeSystem(callback: () => void) {
  const m = media();
  m.addEventListener("change", callback);
  return () => m.removeEventListener("change", callback);
}

function useSystemDark() {
  return useSyncExternalStore(subscribeSystem, () => media().matches);
}

/** Resolved theme ("system" → OS preference). */
export function useIsDark(): boolean {
  const theme = usePreferencias((s) => s.tema);
  const systemDark = useSystemDark();
  return theme === "dark" || (theme === "system" && systemDark);
}

/*
 * A tela de login é sempre clara (dono, 14/12/2026), qualquer que seja a aparência escolhida.
 * Quem precisa disso chama useForcarClaro(); enquanto estiver na tela, o tema escuro fica desligado.
 */
let claroForcado = 0;
const avisosClaro = new Set<() => void>();
const avisarClaro = () => avisosClaro.forEach((f) => f());
function assinarClaro(f: () => void) {
  avisosClaro.add(f);
  return () => avisosClaro.delete(f);
}

export function useForcarClaro() {
  useEffect(() => {
    claroForcado++;
    avisarClaro();
    return () => {
      claroForcado--;
      avisarClaro();
    };
  }, []);
}

/** Keeps the `dark` class on <html> in sync with the preference. */
export function useApplyTheme() {
  const forcado = useSyncExternalStore(assinarClaro, () => claroForcado > 0);
  const isDark = useIsDark() && !forcado;
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
  }, [isDark]);
}
