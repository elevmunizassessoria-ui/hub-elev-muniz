import { useMemo, useState, type ReactNode } from "react";
import { PlusIcon, SearchXIcon, type LucideIcon } from "lucide-react";

import { Escolha } from "@/components/Escolha";
import { EstadoVazio } from "@/components/EstadoVazio";
import { FormField } from "@/components/FormPage";
import { PainelFiltro, ferramentaFiltro } from "@/components/PainelFiltro";
import { Pagination, usePagination } from "@/components/Pagination";
import { ReportTable, type ReportColumn } from "@/components/ReportTable";
import { StatsLine } from "@/components/StatsLine";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useFerramentas } from "@/app/faixa";
import { useMigalhas, type Migalha } from "@/app/migalhas";
import { navegar } from "@/app/rotas";
import { normalizar } from "@/lib/formato";

export interface AcaoLista<T> {
  id: string;
  label: string;
  icon: LucideIcon;
  main?: boolean;
  destructive?: boolean;
  /** Vale para várias linhas de uma vez (senão, só com uma marcada). */
  varias?: boolean;
  /** Só aparece quando vale para a linha. */
  vale?: (l: T) => boolean;
  run: (linhas: T[]) => void;
}

/**
 * Uma lista de crédito (propostas, análises, garantias...): busca, filtro pela situação, contagens na barra de
 * baixo, ações na faixa para as linhas marcadas e o botão de adicionar. Os formulários vêm de quem usa (children).
 */
export function TelaLista<T>({
  migalhas,
  rotulo,
  colunas,
  linhas,
  carregando,
  chave,
  situacao,
  textoBusca,
  adicionar,
  acoes = [],
  vazio,
  abrir,
  ferramentasExtras = [],
  barra,
  children,
}: {
  migalhas: Migalha[];
  rotulo: string;
  colunas: ReportColumn<T>[];
  linhas: T[];
  carregando?: boolean;
  chave: (l: T) => string | number;
  /** A situação da linha: vira as contagens da barra de baixo e o filtro. */
  situacao?: (l: T) => string;
  textoBusca: (l: T) => string;
  /** "Adicionar proposta" na faixa. */
  adicionar?: { label: string; run: () => void };
  acoes?: (AcaoLista<T> | false | null | undefined)[];
  vazio?: ReactNode;
  /** Para onde a linha leva ao abrir (a operação ou o cliente dela). */
  abrir?: (l: T) => string | null;
  ferramentasExtras?: { titulo: string; ferramentas: { id: string; label: string; icon: LucideIcon; run: () => void }[] }[];
  /** Os totais da barra de baixo (à direita). */
  barra?: { id: string; label: string; value: string }[];
  children?: ReactNode;
}) {
  useMigalhas(migalhas);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const [filtroAberto, setFiltroAberto] = useState(false);
  const filtradas = useMemo(() => {
    const termo = normalizar(busca.trim());
    return linhas.filter((l) => (!filtro || situacao?.(l) === filtro) && (!termo || normalizar(textoBusca(l)).includes(termo)));
  }, [linhas, busca, filtro, situacao, textoBusca]);
  const pager = usePagination(filtradas, `${busca}|${filtro}`, rotulo);
  const situacoes = situacao ? [...new Set(linhas.map(situacao))] : [];

  useFerramentas([
    { titulo: "Filtrar", ferramentas: [ferramentaFiltro(() => setFiltroAberto(true), [busca.trim(), filtro].filter(Boolean).length)] },
    ...(adicionar ? [{ titulo: "Adicionar", ferramentas: [{ id: "add", label: adicionar.label, icon: PlusIcon, tom: "cinza" as const, run: adicionar.run }] }] : []),
    ...ferramentasExtras.map((g) => ({ titulo: g.titulo, ferramentas: g.ferramentas.map((f) => ({ ...f, tom: "cinza" as const })) })),
  ]);

  const validas = acoes.filter(Boolean) as AcaoLista<T>[];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {carregando ? (
        <Skeleton className="m-4 h-40" />
      ) : (
        <ReportTable
          label={rotulo}
          columns={colunas}
          rows={pager.rows}
          rowKey={(l) => String(chave(l))}
          scrollKey={pager.page}
          bulk={validas.map((a) => ({ id: a.id, label: a.label, icon: a.icon, main: a.main, destructive: a.destructive, unico: !a.varias, applies: a.vale, run: a.run }))}
          onOpen={abrir ? (l) => { const destino = abrir(l); if (destino) navegar(destino); } : undefined}
          openLabel={abrir ? () => "Abrir" : undefined}
          empty={
            linhas.length === 0
              ? (vazio ?? <EstadoVazio compact icon={<SearchXIcon />} title="Nada por aqui ainda" description={adicionar ? `Use "${adicionar.label}" na faixa de cima.` : undefined} />)
              : <EstadoVazio compact icon={<SearchXIcon />} title="Nada com esses filtros" />
          }
        />
      )}
      <Pagination pager={pager} total={filtradas.length} />
      {(situacao || barra) && (
        <StatsLine
          label={`Números de ${rotulo}`}
          items={situacoes.map((s) => ({ id: s, label: s, value: linhas.filter((l) => situacao!(l) === s).length, pressed: filtro === s, onClick: () => setFiltro(filtro === s ? "" : s) }))}
          summary={barra}
        />
      )}
      <PainelFiltro aberto={filtroAberto} onClose={() => setFiltroAberto(false)} mostrando={filtradas.length} total={linhas.length} onLimpar={() => { setBusca(""); setFiltro(""); }}>
        <FormField label="Busca" htmlFor="lista-busca">
          <Input id="lista-busca" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite para buscar" />
        </FormField>
        {situacao && (
          <FormField label="Situação">
            <Escolha value={filtro} onChange={setFiltro} vazio="Todas" options={situacoes.map((s) => ({ value: s, label: s }))} />
          </FormField>
        )}
      </PainelFiltro>
      {children}
    </div>
  );
}
