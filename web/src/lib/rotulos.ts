import { useLayoutEffect } from "react";

/**
 * Nome dos campos numa linha só (o useRotulosSemQuebra do Conecta): no computador a coluna dos nomes tem 116 px
 * (--pz-rotulo); quando um nome não cabe, os campos daquela coluna da janela ganham a largura do mais comprido.
 * Com um teto: o campo mais estreito da janela fica com pelo menos CAMPO_MINIMO px para o valor, e o nome que
 * passar disso quebra em duas linhas (dono, 13/12/2026: um nome comprido espremia datas e valores, que cortavam).
 */
const CAMPO_MINIMO = 170;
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
      const rotuloDe = (campo: HTMLElement) => campo.querySelector<HTMLElement>(":scope > [data-rotulo]");
      const comNome = campos.filter((campo) => rotuloDe(campo) && getComputedStyle(campo).display === "grid");
      // Cada coluna da janela tem a sua largura: os campos da esquerda (e os de linha inteira, que começam no mesmo
      // lugar) se alinham entre si, e os da direita entre si. Assim um nome comprido à direita não espreme os da esquerda.
      const grupos = new Map<number, HTMLElement[]>();
      comNome.forEach((campo) => {
        const x = Math.round(campo.getBoundingClientRect().left);
        const chave = [...grupos.keys()].find((k) => Math.abs(k - x) <= 2) ?? x;
        grupos.set(chave, [...(grupos.get(chave) ?? []), campo]);
      });
      // A coluna vai direto no campo: o Chrome nem sempre refaz a grade quando só a variável (--pz-rotulo) muda.
      const padrao = parseFloat(getComputedStyle(corpo).getPropertyValue("--pz-rotulo")) || 116;
      grupos.forEach((doGrupo) => {
        let maior = 0;
        let estreito = Infinity;
        doGrupo.forEach((campo) => {
          estreito = Math.min(estreito, campo.getBoundingClientRect().width);
          const rotulo = rotuloDe(campo)!;
          // O atalho "font" vem vazio quando a fonte tem partes que ele não descreve: monta pelas partes.
          const estilo = getComputedStyle(rotulo);
          regua.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
          // +8: os dois-pontos, o * e uma folga para o arredondamento da fonte.
          maior = Math.max(maior, Math.ceil(regua.measureText(rotulo.textContent?.trim() ?? "").width) + 8);
        });
        // 10 px: o espaço entre o nome e o campo (gap-x-2.5).
        const coluna = Math.min(maior, Math.max(padrao, Math.floor(estreito - 10 - CAMPO_MINIMO)));
        if (coluna > padrao) doGrupo.forEach((campo) => campo.style.setProperty("grid-template-columns", `${coluna}px minmax(0, 1fr)`));
      });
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
