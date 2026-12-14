import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  BellIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GraduationCapIcon,
  LogOutIcon,
  SearchIcon,
  SettingsIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";

import { AppLogo } from "@/components/AppMark";
import { IconeApp } from "@/components/IconeApp";
import { EscolhaAparencia } from "@/components/EscolhaAparencia";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { APP_NAME } from "@/lib/brand";
import { iniciais } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { useMigalhasStore } from "./migalhas";
import { ABAS } from "./nav";
import { navegar, voltar } from "./rotas";
import { pode, useSair, useUsuario } from "./sessao";

/*
 * A barra de título do Conecta+ (pedido do dono, 09/12/2026): 46 px; à esquerda a logo e o caminho (a tela não tem
 * título próprio), no centro a cápsula Pesquisar (as telas do Hub), à direita o sino numa cápsula e o avatar.
 */

function Caminho() {
  const migalhas = useMigalhasStore((s) => s.migalhas);
  return (
    <ol className="flex min-w-0 items-center gap-[5px] text-[13px] leading-4">
      {migalhas.map((m, i) => {
        const ultima = i === migalhas.length - 1;
        return (
          <Fragment key={`${m.label}-${i}`}>
            {i > 0 && (
              <ChevronRightIcon
                className="size-[11px] shrink-0 text-pz-t3"
                strokeWidth={2.4}
                aria-hidden
              />
            )}
            <li className="min-w-0">
              {m.caminho && !ultima ? (
                <button
                  type="button"
                  onClick={() => navegar(m.caminho!)}
                  className="block max-w-[16rem] truncate rounded-sm font-medium text-pz-t2 outline-none hover:text-pz-t1 focus-visible:shadow-pz-foco"
                >
                  {m.label}
                </button>
              ) : (
                <span
                  className={cn(
                    "block truncate",
                    ultima ? "font-bold text-pz-t1" : "font-medium text-pz-t2",
                  )}
                >
                  {m.label}
                </span>
              )}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** A cápsula Pesquisar: digitar mostra as telas que batem (com a aba e o grupo); Enter abre; Ctrl+K foca. */
function Pesquisar() {
  const usuario = useUsuario();
  const [texto, setTexto] = useState("");
  const [aberto, setAberto] = useState(false);
  const [marcado, setMarcado] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const migalhas = useMigalhasStore((s) => s.migalhas);
  const aqui = migalhas.at(-1)?.label;

  const telas = useMemo(
    () => [
      ...ABAS.flatMap((a) =>
        a.grupos.flatMap((g) =>
          g.itens
            .filter((i) => pode(usuario, i.modulo))
            .map((i) => ({
              id: i.id,
              label: i.label,
              onde: a.label === g.titulo ? a.label : `${a.label} › ${g.titulo}`,
              icon: i.icon,
              desenho: i.desenho,
              caminho: i.caminho,
            })),
        ),
      ),
      {
        id: "configuracoes",
        label: "Configurações",
        onde: "Perfil",
        icon: SettingsIcon,
        desenho: "engrenagem",
        caminho: "/configuracoes",
      },
      {
        id: "meu-usuario",
        label: "Meu usuário",
        onde: "Perfil",
        icon: UserRoundIcon,
        desenho: "pessoa",
        caminho: "/configuracoes/usuarios/eu",
      },
      {
        id: "aprendizados",
        label: "Aprendizados",
        onde: "Perfil",
        icon: GraduationCapIcon,
        desenho: "livro",
        caminho: "/aprendizados",
      },
    ],
    [usuario],
  );
  const achados = texto.trim()
    ? telas.filter((t) =>
        sem(`${t.label} ${t.onde}`).includes(sem(texto.trim())),
      )
    : telas;

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        campo.current?.focus();
        setAberto(true);
      }
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  const abrir = (caminho: string) => {
    navegar(caminho);
    setTexto("");
    setAberto(false);
    campo.current?.blur();
  };

  return (
    <div className="relative min-w-0 px-2 md:px-0">
      <label className="flex h-7 w-full md:w-[clamp(220px,28vw,400px)] cursor-text items-center gap-2 rounded-full bg-pz-vidro pr-1 pl-2.5 text-[13px] font-medium text-pz-t2 shadow-pz-vidro hover:text-pz-t1 focus-within:text-pz-t1 focus-within:shadow-[var(--pz-foco),var(--pz-vidro-sombra)]">
        <SearchIcon
          className="size-[15px] shrink-0"
          strokeWidth={1.7}
          aria-hidden
        />
        <input
          ref={campo}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setMarcado(0);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setTimeout(() => setAberto(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setMarcado((m) => Math.min(m + 1, achados.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setMarcado((m) => Math.max(m - 1, 0));
            } else if (e.key === "Enter" && achados[marcado]) {
              abrir(achados[marcado].caminho);
            } else if (e.key === "Escape") {
              setTexto("");
              setAberto(false);
              campo.current?.blur();
            }
          }}
          placeholder="Pesquisar"
          aria-label="Pesquisar telas"
          className="min-w-0 flex-1 bg-transparent font-medium text-pz-t1 outline-none placeholder:text-pz-t2"
        />
        {texto ? (
          <button
            type="button"
            aria-label="Limpar"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setTexto("")}
            className="grid size-5 shrink-0 place-items-center rounded-full hover:bg-pz-botao"
          >
            <XIcon className="size-3" />
          </button>
        ) : (
          aqui && (
            <span className="hidden max-w-[40%] truncate pr-1.5 sm:inline text-[12px] font-normal text-pz-t3">
              em {aqui}
            </span>
          )
        )}
      </label>
      {aberto && (
        <div className="absolute top-[calc(100%+6px)] left-1/2 z-50 w-[min(380px,calc(100vw-16px))] -translate-x-1/2 md:w-[max(100%,380px)] rounded-[14px] bg-popover p-1.5 text-popover-foreground shadow-pz-pop ring-1 ring-foreground/10">
          <p className="px-2 py-1.5 text-[11px] font-semibold text-pz-t2">
            Em todo o {APP_NAME}
          </p>
          <ul className="max-h-[min(60vh,480px)] overflow-y-auto">
            {achados.length === 0 && (
              <li className="px-[11px] py-3 text-[13px] text-pz-t2">
                Nenhuma tela com "{texto}".
              </li>
            )}
            {achados.map((t, i) => (
              <li key={t.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setMarcado(i)}
                  onClick={() => abrir(t.caminho)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-[11px] py-1.5 text-left text-[13px] font-medium text-pz-t1",
                    i === marcado && "bg-pz-sel text-primary-foreground",
                  )}
                >
                  <IconeApp desenho={t.desenho} icone={t.icon} tamanho={22} />
                  <span className="truncate">{t.label}</span>
                  <span
                    className={cn(
                      "ml-auto shrink-0 text-[12px] font-normal",
                      i === marcado ? "text-white/80" : "text-pz-t2",
                    )}
                  >
                    {t.onde}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const BOTAO_REDONDO =
  "grid size-7 place-items-center rounded-full text-pz-t1 outline-none hover:bg-pz-passar active:bg-pz-clicado focus-visible:shadow-pz-foco aria-expanded:bg-pz-escolhido [&_svg]:size-4";

/** A aparência no menu do perfil (dono, 09/12/2026), com os quadrinhos do Conecta (11/12/2026). Vale só neste navegador. */
function TemaNoMenu() {
  return (
    <div className="flex flex-col gap-2 px-3 py-2">
      <span className="text-xs text-muted-foreground">Aparência</span>
      <EscolhaAparencia className="justify-between gap-2" />
    </div>
  );
}

/**
 * O Voltar do celular, à esquerda do topo: só dentro de uma tela que fica debaixo de outra (a operação, o cliente, o
 * Funil, a Aprovação…), com o nome da tela de cima, como num aplicativo (dono, 14/12/2026).
 */
function VoltarCelular() {
  const migalhas = useMigalhasStore((s) => s.migalhas);
  if (migalhas.length < 2) return null;
  const deCima = [...migalhas.slice(0, -1)].reverse().find((m) => m.caminho);
  return (
    <button
      type="button"
      onClick={() => voltar(deCima?.caminho ?? "/")}
      className="-ml-1 flex h-10 max-w-full min-w-0 items-center gap-0.5 rounded-full pr-2.5 pl-1 text-[15px] font-medium text-primary-ink outline-none [-webkit-tap-highlight-color:transparent] focus-visible:shadow-pz-foco active:bg-pz-clicado"
    >
      <ChevronLeftIcon className="size-6 shrink-0" strokeWidth={2.2} />
      <span className="truncate">{deCima?.label ?? "Voltar"}</span>
    </button>
  );
}

/** O topo do celular (abaixo de 768 px): o Voltar à esquerda, a logo no meio e o perfil à direita. */
function TopoCelular({ perfil }: { perfil: React.ReactNode }) {
  return (
    <header className="grid h-[52px] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-pz-linha bg-pz-titulo px-3 pt-[env(safe-area-inset-top)] text-pz-t1 md:hidden">
      <div className="flex min-w-0 items-center">
        <VoltarCelular />
      </div>
      <button
        type="button"
        aria-label="Ir para o início"
        onClick={() => navegar("/")}
        className="rounded-sm outline-none focus-visible:shadow-pz-foco"
      >
        <AppLogo label={APP_NAME} className="h-7" />
      </button>
      <div className="flex items-center justify-end">{perfil}</div>
    </header>
  );
}

export function TitleBar() {
  const usuario = useUsuario();
  const sair = useSair();
  // O nome ao lado do avatar: o primeiro e o último ("Ana Paula Muniz" → "Ana Muniz").
  const partes = usuario.nome.trim().split(/\s+/);
  const nomeCurto =
    partes.length > 1 ? `${partes[0]} ${partes.at(-1)}` : partes[0];
  const menuPerfil = (celular: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Perfil de ${usuario.nome}`}
          title={usuario.nome}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-full bg-pz-vidro p-0.5 text-[13px] leading-none font-medium text-pz-t1 shadow-pz-vidro outline-none hover:bg-[linear-gradient(var(--pz-passar),var(--pz-passar))] active:bg-[linear-gradient(var(--pz-clicado),var(--pz-clicado))] aria-expanded:bg-[linear-gradient(var(--pz-escolhido),var(--pz-escolhido))] focus-visible:shadow-[var(--pz-vidro-sombra),var(--pz-foco)]",
            celular ? "size-10 justify-center" : "h-7 max-w-[14rem] sm:pr-2.5",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground",
              celular ? "size-9 text-[13px]" : "size-6 text-[11px]",
            )}
          >
            {iniciais(usuario.nome)}
          </span>
          {!celular && (
            <span className="hidden truncate sm:block">{nomeCurto}</span>
          )}
          {!celular && (
            <ChevronDownIcon
              aria-hidden
              className="hidden size-3.5 shrink-0 text-pz-t2 sm:block"
            />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-72 rounded-xl p-2"
      >
        <div className="flex flex-col gap-0.5 px-3 py-2">
          <span className="truncate text-[13px] font-semibold text-foreground">
            {usuario.nome}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {usuario.admin ? "Administrador" : usuario.perfil_acesso_nome}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {usuario.email}
          </span>
        </div>
        <DropdownMenuSeparator />
        <TemaNoMenu />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-9 gap-2.5 px-3"
          onSelect={() => navegar("/configuracoes/usuarios/eu")}
        >
          <UserRoundIcon className="text-muted-foreground" />
          Meu usuário
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-9 gap-2.5 px-3"
          onSelect={() => navegar("/configuracoes")}
        >
          <SettingsIcon className="text-muted-foreground" />
          Configurações
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-9 gap-2.5 px-3"
          onSelect={() => navegar("/aprendizados")}
        >
          <GraduationCapIcon className="text-muted-foreground" />
          Aprendizados
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="min-h-9 gap-2.5 px-3"
          onSelect={() => void sair()}
        >
          <LogOutIcon />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return (
    <>
      <TopoCelular perfil={menuPerfil(true)} />
      <header className="hidden h-[46px] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-pz-linha bg-pz-titulo text-pz-t1 md:grid">
        <div className="flex h-full min-w-0 items-center overflow-hidden md:pr-4">
          <button
            type="button"
            aria-label="Ir para o início"
            onClick={() => navegar("/")}
            className="ml-3 shrink-0 rounded-sm outline-none focus-visible:shadow-pz-foco"
          >
            <AppLogo label={APP_NAME} className="h-6 md:h-7" />
          </button>
          <span
            aria-hidden
            className="ml-3.5 hidden h-4 w-px shrink-0 bg-pz-sep md:block"
          />
          <div className="ml-3.5 hidden min-w-0 md:block">
            <Caminho />
          </div>
        </div>
        <Pesquisar />
        <div className="flex h-full items-center justify-end gap-2 pr-3 md:gap-3 md:pl-3">
          <div className="flex h-7 items-center rounded-full bg-pz-vidro shadow-pz-vidro">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Notificações"
                  title="Notificações"
                  className={BOTAO_REDONDO}
                >
                  <BellIcon strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-[min(360px,calc(100vw-16px))] rounded-[20px] p-2"
              >
                <DropdownMenuLabel className="px-2 py-1.5 text-[13px] font-bold text-foreground">
                  Notificações
                </DropdownMenuLabel>
                <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">
                  Nenhuma notificação
                </p>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {menuPerfil(false)}
        </div>
      </header>
    </>
  );
}
