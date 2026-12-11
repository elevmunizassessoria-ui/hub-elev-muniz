import { useId } from "react";

import { usePreferencias, type Tema } from "@/app/preferencias";
import { cn } from "@/lib/utils";

/**
 * Aparência com quadrinhos (dono, 11/12/2026: "uns quadradinhos mostrando como seria, igual ao Conecta"):
 * a janela desenhada clara, escura ou metade de cada (Sistema), com o nome embaixo.
 * A mesma do Conecta (src/components/common/EscolhaAparencia.jsx), com o amarelo da marca no contorno.
 */
const OPCOES: { valor: Tema; nome: string }[] = [
  { valor: "system", nome: "Sistema" },
  { valor: "light", nome: "Claro" },
  { valor: "dark", nome: "Escuro" },
];

export function EscolhaAparencia({ largura = 76, className }: { largura?: number; className?: string }) {
  const tema = usePreferencias((s) => s.tema);
  const setTema = usePreferencias((s) => s.setTema);
  return (
    // Os três sempre numa linha: em tela estreita eles encolhem juntos, até a largura pedida.
    <div role="radiogroup" aria-label="Aparência" className={cn("grid gap-3", className)} style={{ gridTemplateColumns: `repeat(3, minmax(0, ${largura}px))` }}>
      {OPCOES.map((o) => {
        const ativa = tema === o.valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={ativa}
            onClick={() => setTema(o.valor)}
            className="group flex min-w-0 flex-col items-center gap-1.5 rounded-lg outline-none"
          >
            <span
              className={cn(
                "block w-full overflow-hidden rounded-[7px] transition-shadow",
                ativa
                  ? "shadow-[0_0_0_2px_var(--popover),0_0_0_4.5px_var(--primary)]"
                  : "shadow-[0_0_0_0.5px_rgb(0_0_0/0.16)] group-hover:shadow-[0_0_0_0.5px_rgb(0_0_0/0.16),0_0_0_3px_rgb(0_0_0/0.06)] dark:shadow-[0_0_0_0.5px_rgb(255_255_255/0.18)]",
                "group-focus-visible:shadow-pz-foco",
              )}
            >
              <ImagemAparencia tipo={o.valor} />
            </span>
            <span className={cn("text-xs leading-[14px]", ativa ? "font-semibold text-foreground" : "text-muted-foreground")}>{o.nome}</span>
          </button>
        );
      })}
    </div>
  );
}

// As cores de cada janelinha: fundo da mesa, janela, lateral, linhas do conteúdo e o destaque (o amarelo da marca).
const CORES = {
  claro: { mesa: ["#E4E4E8", "#D6D6DB"], janela: "#FFFFFF", lateral: "#ECECEF", linha: "#D9D9DE", destaque: "#F0B411" },
  escuro: { mesa: ["#3A3A3E", "#2A2A2D"], janela: "#1E1E20", lateral: "#262628", linha: "#45454A", destaque: "#F0B411" },
};
type Cores = (typeof CORES)["claro"];

/** Uma janela na mesa, desenhada em 76 × 50. */
function Janela({ c, mesa }: { c: Cores; mesa: string }) {
  return (
    <>
      <rect width="76" height="50" fill={`url(#${mesa})`} />
      <rect x="11" y="9" width="54" height="34" rx="4" fill={c.janela} />
      <rect x="11" y="9" width="17" height="34" rx="4" fill={c.lateral} />
      <rect x="24" y="9" width="4" height="34" fill={c.lateral} />
      <circle cx="14.5" cy="12.6" r="1.25" fill="#FF5F57" />
      <circle cx="18.3" cy="12.6" r="1.25" fill="#FEBC2E" />
      <circle cx="22.1" cy="12.6" r="1.25" fill="#28C840" />
      <rect x="13.5" y="18" width="11" height="2" rx="1" fill={c.destaque} />
      <rect x="13.5" y="22.5" width="9" height="2" rx="1" fill={c.linha} />
      <rect x="13.5" y="27" width="10" height="2" rx="1" fill={c.linha} />
      <rect x="32" y="14" width="22" height="3" rx="1.5" fill={c.linha} />
      <rect x="32" y="21" width="29" height="2" rx="1" fill={c.linha} />
      <rect x="32" y="25.5" width="26" height="2" rx="1" fill={c.linha} />
      <rect x="32" y="30" width="28" height="2" rx="1" fill={c.linha} />
      <rect x="32" y="34.5" width="18" height="2" rx="1" fill={c.linha} />
    </>
  );
}

function ImagemAparencia({ tipo }: { tipo: Tema }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 76 50" aria-hidden className="block h-auto w-full">
      <defs>
        <linearGradient id={`mesa-c-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CORES.claro.mesa[0]} />
          <stop offset="1" stopColor={CORES.claro.mesa[1]} />
        </linearGradient>
        <linearGradient id={`mesa-e-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CORES.escuro.mesa[0]} />
          <stop offset="1" stopColor={CORES.escuro.mesa[1]} />
        </linearGradient>
        <clipPath id={`metade-${id}`}>
          <path d="M38 0H76V50H38z" />
        </clipPath>
      </defs>
      {tipo === "dark" ? <Janela c={CORES.escuro} mesa={`mesa-e-${id}`} /> : <Janela c={CORES.claro} mesa={`mesa-c-${id}`} />}
      {/* Sistema: a metade direita escura, segue o computador. */}
      {tipo === "system" && (
        <g clipPath={`url(#metade-${id})`}>
          <Janela c={CORES.escuro} mesa={`mesa-e-${id}`} />
        </g>
      )}
    </svg>
  );
}
