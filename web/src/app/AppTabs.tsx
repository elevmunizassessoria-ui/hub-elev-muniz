import { Fragment, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useReportSelection } from "@/components/report-selection";
import { cn } from "@/lib/utils";
import { useFaixaStore, type Ferramenta, type GrupoFaixa } from "./faixa";
import { ABAS, itemAtual, type NavAba, type NavItem } from "./nav";
import { navegar, useRota } from "./rotas";
import { pode, useSessao } from "./sessao";

/*
 * A linha de abas do Conecta+ (pedido do dono, 09/12/2026: "menu no lugar da barra de tarefas"), como o Conecta desde
 * 07/12/2026: sem a faixa de botões grandes. Cada aba abre, só de passar o mouse, um menu com as telas dela em grupos; a
 * aba de uma tela só abre a tela direto. Os botões da tela (Filtro, Adicionar, as ações das linhas marcadas) ficam no
 * cabeçalho da própria tela (`CabecalhoDaTela`), à direita, na borda da caixa da tabela.
 */

type Usuario = Parameters<typeof pode>[0];

/** As abas que o perfil pode abrir, só com as telas liberadas. */
function abasLiberadas(usuario: Usuario): NavAba[] {
  return ABAS.map((a) => ({ ...a, grupos: a.grupos.map((g) => ({ ...g, itens: g.itens.filter((i) => pode(usuario, i.modulo)) })).filter((g) => g.itens.length) })).filter(
    (a) => a.grupos.length > 0,
  );
}

// Tempo para o mouse ir da aba até o menu sem ele fechar.
const ESPERA_FECHAR = 180;

/** O menu que abre só de passar o mouse e fecha quando o mouse sai da aba e do menu; clique e teclado também abrem. */
function useMenuNoMouse() {
  const [aberto, setAberto] = useState(false);
  const relogio = useRef<number | null>(null);
  const peloMouse = useRef(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const parar = () => {
    if (relogio.current) window.clearTimeout(relogio.current);
    relogio.current = null;
  };
  useEffect(() => parar, []);
  const ehMouse = (e: ReactPointerEvent) => e.pointerType === "mouse";
  const sair = (e: ReactPointerEvent) => {
    if (!ehMouse(e)) return;
    parar();
    relogio.current = window.setTimeout(() => setAberto(false), ESPERA_FECHAR);
  };
  return {
    raiz: {
      open: aberto,
      onOpenChange: (v: boolean) => {
        parar();
        peloMouse.current = false;
        setAberto(v);
      },
    },
    gatilho: {
      ref: gatilho,
      onPointerEnter: (e: ReactPointerEvent) => {
        if (!ehMouse(e)) return;
        parar();
        peloMouse.current = true;
        setAberto(true);
      },
      onPointerLeave: sair,
      // Com o mouse, o clique não fecha o menu que o próprio mouse abriu.
      onPointerDown: (e: ReactPointerEvent) => {
        if (ehMouse(e) && aberto) e.preventDefault();
      },
    },
    lista: {
      onPointerDownOutside: (e: { detail: { originalEvent: PointerEvent }; preventDefault: () => void }) => {
        const original = e.detail?.originalEvent;
        if (original?.pointerType === "mouse" && gatilho.current?.contains(original.target as Node)) e.preventDefault();
      },
      onPointerEnter: (e: ReactPointerEvent) => {
        if (ehMouse(e)) parar();
      },
      onPointerLeave: sair,
      // Fechou porque o mouse saiu: o foco não volta para a aba.
      onCloseAutoFocus: (e: Event) => {
        if (peloMouse.current) e.preventDefault();
        peloMouse.current = false;
      },
    },
  };
}

/** O nome da aba reserva a largura do negrito (.rotulo-aba): sob o mouse fica em negrito sem empurrar as outras. */
const RotuloAba = ({ texto }: { texto: string }) => (
  <span className="rotulo-aba" data-texto={texto}>
    {texto}
  </span>
);

const classeAba = (ativa: boolean) =>
  cn(
    "relative h-5 shrink-0 rounded-[10px] px-2.5 text-[13px] leading-5 whitespace-nowrap text-pz-t1 outline-none hover:font-bold",
    "active:bg-pz-clicado focus-visible:z-10 focus-visible:shadow-pz-foco aria-expanded:bg-pz-escolhido",
    ativa ? "font-bold text-primary-text hover:text-primary-text" : "font-normal",
  );

/** Uma tela no menu da aba: o nome à esquerda e o ícone fino de 16 px à direita; a tela aberta em azul. */
function ItemMenu({ item, ativo }: { item: NavItem; ativo: boolean }) {
  const Icone = item.icon;
  return (
    <DropdownMenuItem onSelect={() => navegar(item.caminho)} data-pagina-aberta={ativo ? "" : undefined} aria-current={ativo ? "page" : undefined}>
      <span className={cn("min-w-0 flex-1 truncate", ativo && "font-semibold")}>{item.label}</span>
      <Icone aria-hidden strokeWidth={1.75} className={cn("ml-6 size-4 shrink-0", ativo ? "text-current" : "text-pz-t2")} />
    </DropdownMenuItem>
  );
}

function Aba({ aba, ativa, itemAberto }: { aba: NavAba; ativa: boolean; itemAberto?: string }) {
  const noMouse = useMenuNoMouse();
  const itens = aba.grupos.flatMap((g) => g.itens);
  const atual = ativa ? ("page" as const) : undefined;
  if (itens.length === 1) {
    return (
      <button type="button" data-aba="" aria-current={atual} onClick={() => navegar(itens[0].caminho)} className={classeAba(ativa)}>
        <RotuloAba texto={aba.label} />
      </button>
    );
  }
  return (
    <DropdownMenu modal={false} {...noMouse.raiz}>
      <DropdownMenuTrigger asChild {...noMouse.gatilho}>
        <button type="button" data-aba="" aria-current={atual} className={classeAba(ativa)}>
          <RotuloAba texto={aba.label} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="menu-aba max-h-[70vh] min-w-60 overflow-y-auto rounded-xl" {...noMouse.lista}>
        {aba.grupos.map((g, i) => (
          <Fragment key={g.titulo}>
            {i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel>{g.titulo}</DropdownMenuLabel>
            {g.itens.map((item) => (
              <ItemMenu key={item.id} item={item} ativo={item.id === itemAberto} />
            ))}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A linha de abas, logo abaixo da barra de título. Em Configurações nenhuma fica marcada. */
export function AppTabs({ semFaixa = false }: { semFaixa?: boolean }) {
  const { caminho } = useRota();
  const { data } = useSessao();
  const atual = semFaixa ? undefined : itemAtual(caminho);
  const abas = abasLiberadas(data?.usuario);
  const refAbas = useRef<HTMLElement>(null);

  // Em janela estreita as abas rolam de lado: a da tela aberta fica sempre à vista.
  useEffect(() => {
    refAbas.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [atual?.aba.id]);

  return (
    <div className="relative z-30 shrink-0">
      <nav
        ref={refAbas}
        aria-label="Navegação principal"
        className="flex h-[30px] shrink-0 items-center overflow-x-auto border-b border-pz-linha bg-pz-abas px-[11px] [scrollbar-width:none]"
      >
        {abas.map((a, i) => (
          <div key={a.id} className="relative flex items-center">
            {i > 0 && <span aria-hidden className="absolute inset-y-0.5 left-0 w-px rounded-[1px] bg-pz-sep-barra" />}
            <Aba aba={a} ativa={a.id === atual?.aba.id} itemAberto={atual?.item.id} />
          </div>
        ))}
      </nav>
    </div>
  );
}

// --- O cabeçalho da tela ------------------------------------------------------------------------------------------

/** O jeito do botão: o principal em azul (Adicionar, a ação principal), o de apagar em vermelho, os outros contornados. */
function variante(t: Ferramenta, alternancia: boolean): "default" | "outline" | "destructive" | "secondary" {
  if (alternancia) return "outline";
  if (t.tom === "vermelho") return "destructive";
  if (t.tom === "verde" || t.id === "add" || t.id === "novo" || t.label.startsWith("Adicionar")) return "default";
  return "outline";
}

function BotaoDaTela({ t, alternancia }: { t: Ferramenta; alternancia: boolean }) {
  const Icone = t.icon;
  const rosto = (
    <>
      <Icone />
      {t.label}
    </>
  );
  // A escolha marcada (aria-pressed): branca, com o nome em azul (index.css).
  if (!t.menu) {
    return (
      <Button type="button" size="lg" variant={variante(t, alternancia)} disabled={t.disabled} aria-pressed={alternancia ? !!t.ativo : undefined} onClick={t.run}>
        {rosto}
      </Button>
    );
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="lg" variant="outline" disabled={t.disabled}>
          {rosto}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="menu-aba max-h-80 min-w-56 overflow-y-auto rounded-xl">
        {t.menu.map((c) => (
          <DropdownMenuItem key={c.id} data-pagina-aberta={c.ativo ? "" : undefined} onSelect={c.run}>
            {c.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const TOM_SELECAO = { green: "verde", red: "vermelho", gray: "cinza" } as const;

/**
 * Os botões da tela aberta, à direita, na borda da caixa da tabela (como o cabeçalho das telas do Conecta): primeiro os da
 * tela, depois, com linhas marcadas, as ações delas e o "Limpar". Em Configurações, só as ações das linhas marcadas.
 */
export function CabecalhoDaTela({ soSelecao = false }: { soSelecao?: boolean }) {
  const daTela = useFaixaStore((s) => s.grupos);
  const count = useReportSelection((s) => s.count);
  const tools = useReportSelection((s) => s.tools);
  const selecao: GrupoFaixa[] = count
    ? [
        {
          titulo: count === 1 ? "1 selecionado" : `${count} selecionados`,
          ferramentas: tools.map((t) => ({ id: t.id, label: t.id === "limpar" ? `Limpar (${count})` : t.label, icon: t.icon, tom: TOM_SELECAO[t.tone], run: t.run })),
        },
      ]
    : [];
  const grupos = [...(soSelecao ? [] : daTela), ...selecao].filter((g) => g.ferramentas.length);
  if (!grupos.length) return null;
  return (
    <div role="toolbar" aria-label="Ferramentas da tela" className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-2 px-4 pt-3.5 lg:px-[18px]">
      {grupos.map((g, i) => {
        // Um grupo de alternância (ex.: Aguardando, Aprovados, Recusados): só um fica marcado.
        const alternancia = g.ferramentas.some((t) => t.ativo !== undefined);
        return (
          <Fragment key={`${g.titulo}-${i}`}>
            {i > 0 && <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-pz-linha" />}
            <div role="group" aria-label={g.titulo} className="flex flex-wrap items-center gap-2">
              {g.ferramentas.map((t) => (
                <BotaoDaTela key={t.id} t={t} alternancia={alternancia} />
              ))}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
