import { useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  ChartColumnIcon,
  FileSearchIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  SettingsIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";

import { EscolhaAparencia } from "@/components/EscolhaAparencia";
import { IconeApp } from "@/components/IconeApp";
import { iniciais } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { abasLiberadas } from "./AppTabs";
import { itemAtual, TODAS } from "./nav";
import { navegar, useRota } from "./rotas";
import { pode, useSair, useUsuario } from "./sessao";

/*
 * O celular com jeito de aplicativo (dono, 14/12/2026: "no celular tem que ter o menu no final da página suspenso tipo
 * Instagram, e um sanduíche no suspenso só com as coisas principais"): abaixo de 768 px a linha de abas some e fica uma
 * barra flutuante embaixo, com as telas principais e o botão Menu, que abre todas as telas, a conta e a aparência.
 */

interface Atalho {
  id: string;
  label: string;
  icon: LucideIcon;
  caminho: string;
  /** As abas (nav.ts) que acendem este atalho. */
  abas: string[];
  /** A tela (nav.ts) que precisa estar liberada para ele aparecer. */
  tela: string;
}

/** Os candidatos, na ordem; entram os 4 primeiros que o perfil pode abrir. */
const ATALHOS: Atalho[] = [
  {
    id: "inicio",
    label: "Início",
    icon: ChartColumnIcon,
    caminho: "/painel",
    abas: ["painel"],
    tela: "painel",
  },
  {
    id: "operacoes",
    label: "Operações",
    icon: FolderKanbanIcon,
    caminho: "/operacoes",
    abas: ["operacoes"],
    tela: "operacoes",
  },
  {
    id: "clientes",
    label: "Clientes",
    icon: UsersIcon,
    caminho: "/clientes",
    abas: ["cadastros"],
    tela: "clientes",
  },
  {
    id: "documentos",
    label: "Documentos",
    icon: FileSearchIcon,
    caminho: "/documentos",
    abas: ["documentos"],
    tela: "documentos",
  },
  {
    id: "financeiro",
    label: "Financeiro",
    icon: WalletIcon,
    caminho: "/financeiro",
    abas: ["financeiro"],
    tela: "financeiro",
  },
];

/** O espaço da barra no fim da tela: a tela termina acima dela, nada fica escondido. */
export function EspacoBarraCelular() {
  return (
    <div
      aria-hidden
      className="h-[calc(78px+max(10px,env(safe-area-inset-bottom)))] shrink-0 md:hidden"
    />
  );
}

export function BarraCelular() {
  const usuario = useUsuario();
  const { caminho } = useRota();
  const [menu, setMenu] = useState(false);
  const atual = itemAtual(caminho);
  const atalhos = ATALHOS.filter((a) => {
    const tela = TODAS.find((t) => t.id === a.tela);
    return tela && pode(usuario, tela.modulo);
  }).slice(0, 4);
  const acesoNumAtalho = atalhos.some(
    (a) => atual && a.abas.includes(atual.aba.id),
  );

  return (
    <>
      <nav
        aria-label="Navegação do celular"
        className="fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 flex h-[62px] items-stretch rounded-[24px] border border-black/[0.06] bg-card/90 px-1 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35),0_2px_6px_-2px_rgb(0_0_0/0.12)] backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#2c2c2c]/90"
      >
        {atalhos.map((a) => (
          <BotaoBarra
            key={a.id}
            label={a.label}
            icon={a.icon}
            ativo={!menu && !!atual && a.abas.includes(atual.aba.id)}
            onClick={() => navegar(a.caminho)}
          />
        ))}
        <BotaoBarra
          label="Menu"
          icon={MenuIcon}
          ativo={menu || (!acesoNumAtalho && !!caminho && caminho !== "/")}
          onClick={() => setMenu(true)}
        />
      </nav>
      <MenuCelular aberto={menu} onFechar={() => setMenu(false)} />
    </>
  );
}

function BotaoBarra({
  label,
  icon: Icone,
  ativo,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  ativo: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={ativo ? "page" : undefined}
      onClick={onClick}
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[20px] outline-none select-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-safe:transition-transform"
    >
      <span
        className={cn(
          "grid h-7 w-12 place-items-center rounded-full motion-safe:transition-colors",
          ativo
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground",
        )}
      >
        <Icone className="size-[19px]" strokeWidth={ativo ? 2.2 : 1.8} />
      </span>
      <span
        className={cn(
          "max-w-full truncate px-0.5 text-[10.5px] leading-3",
          ativo
            ? "font-semibold text-foreground"
            : "font-medium text-muted-foreground",
        )}
      >
        {label}
      </span>
    </button>
  );
}

/** O menu completo: sobe de baixo, como a folha de um aplicativo. */
function MenuCelular({
  aberto,
  onFechar,
}: {
  aberto: boolean;
  onFechar: () => void;
}) {
  const usuario = useUsuario();
  const sair = useSair();
  const { caminho } = useRota();
  const atual = itemAtual(caminho);
  const [busca, setBusca] = useState("");
  const termo = semAcento(busca.trim());
  // A pesquisa do celular mora aqui (o topo só tem o Voltar, a logo e o perfil): filtra as telas enquanto digita.
  const abas = abasLiberadas(usuario)
    .map((a) => ({
      ...a,
      itens: a.grupos
        .flatMap((g) => g.itens)
        .filter(
          (i) =>
            !termo ||
            semAcento(
              `${i.label} ${a.label} ${a.grupos.find((g) => g.itens.includes(i))?.titulo ?? ""}`,
            ).includes(termo),
        ),
    }))
    .filter((a) => a.itens.length);
  const fechar = () => {
    setBusca("");
    onFechar();
  };
  const ir = (destino: string) => {
    fechar();
    navegar(destino);
  };

  return (
    <DialogPrimitive.Root open={aberto} onOpenChange={(v) => !v && fechar()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] duration-200 data-open:animate-in data-open:fade-in data-closed:animate-out data-closed:fade-out md:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // Sem abrir o teclado do celular sozinho: a pesquisa só recebe o foco quando a pessoa toca nela.
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[28px] bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.4)] outline-none duration-300 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom motion-reduce:animate-none md:hidden"
        >
          <div
            aria-hidden
            className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-foreground/15"
          />
          <div className="flex shrink-0 items-center gap-3 px-5 pt-3 pb-4">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-[15px] font-semibold text-primary-foreground"
            >
              {iniciais(usuario.nome)}
            </span>
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="truncate text-[16px] font-semibold text-foreground">
                {usuario.nome}
              </DialogPrimitive.Title>
              <p className="truncate text-[13px] text-muted-foreground">
                {usuario.admin ? "Administrador" : usuario.perfil_acesso_nome}
              </p>
            </div>
            <DialogPrimitive.Close
              aria-label="Fechar"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
            >
              <XIcon className="size-5" />
            </DialogPrimitive.Close>
          </div>

          <div className="shrink-0 px-4 pb-3">
            <label className="flex h-11 items-center gap-2.5 rounded-[14px] bg-muted px-3.5 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
              <SearchIcon className="size-[18px] shrink-0" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                placeholder="Pesquisar telas"
                aria-label="Pesquisar telas"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground"
                onKeyDown={(e) => {
                  const primeira = abas[0]?.itens[0];
                  if (e.key === "Enter" && termo && primeira)
                    ir(primeira.caminho);
                }}
              />
              {busca && (
                <button
                  type="button"
                  aria-label="Limpar a pesquisa"
                  onClick={() => setBusca("")}
                  className="grid size-7 place-items-center rounded-full bg-foreground/10 text-foreground"
                >
                  <XIcon className="size-3.5" />
                </button>
              )}
            </label>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
            {termo && abas.length === 0 && (
              <p className="px-1 py-8 text-center text-[14px] text-muted-foreground">
                Nenhuma tela com "{busca.trim()}".
              </p>
            )}
            {abas.map((aba) => {
              const itens = aba.itens;
              return (
                <section key={aba.id} className="mb-4">
                  <h3 className="mb-2 px-1 text-[13px] font-semibold text-muted-foreground">
                    {aba.label}
                  </h3>
                  <div className="grid grid-cols-4 gap-x-1 gap-y-3 rounded-[20px] bg-card px-2 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
                    {itens.map((i) => {
                      const aqui = atual?.item.id === i.id;
                      return (
                        <button
                          key={i.id}
                          type="button"
                          aria-current={aqui ? "page" : undefined}
                          onClick={() => ir(i.caminho)}
                          className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 active:bg-muted motion-safe:transition-transform"
                        >
                          <span
                            className={cn(
                              "rounded-[14px] p-0.5",
                              aqui && "ring-2 ring-primary",
                            )}
                          >
                            <IconeApp
                              desenho={i.desenho}
                              icone={i.icon}
                              tamanho={44}
                            />
                          </span>
                          <span
                            className={cn(
                              "line-clamp-2 text-center text-[11.5px] leading-[14px]",
                              aqui
                                ? "font-semibold text-foreground"
                                : "text-foreground/85",
                            )}
                          >
                            {i.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {!termo && (
              <>
                <section className="mb-4">
                  <h3 className="mb-2 px-1 text-[13px] font-semibold text-muted-foreground">
                    Sua conta
                  </h3>
                  <div className="divide-y overflow-hidden rounded-[20px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
                    <LinhaMenu
                      icon={UserRoundIcon}
                      label="Meu usuário"
                      onClick={() => ir("/configuracoes/usuarios/eu")}
                    />
                    <LinhaMenu
                      icon={SettingsIcon}
                      label="Configurações"
                      onClick={() => ir("/configuracoes")}
                    />
                    <LinhaMenu
                      icon={GraduationCapIcon}
                      label="Aprendizados"
                      onClick={() => ir("/aprendizados")}
                    />
                  </div>
                </section>

                <section className="mb-4">
                  <h3 className="mb-2 px-1 text-[13px] font-semibold text-muted-foreground">
                    Aparência
                  </h3>
                  <div className="rounded-[20px] bg-card px-3 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
                    <EscolhaAparencia className="justify-between gap-2" />
                  </div>
                </section>

                <button
                  type="button"
                  onClick={() => {
                    fechar();
                    void sair();
                  }}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-[20px] bg-card text-[15px] font-medium text-destructive shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
                >
                  <LogOutIcon className="size-[18px]" />
                  Sair
                </button>
              </>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function LinhaMenu({
  icon: Icone,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] text-foreground outline-none focus-visible:bg-muted active:bg-muted"
    >
      <Icone className="size-5 text-muted-foreground" />
      <span className="flex-1">{label}</span>
      <span aria-hidden className="text-muted-foreground/60">
        ›
      </span>
    </button>
  );
}
