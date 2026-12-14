import { useState } from "react";
import { FileSignatureIcon, PlusIcon } from "lucide-react";

import { navegar } from "@/app/rotas";
import { usePode } from "@/app/sessao";
import { dataBR, dinheiro } from "@/lib/formato";
import { NOME_SITUACAO, pct, propostaPrincipal, useComissoes, useGarantias, usePropostas } from "./dados";
import { Pill, PropostaForm } from "./telas";

/**
 * Tudo do crédito de uma operação, na tela dela (pedido do dono, 16/11/2026: "tudo deve ficar nessa parte"):
 * a proposta da vez e as outras, a garantia e a comissão. Dados do banco (09/12/2026).
 */
export function CreditoDaOperacao({ operacaoId }: { operacaoId: number }) {
  const { data: propostas = [], isLoading } = usePropostas();
  const { data: g } = useGarantias();
  const { data: comissoes = [] } = useComissoes();
  const editar = usePode("credito", "editar");
  const [nova, setNova] = useState(false);
  if (isLoading) return null;

  const daOperacao = propostas.filter((p) => p.operacao_id === operacaoId);
  const proposta = propostaPrincipal(daOperacao);
  const outras = daOperacao.filter((p) => p !== proposta);
  const garantia = g?.garantias.find((x) => x.operacao_id === operacaoId);
  const comissao = proposta ? comissoes.find((c) => c.proposta_id === proposta.id) : undefined;
  if (!proposta && !editar) return null;

  return (
    <section aria-label="Crédito da operação" className="overflow-hidden rounded-xl bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <FileSignatureIcon className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Crédito da operação</h2>
        {proposta && (
          <span className="text-sm text-muted-foreground">
            {proposta.codigo}
            {proposta.produto && ` · ${proposta.produto}`}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          {editar && (
            <button type="button" data-toque onClick={() => setNova(true)} className="flex items-center gap-1 text-sm text-primary-text outline-none hover:underline focus-visible:underline">
              <PlusIcon className="size-3.5" /> Nova proposta
            </button>
          )}
          {proposta && (
            <button type="button" onClick={() => navegar("/operacoes/propostas")} className="text-sm text-primary-text outline-none hover:underline focus-visible:underline">
              Ver todas as propostas
            </button>
          )}
        </span>
      </header>
      {proposta ? (
        <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-3">
          <Parte titulo="Proposta" situacao={NOME_SITUACAO[proposta.situacao]}>
            <Dado rotulo="Parceiro" valor={proposta.parceiro_nome} />
            <Dado rotulo={proposta.situacao === "liberada" ? "Liberado" : "Valor"} valor={dinheiro(proposta.valor_liberado_centavos ?? proposta.valor_centavos)} forte />
            <Dado rotulo="Taxa e prazo" valor={`${pct(proposta.taxa_mensal)} a.m. · ${proposta.prazo_meses ? `${proposta.prazo_meses}x` : "—"}`} />
            <Dado rotulo={proposta.liberada_em ? "Liberada em" : "Enviada em"} valor={dataBR(proposta.liberada_em ?? proposta.enviada_em)} />
          </Parte>
          <Parte titulo="Garantia" situacao={garantia?.situacao_exibida} vazio="Sem garantia registrada">
            {garantia && (
              <>
                <Dado rotulo="Tipo" valor={garantia.tipo} />
                <Dado rotulo="Descrição" valor={garantia.descricao} />
                <Dado rotulo="Valor avaliado" valor={dinheiro(garantia.valor_centavos)} forte />
                <Dado rotulo="Laudo vence" valor={dataBR(garantia.laudo_vence)} />
              </>
            )}
          </Parte>
          <Parte titulo="Comissão" situacao={comissao?.situacao} vazio="Sai quando o crédito é liberado">
            {comissao && (
              <>
                <Dado rotulo="Comissão" valor={`${dinheiro(comissao.valor_centavos)} (${pct(comissao.percentual)})`} forte />
                <Dado rotulo="Repasse ao consultor" valor={`${dinheiro(comissao.repasse_centavos)} (${pct(comissao.repasse_pct)})`} />
                <Dado rotulo="Previsão" valor={dataBR(comissao.previsao)} />
              </>
            )}
          </Parte>
        </div>
      ) : (
        <p className="px-4 py-3 text-sm text-muted-foreground">Nenhuma proposta para esta operação ainda.</p>
      )}
      {outras.length > 0 && (
        <ul className="border-t px-4 py-2 text-sm">
          {outras.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-1">
              <span className="text-muted-foreground">{p.codigo}</span>
              <span className="truncate">{p.parceiro_nome}</span>
              <span className="tabular-nums">{dinheiro(p.valor_centavos)}</span>
              <span className="ml-auto"><Pill t={NOME_SITUACAO[p.situacao]} /></span>
            </li>
          ))}
        </ul>
      )}
      {nova && <PropostaForm proposta={null} operacaoId={operacaoId} onClose={() => setNova(false)} />}
    </section>
  );
}

function Parte({ titulo, situacao, vazio, children }: { titulo: string; situacao?: string; vazio?: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 bg-card p-4">
      <p className="flex items-center justify-between gap-2 text-[13px] font-semibold">
        {titulo}
        {situacao && <Pill t={situacao} />}
      </p>
      {children ?? <p className="text-sm text-muted-foreground">{vazio}</p>}
    </div>
  );
}

function Dado({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className={forte ? "truncate text-sm font-semibold tabular-nums" : "truncate text-sm tabular-nums"}>{valor}</p>
    </div>
  );
}
