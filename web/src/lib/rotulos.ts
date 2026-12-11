import { useLayoutEffect } from "react";

/**
 * Nome dos campos numa linha só (o useRotulosSemQuebra do Conecta): no computador a coluna dos nomes tem 116 px
 * (--pz-rotulo); quando um nome da janela não cabe, todos os campos dela ganham a largura do mais comprido.
 */
export function useRotulosSemQuebra(corpo: HTMLElement | null) {
  useLayoutEffect(() => {
    if (!corpo) return;
    const regua = document.createElement("canvas").getContext("2d");
    const computador = window.matchMedia("(min-width: 1024px)");
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const campos = [...corpo.querySelectorAll<HTMLElement>("[data-campo-form]")];
      campos.forEach((campo) => campo.style.removeProperty("grid-template-columns"));
      if (!computador.matches || !regua) return;
      // O nome fica numa caixa com o texto de ajuda embaixo (FormField).
      const rotuloDe = (campo: HTMLElement) => campo.querySelector<HTMLElement>(":scope > [data-rotulo], :scope > div > [data-rotulo]");
      const comNome = campos.filter((campo) => rotuloDe(campo) && getComputedStyle(campo).display === "grid");
      let maior = 0;
      comNome.forEach((campo) => {
        const rotulo = rotuloDe(campo)!;
        // O atalho "font" vem vazio quando a fonte tem partes que ele não descreve: monta pelas partes.
        const estilo = getComputedStyle(rotulo);
        regua.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
        // +8: os dois-pontos, o * e uma folga para o arredondamento da fonte.
        maior = Math.max(maior, Math.ceil(regua.measureText(rotulo.textContent?.trim() ?? "").width) + 8);
      });
      // A coluna vai direto no campo: o Chrome nem sempre refaz a grade quando só a variável (--pz-rotulo) muda.
      const padrao = parseFloat(getComputedStyle(corpo).getPropertyValue("--pz-rotulo")) || 116;
      if (maior > padrao) comNome.forEach((campo) => campo.style.setProperty("grid-template-columns", `${maior}px minmax(0, 1fr)`));
    };
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    medir();
    document.fonts?.ready?.then(agendar);
    const observador = new MutationObserver(agendar);
    observador.observe(corpo, { childList: true, subtree: true, characterData: true });
    computador.addEventListener("change", agendar);
    return () => {
      observador.disconnect();
      computador.removeEventListener("change", agendar);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, [corpo]);
}
