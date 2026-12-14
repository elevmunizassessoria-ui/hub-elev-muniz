import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The five tones of a status, by meaning (the Conecta's catalogue,
 * StatusVariantes): done, in progress, waiting, bad, neutral.
 */
export type StatusTone = "concluido" | "andamento" | "aguardando" | "negativo" | "neutro" | "marca";

const TONE: Record<StatusTone, string> = {
  concluido: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/[0.14] dark:text-emerald-300",
  // No amarelo da logo (pedido do dono, 09/12/2026: nada de azul no sistema).
  andamento: "bg-primary/[0.14] text-primary-ink",
  marca: "bg-primary/[0.14] text-primary-ink",
  aguardando: "bg-amber-500/[0.14] text-amber-700 dark:text-amber-300",
  negativo: "bg-destructive/[0.12] text-destructive",
  neutro: "bg-muted text-muted-foreground",
};

/** The dot: below 1024 px the Conecta's red-500 and neutral-400. */
const DOT: Record<StatusTone, string> = {
  concluido: "bg-emerald-500",
  andamento: "bg-primary",
  marca: "bg-primary",
  aguardando: "bg-amber-500",
  negativo: "bg-destructive max-lg:bg-red-500",
  neutro: "bg-muted-foreground/60 max-lg:bg-neutral-400 dark:max-lg:bg-neutral-500",
};

/**
 * A record's status on the phone's cards (the Conecta's `StatusPill`): a soft
 * fill, a dot of the tone, 12 px text, 22 px tall, `rounded-md` (removable
 * filter chips are round, a status is not). The map from each record's state
 * to a tone is in the spec (5.5): an entry "A receber" is aguardando, a task
 * "Atrasada" negativo, a debt "em dia" andamento…
 *
 *   <StatusPill tone="aguardando">A receber</StatusPill>
 */
export function StatusPill({ tone, children, icon, className, caixa = false }: { tone: StatusTone; children: ReactNode; icon?: ReactNode; className?: string; caixa?: boolean }) {
  return (
    <span
      data-status-ponto={caixa ? undefined : ""}
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
        TONE[tone],
        // No PC, como no Conecta: só a bolinha e o nome, sem o fundo (caixa: mantém o selo).
        caixa ? "lg:rounded-[6px]" : "lg:h-auto lg:rounded-none lg:!bg-transparent lg:px-0 lg:text-[13px] lg:font-normal lg:!text-foreground",
        className,
      )}
    >
      {icon ?? <span className={cn("size-1.5 shrink-0 rounded-full", !caixa && "lg:size-2", DOT[tone])} aria-hidden />}
      {children}
    </span>
  );
}
