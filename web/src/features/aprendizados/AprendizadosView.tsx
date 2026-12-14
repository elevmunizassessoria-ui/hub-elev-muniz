import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  ExternalLinkIcon,
  GraduationCapIcon,
  LightbulbIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useMigalhas } from "@/app/migalhas";
import { navegar, useRota } from "@/app/rotas";
import { cn } from "@/lib/utils";
import { GRUPOS_GUIAS, TODOS_GUIAS, type Guia, type Passo } from "./guias";

/*
 * Aprendizados (menu do nome, pedido do dono, 13/12/2026): os guias na esquerda, o guia escolhido na direita, com o
 * passo a passo e a foto de cada tela. "Assistir" passa as fotos sozinho, como um vídeo curto.
 */

const FOTOS = import.meta.glob("../../assets/aprendizados/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const foto = (nome?: string) => (nome ? FOTOS[`../../assets/aprendizados/${nome}.jpg`] : undefined);

/** Quanto tempo cada passo fica na tela no modo Assistir. */
const TEMPO_PASSO = 6000;

const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** O texto do guia com **negrito**. */
function Texto({ children }: { children: string }) {
  const partes = children.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {partes.map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-foreground">
            {p}
          </strong>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

const textoPuro = (s: string) => s.replace(/\*\*/g, "");

export function AprendizadosView() {
  const { partes } = useRota();
  const guia = TODOS_GUIAS.find((g) => g.id === partes[1]);
  const [busca, setBusca] = useState("");

  useMigalhas([{ label: "Aprendizados", caminho: "/aprendizados" }, ...(guia ? [{ label: guia.titulo }] : [])]);

  const grupos = useMemo(() => {
    const q = sem(busca.trim());
    if (!q) return GRUPOS_GUIAS;
    return GRUPOS_GUIAS.map((g) => ({
      ...g,
      guias: g.guias.filter((x) => sem([x.titulo, x.resumo, ...x.passos.map((p) => `${p.texto} ${p.detalhe ?? ""}`)].join(" ")).includes(q)),
    })).filter((g) => g.guias.length);
  }, [busca]);

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Celular: os guias numa faixa que rola para o lado. */}
      <nav aria-label="Guias" className="flex shrink-0 gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
        <BotaoGuiaFaixa ativo={!guia} onClick={() => navegar("/aprendizados")}>
          Início
        </BotaoGuiaFaixa>
        {TODOS_GUIAS.map((g) => (
          <BotaoGuiaFaixa key={g.id} ativo={g.id === guia?.id} onClick={() => navegar(`/aprendizados/${g.id}`)}>
            {g.titulo}
          </BotaoGuiaFaixa>
        ))}
      </nav>

      <aside aria-label="Guias" className="hidden w-[272px] shrink-0 flex-col gap-5 overflow-y-auto border-r bg-card px-3 pt-4 pb-4 md:flex xl:w-[300px]">
        <button
          type="button"
          onClick={() => navegar("/aprendizados")}
          aria-current={!guia ? "page" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
            !guia ? "bg-primary/[0.12] text-foreground" : "text-foreground hover:bg-accent",
          )}
        >
          <GraduationCapIcon className="size-4 text-primary-text" strokeWidth={1.8} />
          Aprendizados
        </button>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar nos guias" aria-label="Procurar nos guias" className="h-9 pl-8 text-[13px]" />
        </div>
        {grupos.length === 0 && <p className="px-3 text-[13px] text-muted-foreground">Nenhum guia fala disso.</p>}
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{g.titulo}</p>
            <div className="flex flex-col gap-0.5">
              {g.guias.map((x) => {
                const aqui = x.id === guia?.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    aria-current={aqui ? "page" : undefined}
                    onClick={() => navegar(`/aprendizados/${x.id}`)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left text-sm leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0",
                      aqui ? "bg-primary/[0.12] font-medium text-foreground [&_svg]:text-primary-text" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <x.icone strokeWidth={1.7} />
                    <span className="min-w-0 text-pretty">{x.titulo}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>

      <section key={guia?.id ?? "inicio"} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {guia ? <PaginaGuia guia={guia} /> : <Inicio />}
      </section>
    </div>
  );
}

function BotaoGuiaFaixa({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "h-8 shrink-0 rounded-md px-3 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
        ativo ? "bg-primary/[0.12] font-medium text-foreground" : "text-muted-foreground hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

/** A primeira tela: o caminho de uma operação em seis caixas e os cartões de todos os guias. */
function Inicio() {
  const caminho = TODOS_GUIAS.find((g) => g.id === "caminho")!;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pt-6 pb-12 sm:px-8">
      <header className="flex flex-col gap-2">
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-primary/[0.14] px-3 py-1 text-xs font-medium text-primary-ink dark:text-primary-text">
          <GraduationCapIcon className="size-3.5" />
          {TODOS_GUIAS.length} guias · {TODOS_GUIAS.reduce((t, g) => t + g.minutos, 0)} minutos no total
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Aprenda a usar o sistema</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Guias curtos, com o passo a passo e a foto de cada tela. O contorno vermelho nas fotos mostra onde clicar. Em cada guia, clique em{" "}
          <strong className="font-semibold text-foreground">Assistir</strong> para ver os passos passando sozinhos.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">O caminho de uma operação</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-6">
          {caminho.passos.map((p, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => p.guia && navegar(`/aprendizados/${p.guia}`)}
                className="flex h-full w-full flex-col gap-2 rounded-xl border bg-card p-3 text-left text-[13px] leading-5 text-muted-foreground shadow-xs outline-none transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>
                <span>
                  <Texto>{p.texto}</Texto>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {GRUPOS_GUIAS.map((g) => (
        <section key={g.titulo} className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">{g.titulo}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.guias.map((x) => (
              <CartaoGuia key={x.id} guia={x} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CartaoGuia({ guia }: { guia: Guia }) {
  const capa = foto(guia.passos.find((p) => p.imagem)?.imagem);
  return (
    <button
      type="button"
      onClick={() => navegar(`/aprendizados/${guia.id}`)}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-left shadow-xs outline-none transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[16/9] overflow-hidden border-b bg-muted">
        {capa ? (
          <img src={capa} alt="" loading="lazy" className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="grid size-full place-items-center text-primary-text">
            <guia.icone className="size-10" strokeWidth={1.4} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <guia.icone className="size-4 shrink-0 text-primary-text" strokeWidth={1.8} />
          {guia.titulo}
        </span>
        <span className="text-[13px] leading-5 text-muted-foreground">{guia.resumo}</span>
        <span className="mt-auto flex items-center gap-1.5 pt-2 text-xs text-muted-foreground">
          <ClockIcon className="size-3.5" />
          {guia.minutos} min · {guia.passos.length} passos
        </span>
      </div>
    </button>
  );
}

function PaginaGuia({ guia }: { guia: Guia }) {
  const [assistir, setAssistir] = useState<number | null>(null);
  const comFoto = guia.passos.some((p) => p.imagem);
  const i = TODOS_GUIAS.indexOf(guia);
  const anterior = TODOS_GUIAS[i - 1];
  const proximo = TODOS_GUIAS[i + 1];

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pt-6 pb-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/[0.14] text-primary-ink dark:text-primary-text">
            <guia.icone className="size-5" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">{guia.titulo}</h1>
            <p className="text-sm text-muted-foreground">{guia.resumo}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ClockIcon className="size-3.5" />
            {guia.minutos} min · {guia.passos.length} passos
          </span>
          {comFoto && (
            <Button type="button" size="sm" onClick={() => setAssistir(0)}>
              <PlayIcon data-icon="inline-start" />
              Assistir
            </Button>
          )}
          {guia.tela && (
            <Button type="button" size="sm" variant="outline" onClick={() => navegar(guia.tela!.caminho)}>
              <ExternalLinkIcon data-icon="inline-start" />
              {guia.tela.label}
            </Button>
          )}
        </div>
      </header>

      <ol className="flex flex-col gap-4">
        {guia.passos.map((p, n) => (
          <PassoDoGuia key={n} passo={p} numero={n + 1} abrir={() => setAssistir(n)} />
        ))}
      </ol>

      {guia.dica && (
        <aside className="flex gap-3 rounded-xl border border-primary/30 bg-primary/[0.08] p-4 text-sm">
          <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-primary-ink dark:text-primary-text" />
          <p>
            <strong className="font-semibold">Dica: </strong>
            {guia.dica}
          </p>
        </aside>
      )}

      <nav aria-label="Outros guias" className="grid gap-3 border-t pt-5 sm:grid-cols-2">
        {anterior ? (
          <button type="button" onClick={() => navegar(`/aprendizados/${anterior.id}`)} className="flex flex-col gap-0.5 rounded-xl border p-3 text-left outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowLeftIcon className="size-3.5" />
              Guia anterior
            </span>
            <span className="text-sm font-medium">{anterior.titulo}</span>
          </button>
        ) : (
          <span />
        )}
        {proximo && (
          <button type="button" onClick={() => navegar(`/aprendizados/${proximo.id}`)} className="flex flex-col items-end gap-0.5 rounded-xl border p-3 text-right outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              Próximo guia
              <ArrowRightIcon className="size-3.5" />
            </span>
            <span className="text-sm font-medium">{proximo.titulo}</span>
          </button>
        )}
      </nav>

      {assistir !== null && <Assistir guia={guia} inicio={assistir} fechar={() => setAssistir(null)} />}
    </article>
  );
}

function PassoDoGuia({ passo, numero, abrir }: { passo: Passo; numero: number; abrir: () => void }) {
  const src = foto(passo.imagem);
  const destino = passo.guia ? TODOS_GUIAS.find((g) => g.id === passo.guia) : undefined;
  return (
    <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 gap-y-3">
      <span className="grid size-7 place-items-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground">{numero}</span>
      <div className="flex min-w-0 flex-col gap-1 pt-0.5">
        <p className="text-[15px] leading-6 text-foreground/90">
          <Texto>{passo.texto}</Texto>
        </p>
        {passo.detalhe && <p className="text-sm leading-6 text-muted-foreground">{passo.detalhe}</p>}
        {destino && (
          <button type="button" onClick={() => navegar(`/aprendizados/${destino.id}`)} className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary-ink underline-offset-4 hover:underline dark:text-primary-text">
            Ver o guia {destino.titulo}
            <ArrowRightIcon className="size-3.5" />
          </button>
        )}
      </div>
      {src && (
        <button
          type="button"
          onClick={abrir}
          aria-label={`Ampliar a foto do passo ${numero}`}
          className="group relative col-start-2 overflow-hidden rounded-xl border bg-muted shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img src={src} alt={`Tela do passo ${numero}: ${textoPuro(passo.texto)}`} loading="lazy" className="mx-auto block max-h-[640px] w-full object-contain" />
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <PlayIcon className="size-3" />
            Assistir daqui
          </span>
        </button>
      )}
    </li>
  );
}

/** As fotos passando sozinhas, uma por passo, com a legenda embaixo: um vídeo curto do guia. */
function Assistir({ guia, inicio, fechar }: { guia: Guia; inicio: number; fechar: () => void }) {
  const passos = guia.passos.map((p, n) => ({ ...p, n })).filter((p) => p.imagem);
  const [atual, setAtual] = useState(() => Math.max(0, passos.findIndex((p) => p.n >= inicio)));
  const [tocando, setTocando] = useState(true);
  const fim = atual === passos.length - 1;
  const p = passos[atual];

  useEffect(() => {
    if (!tocando) return;
    const t = window.setTimeout(() => {
      if (fim) setTocando(false);
      else setAtual((a) => a + 1);
    }, TEMPO_PASSO);
    return () => window.clearTimeout(t);
  }, [atual, tocando, fim]);

  useEffect(() => {
    const teclas = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setAtual((a) => Math.min(passos.length - 1, a + 1));
      else if (e.key === "ArrowLeft") setAtual((a) => Math.max(0, a - 1));
      else if (e.key === " ") {
        e.preventDefault();
        setTocando((t) => !t);
      }
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  }, [passos.length]);

  if (!p) return null;
  return (
    <Dialog open onOpenChange={(o) => !o && fechar()}>
      <DialogContent largura={1152}>
        <DialogHeader>
          <DialogTitle>{guia.titulo}</DialogTitle>
          <DialogDescription>
            Passo {p.n + 1} de {guia.passos.length}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 bg-card p-4">
          {/* Uma barrinha por foto; a do passo atual enche no tempo do passo. */}
          <div className="flex gap-1.5" aria-hidden>
            {passos.map((x, n) => (
              <span key={x.n} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  key={`${atual}-${tocando}`}
                  className={cn("block h-full rounded-full bg-primary", n < atual ? "w-full" : n > atual ? "w-0" : tocando ? "barra-passo" : "w-0")}
                  style={n === atual && tocando ? { animationDuration: `${TEMPO_PASSO}ms` } : undefined}
                />
              </span>
            ))}
          </div>
          <div className="overflow-hidden rounded-lg border bg-muted">
            <img key={p.n} src={foto(p.imagem)} alt={textoPuro(p.texto)} className="block max-h-[62dvh] w-full animate-in object-contain fade-in duration-500" />
          </div>
          <p className="min-h-12 text-[15px] leading-6" aria-live="polite">
            <span className="mr-2 inline-grid size-6 place-items-center rounded-full bg-primary align-[1px] text-xs font-semibold text-primary-foreground">{p.n + 1}</span>
            <Texto>{p.texto}</Texto>
          </p>
        </div>
        <DialogFooter>
          <span className="mr-auto hidden text-xs text-muted-foreground sm:block">Setas: passo anterior e próximo · Espaço: pausar</span>
          <Button type="button" variant="outline" size="icon" aria-label="Passo anterior" disabled={atual === 0} onClick={() => setAtual((a) => a - 1)}>
            <ChevronLeftIcon />
          </Button>
          {fim && !tocando ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAtual(0);
                setTocando(true);
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Ver de novo
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={() => setTocando((t) => !t)}>
              {tocando ? <PauseIcon data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
              {tocando ? "Pausar" : "Continuar"}
            </Button>
          )}
          <Button type="button" variant="outline" size="icon" aria-label="Próximo passo" disabled={fim} onClick={() => setAtual((a) => a + 1)}>
            <ChevronRightIcon />
          </Button>
          <Button type="button" onClick={fechar}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
