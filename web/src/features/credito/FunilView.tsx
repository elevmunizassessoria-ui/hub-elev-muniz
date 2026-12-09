import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClockIcon, UserRoundIcon } from "lucide-react";

import { StatsLine } from "@/components/StatsLine";
import { StatusPill } from "@/components/StatusPill";
import { Skeleton } from "@/components/ui/skeleton";
import { useMigalhas } from "@/app/migalhas";
import { navegar } from "@/app/rotas";
import { usePode } from "@/app/sessao";
import { api } from "@/lib/api";
import { dinheiro, plural } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { NOME_SITUACAO, useFunil, type CartaoFunil } from "./dados";
import { TOM } from "./telas";

const SEM_ETAPA = "Sem etapa";

/**
 * O funil: as operações ativas na etapa em que estão (as etapas das Predefinições de cada operação), com o valor
 * da proposta da vez. Arrastar um cartão para outra coluna muda a etapa da operação.
 */
export function FunilView() {
  useMigalhas([{ label: "Operações", caminho: "/operacoes" }, { label: "Funil de crédito" }]);
  const { data: cartoes = [], isLoading } = useFunil();
  const podeOperacoes = usePode("operacoes", "editar");
  const podeClientes = usePode("clientes", "editar");
  const podeMover = podeOperacoes || podeClientes;
  const qc = useQueryClient();
  const [arrastando, setArrastando] = useState<CartaoFunil | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);

  const mover = useMutation({
    mutationFn: ({ c, etapaId }: { c: CartaoFunil; etapaId: number }) => api(`/operacoes/${c.operacao_id}/etapa`, { corpo: { etapa_id: etapaId } }),
    onSuccess: async () => {
      toast.success("Etapa da operação mudada.");
      await qc.invalidateQueries({ queryKey: ["credito"] });
      await qc.invalidateQueries({ queryKey: ["operacoes"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  // As colunas: os nomes de etapa na ordem em que aparecem nas operações.
  const ordem = new Map<string, number>();
  for (const c of cartoes) for (const e of c.etapas) ordem.set(e.nome, Math.min(ordem.get(e.nome) ?? Infinity, e.ordem));
  const colunas = [...ordem.entries()].sort((a, b) => a[1] - b[1]).map(([nome]) => nome);
  const etapaDo = (c: CartaoFunil) => c.etapa_nome || SEM_ETAPA;
  if (cartoes.some((c) => !c.etapa_nome)) colunas.unshift(SEM_ETAPA);
  const valor = (c: CartaoFunil) => c.proposta?.valor_centavos ?? 0;
  const soma = (l: CartaoFunil[]) => l.reduce((t, c) => t + valor(c), 0);

  const soltar = (coluna: string) => {
    const c = arrastando;
    setArrastando(null);
    setSobre(null);
    if (!c || etapaDo(c) === coluna) return;
    const etapa = c.etapas.find((e) => e.nome === coluna);
    if (!etapa) return toast.error(`A operação ${c.codigo} não tem a etapa "${coluna}" nas predefinições dela.`);
    mover.mutate({ c, etapaId: etapa.id });
  };

  if (isLoading) return <Skeleton className="m-4 h-60" />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {colunas.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">Nenhuma operação ativa. As colunas do funil são as etapas das operações (Modelos › Predefinições).</p>
      ) : (
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4">
          {colunas.map((nome) => {
            const lista = cartoes.filter((c) => etapaDo(c) === nome);
            return (
              <section
                key={nome}
                aria-label={nome}
                onDragOver={(ev) => {
                  if (!podeMover) return;
                  ev.preventDefault();
                  setSobre(nome);
                }}
                onDragLeave={() => setSobre(null)}
                onDrop={() => soltar(nome)}
                className={cn("flex w-64 shrink-0 flex-col rounded-[14px] bg-foreground/[0.04] transition-colors", sobre === nome && "bg-primary/[0.12]")}
              >
                <header className="shrink-0 px-3 pt-3 pb-2">
                  <p className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                    <span className="truncate">{nome}</span>
                    <span className="text-xs font-normal text-muted-foreground tabular-nums">{lista.length}</span>
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">{dinheiro(soma(lista))}</p>
                </header>
                <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {lista.map((c) => (
                    <li key={c.operacao_id}>
                      <button
                        type="button"
                        draggable={podeMover}
                        onDragStart={() => setArrastando(c)}
                        onClick={() => navegar(`/operacoes/${c.operacao_id}`)}
                        className={cn(
                          "flex w-full flex-col gap-1 rounded-[10px] bg-card p-3 text-left text-sm shadow-[0_1px_2px_rgb(0_0_0/0.12)] outline-none hover:ring-1 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring",
                          podeMover && "cursor-grab",
                          c.sla === "atrasada" && "ring-1 ring-destructive/60",
                        )}
                      >
                        <span className="truncate font-medium">{c.cliente_nome}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {c.codigo} · {c.proposta ? `${c.proposta.produto || "Proposta"} · ${c.proposta.parceiro_nome}` : c.nome}
                        </span>
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-semibold tabular-nums">{c.proposta ? dinheiro(valor(c)) : "Sem proposta"}</span>
                          {c.proposta && <StatusPill tone={TOM[NOME_SITUACAO[c.proposta.situacao]] ?? "neutro"}>{NOME_SITUACAO[c.proposta.situacao]}</StatusPill>}
                        </span>
                        <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="flex min-w-0 items-center gap-1">
                            <UserRoundIcon className="size-3 shrink-0" />
                            <span className="truncate">{c.consultor_nome || "Sem consultor"}</span>
                          </span>
                          <span className={cn("flex shrink-0 items-center gap-1", c.sla === "atrasada" && "text-destructive")}>
                            <CalendarClockIcon className="size-3" />
                            {plural(Math.floor(c.dias_na_etapa), "dia", "dias")}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <StatsLine
        label="Números do funil"
        items={[
          { id: "op", label: "Operações", value: cartoes.length },
          { id: "sp", label: "Sem proposta", value: cartoes.filter((c) => !c.proposta).length },
          { id: "at", label: "Atrasadas", value: cartoes.filter((c) => c.sla === "atrasada").length },
        ]}
        summary={[
          { id: "pi", label: "No funil", value: dinheiro(soma(cartoes.filter((c) => c.proposta?.situacao !== "liberada"))) },
          { id: "lb", label: "Liberado", value: dinheiro(soma(cartoes.filter((c) => c.proposta?.situacao === "liberada"))) },
        ]}
      />
    </div>
  );
}
