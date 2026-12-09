import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { ChevronUpIcon, PinIcon } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useReportSelection, type SelectionTool } from "@/components/report-selection";
import { IconeApp } from "@/components/IconeApp";
import { cn } from "@/lib/utils";
import { useFaixaStore, type Ferramenta, type GrupoFaixa, type TomFaixa } from "./faixa";
import { ABAS, itemAtual, type NavAba } from "./nav";
import { navegar, useRota } from "./rotas";
import { pode, useSessao } from "./sessao";

/*
 * A linha de abas e a faixa de ferramentas do Conecta+ (pedido do dono, 09/12/2026: "igual do conecta", com abas).
 * Abas: 30 px, só o nome, a aberta em negrito. Faixa: 94 px, os grupos da aba (as telas), depois as ferramentas da
 * tela aberta e as ações das linhas marcadas; recolhe e fixa pelo botão no canto (fica guardado no navegador).
 */

const CHAVE = "hub-faixa-aberta";
function lerFixada() {
  try {
    return localStorage.getItem(CHAVE) !== "0";
  } catch {
    return true;
  }
}

const TOM_SELECAO: Record<SelectionTool["tone"], TomFaixa> = { green: "verde", red: "vermelho", gray: "cinza" };

/** As ações das linhas marcadas: depois das ferramentas da tela, só enquanto há seleção. */
function useGrupoSelecao(): GrupoFaixa[] {
  const count = useReportSelection((s) => s.count);
  const tools = useReportSelection((s) => s.tools);
  if (count === 0) return [];
  return [
    {
      titulo: count === 1 ? "1 selecionado" : `${count} selecionados`,
      ferramentas: tools.map((t) => ({ id: t.id, label: t.label, icon: t.icon, tom: TOM_SELECAO[t.tone], run: t.run })),
    },
  ];
}

/** A aba que o perfil pode abrir (alguma tela dela liberada). */
function abasLiberadas(usuario: Parameters<typeof pode>[0]) {
  return ABAS.filter((a) => a.grupos.some((g) => g.itens.some((i) => pode(usuario, i.modulo))));
}

/** A largura do nome na letra da faixa (11 px), medida de verdade (a conta do Conecta, 6,2 px por letra, sobra). */
let regua: CanvasRenderingContext2D | null = null;
function larguraTexto(texto: string) {
  regua ??= document.createElement("canvas").getContext("2d");
  if (!regua) return texto.length * 6.2;
  regua.font = `400 11px ${getComputedStyle(document.body).fontFamily}`;
  return regua.measureText(texto).width;
}

/** Largura única dos botões das telas (a do Conecta): o maior nome das telas da aba cabe numa linha. */
function larguraBotao(grupos: GrupoFaixa[]) {
  const maior = Math.max(0, ...grupos.flatMap((g) => g.ferramentas.map((f) => larguraTexto(f.label))));
  return `${Math.max(66, Math.ceil(maior) + 16)}px`;
}

function GruposFaixa({ grupos }: { grupos: GrupoFaixa[] }) {
  return (
    <div role="toolbar" aria-label="Ferramentas" className="flex min-w-0 flex-1 items-stretch overflow-x-auto [scrollbar-width:none]">
      {grupos.map((g, i) => (
        <Fragment key={`${g.titulo}-${i}`}>
          {i > 0 && <span aria-hidden className="mx-1 my-2 w-px shrink-0 self-stretch rounded-[1px] bg-pz-linha" />}
          <div role="group" aria-label={g.titulo} className="flex shrink-0 flex-col">
            <div className="flex items-stretch">
              {g.ferramentas.map((t) => (
                <BotaoFaixa key={t.id} t={t} />
              ))}
            </div>
            <span className="mt-auto block w-0 min-w-full truncate px-1.5 text-center text-[10.5px] leading-[15px] text-pz-t2 select-none">{g.titulo}</span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function LinhaDeAbas({ abas, aberta, onAba }: { abas: NavAba[]; aberta?: string; onAba: (a: NavAba) => void }) {
  return (
    <nav aria-label="Navegação principal" className="flex h-[30px] shrink-0 items-center overflow-x-auto border-b border-pz-linha bg-pz-abas px-[11px] [scrollbar-width:none]">
      {abas.map((a, i) => {
        const ativa = a.id === aberta;
        return (
          <div key={a.id} className="relative flex items-center">
            {i > 0 && <span aria-hidden className="absolute inset-y-0.5 left-0 w-px rounded-[1px] bg-pz-sep-barra" />}
            <button
              type="button"
              aria-current={ativa ? "page" : undefined}
              onClick={() => onAba(a)}
              className={cn(
                "relative h-5 shrink-0 rounded-[10px] px-2.5 text-[13px] leading-5 whitespace-nowrap text-pz-t1 outline-none transition-colors duration-150",
                "active:bg-pz-clicado focus-visible:z-10 focus-visible:shadow-pz-foco",
                ativa ? "font-bold" : "font-normal",
              )}
            >
              {a.label}
            </button>
          </div>
        );
      })}
    </nav>
  );
}

/** As abas (sempre) e a faixa da aba aberta. Em Configurações: as abas e só as ações das linhas marcadas. */
export function AppTabs({ semFaixa = false }: { semFaixa?: boolean }) {
  const { caminho } = useRota();
  const { data } = useSessao();
  const usuario = data?.usuario;
  const ferramentas = useFaixaStore((s) => s.grupos);
  const selecao = useGrupoSelecao();
  const [fixada, setFixada] = useState(lerFixada);
  const [aberta, setAberta] = useState(false);
  const atual = itemAtual(caminho);
  const abas = abasLiberadas(usuario);

  useEffect(() => setAberta(false), [caminho]);

  const fixar = (v: boolean) => {
    setFixada(v);
    setAberta(false);
    try {
      localStorage.setItem(CHAVE, v ? "1" : "0");
    } catch {
      /* só esquece a escolha na próxima vez */
    }
  };

  const irParaAba = (a: NavAba) => {
    if (a.id === atual?.aba.id && !semFaixa) {
      // A aba aberta: com a faixa recolhida, mostra ou esconde a faixa por cima da tela.
      if (!fixada) setAberta((v) => !v);
      return;
    }
    const destino = a.grupos.flatMap((g) => g.itens).find((i) => pode(usuario, i.modulo));
    if (destino) navegar(destino.caminho);
  };

  const telas: GrupoFaixa[] = semFaixa
    ? []
    : (atual?.aba.grupos ?? [])
        .map((g) => ({
          titulo: g.titulo,
          ferramentas: g.itens
            .filter((i) => pode(usuario, i.modulo))
            .map(
              (i): Ferramenta => ({
                id: i.id,
                label: i.label,
                icon: i.icon,
                desenho: i.desenho,
                tom: "marca",
                ativo: atual?.item.id === i.id,
                run: () => navegar(i.caminho),
              }),
            ),
        }))
        .filter((g) => g.ferramentas.length > 0);
  const grupos = [...telas, ...(semFaixa ? [] : ferramentas), ...selecao];
  const mostra = grupos.length > 0 && (fixada || aberta || semFaixa);

  return (
    <div className="relative z-30 shrink-0">
      <LinhaDeAbas abas={abas} aberta={semFaixa ? undefined : atual?.aba.id} onAba={irParaAba} />
      {mostra && (
        <div
          className={cn(
            "flex h-[94px] items-stretch border-b border-pz-linha bg-pz-ferr px-2 py-1",
            !fixada && !semFaixa && "absolute inset-x-0 top-full shadow-[0_12px_24px_-12px_rgb(0_0_0/0.25)] animate-in fade-in-0 slide-in-from-top-1 duration-150",
          )}
          style={{ "--bw": larguraBotao(telas.length ? telas : grupos) } as CSSProperties}
        >
          <GruposFaixa grupos={grupos} />
          {!semFaixa && (
            <button
              type="button"
              onClick={() => fixar(!fixada)}
              aria-label={fixada ? "Recolher a faixa" : "Manter a faixa aberta"}
              title={fixada ? "Recolher a faixa" : "Manter a faixa aberta"}
              className="ml-2 flex size-6 shrink-0 items-center justify-center self-end rounded-full text-pz-t2 outline-none hover:bg-pz-passar hover:text-pz-t1 active:bg-pz-clicado focus-visible:shadow-pz-foco [&_svg]:size-3.5"
            >
              {fixada ? <ChevronUpIcon /> : <PinIcon />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const TOM_ICONE: Partial<Record<TomFaixa, "verde" | "vermelho">> = { verde: "verde", vermelho: "vermelho" };

function BotaoFaixa({ t }: { t: Ferramenta }) {
  const visual = cn(
    "group relative isolate flex h-[68px] min-w-[var(--bw)] shrink-0 flex-col items-center gap-1 rounded-[17px] px-[5px] pt-1.5 pb-[3px] text-[11px] leading-[14px] font-normal whitespace-nowrap text-pz-t1 outline-none",
    "after:absolute after:inset-[3px] after:-z-10 after:rounded-[14px] after:transition-colors after:duration-150",
    "hover:after:bg-pz-passar active:after:bg-pz-clicado aria-expanded:after:bg-pz-escolhido focus-visible:after:shadow-pz-foco",
    "disabled:pointer-events-none disabled:text-pz-t3 disabled:[&_[data-icone-app]]:opacity-45 disabled:[&_[data-icone-app]]:grayscale",
    t.ativo && "after:bg-pz-escolhido",
  );
  const rosto = (
    <>
      <IconeApp desenho={t.desenho} icone={t.icon} tom={TOM_ICONE[t.tom]} azul={t.ativo} />
      <span className="block w-full truncate text-center" title={t.label}>
        {t.label}
      </span>
    </>
  );
  if (!t.menu) {
    return (
      <button type="button" aria-current={t.ativo ? "page" : undefined} disabled={t.disabled} onClick={t.run} className={visual}>
        {rosto}
      </button>
    );
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" disabled={t.disabled} className={visual}>
          {rosto}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="max-h-80 min-w-56 overflow-y-auto rounded-xl p-2">
        {t.menu.map((c) => (
          <DropdownMenuItem key={c.id} className={cn("min-h-9 px-3 text-sm", c.ativo && "font-semibold")} onSelect={c.run}>
            {c.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
