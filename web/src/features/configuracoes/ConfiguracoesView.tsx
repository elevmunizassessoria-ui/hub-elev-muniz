import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { AcessoRestrito } from "@/components/AcessoRestrito";
import { Carregando } from "@/components/Carregando";
import { Marcar } from "@/components/FormPage";
import { EscolhaAparencia } from "@/components/EscolhaAparencia";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useMigalhas } from "@/app/migalhas";
import { navegar, useRota } from "@/app/rotas";
import { pode, useSessao } from "@/app/sessao";
import { api } from "@/lib/api";
import type { Configuracoes, Modulo } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { PerfisAcessoView } from "@/features/acessos/PerfisAcessoView";
import { UsuariosView } from "@/features/acessos/UsuariosView";

interface Secao {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Sem módulo: todo usuário vê. */
  modulo?: Modulo;
}

/** O menu de Configurações. "Perfis" primeiro: todos os usuários num grupo só, e os perfis de acesso. */
const GRUPOS: { id: string; titulo: string; secoes: Secao[] }[] = [
  {
    id: "perfis",
    titulo: "Perfis",
    secoes: [
      { id: "usuarios", label: "Usuários", icon: UsersIcon },
      { id: "perfis", label: "Perfis de acesso", icon: ShieldCheckIcon, modulo: "acessos" },
    ],
  },
  {
    id: "sistema",
    titulo: "Sistema",
    secoes: [
      // Sistema e aparência numa tela só (dono, 11/12/2026). A aparência todos veem; as regras, quem tem Configurações.
      { id: "geral", label: "Sistema e aparência", icon: SlidersHorizontalIcon },
    ],
  },
];

/** Configurações: um menu na esquerda e a seção escolhida na direita. */
export function ConfiguracoesView() {
  const { partes } = useRota();
  const { data } = useSessao();
  const usuario = data?.usuario;
  const visiveis = GRUPOS.map((g) => ({ ...g, secoes: g.secoes.filter((s) => !s.modulo || pode(usuario, s.modulo)) })).filter((g) => g.secoes.length > 0);
  const pedida = partes[1];
  const grupo = visiveis.find((g) => g.secoes.some((s) => s.id === pedida));
  const secao = grupo?.secoes.find((s) => s.id === pedida);

  useMigalhas([{ label: "Configurações", caminho: "/configuracoes/usuarios" }, ...(grupo && secao ? [{ label: grupo.titulo }, { label: secao.label }] : [])]);

  // Sem seção (ou uma que não existe mais): vai para Usuários. "usuario" era a tela antiga dos meus dados.
  useEffect(() => {
    if (pedida === "usuario") navegar("/configuracoes/usuarios/eu");
    else if (pedida === "aparencia") navegar("/configuracoes/geral");
    else if (!secao && !(pedida && GRUPOS.some((g) => g.secoes.some((s) => s.id === pedida)))) navegar("/configuracoes/usuarios");
  }, [secao, pedida]);

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Celular: as seções viram uma faixa de botões no alto, que rola para o lado. */}
      <nav aria-label="Seções de configurações" className="flex shrink-0 gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
        <button type="button" aria-label="Sair das configurações" onClick={() => navegar("/")} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowLeftIcon className="size-4" />
        </button>
        {visiveis.flatMap((g) => g.secoes).map((s) => {
          const aqui = s.id === secao?.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-current={aqui ? "page" : undefined}
              onClick={() => navegar(`/configuracoes/${s.id}`)}
              className={cn(
                "flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4",
                aqui ? "bg-primary/[0.12] font-medium text-foreground [&_svg]:text-primary-text" : "text-muted-foreground hover:bg-accent",
              )}
            >
              <s.icon strokeWidth={1.7} />
              {s.label}
            </button>
          );
        })}
      </nav>
      <aside aria-label="Seções de configurações" className="hidden w-56 shrink-0 md:flex flex-col gap-5 overflow-y-auto border-r bg-card px-3 pt-4 pb-3">
        <button type="button" onClick={() => navegar("/")} className="flex items-center gap-2 rounded-md px-3 py-1.5 text-left text-[13px] text-muted-foreground outline-none hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowLeftIcon className="size-4" />
          Sair das configurações
        </button>
        {visiveis.map((g) => (
          <div key={g.id}>
            <p className="px-3 pb-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{g.titulo}</p>
            <div className="flex flex-col gap-0.5">
              {g.secoes.map((s) => {
                const aqui = s.id === secao?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-current={aqui ? "page" : undefined}
                    onClick={() => navegar(`/configuracoes/${s.id}`)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm whitespace-nowrap outline-none transition-colors",
                      "[&_svg]:size-4 [&_svg]:shrink-0 focus-visible:ring-2 focus-visible:ring-ring",
                      aqui ? "bg-primary/[0.12] font-medium text-foreground [&_svg]:text-primary-text" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <s.icon strokeWidth={1.7} />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>
      <section className="relative min-h-0 min-w-0 flex-1">
        {!secao ? (
          pedida && GRUPOS.some((g) => g.secoes.some((s) => s.id === pedida)) ? <AcessoRestrito /> : null
        ) : secao.id === "usuarios" ? (
          <UsuariosView abrirProprio={partes[2] === "eu"} />
        ) : secao.id === "perfis" ? (
          <PerfisAcessoView />
        ) : (
          <Geral />
        )}
      </section>
    </div>
  );
}

/** Título e linha de apoio no alto de cada seção. */
export function TopoSecao({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-3 border-b px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-semibold tracking-[-0.011em]">{titulo}</h1>
        {texto && <p className="text-sm text-muted-foreground">{texto}</p>}
      </div>
      {acao}
    </header>
  );
}

/** Uma seção das telas de configuração: título e explicação na esquerda, os campos num quadro na direita. */
function Bloco({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-3 border-t py-7 first:border-t-0 first:pt-2 lg:grid-cols-[15rem_minmax(0,1fr)] 2xl:grid-cols-[19rem_minmax(0,1fr)]">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {texto && <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{texto}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-5 rounded-lg border bg-card p-4 shadow-xs sm:p-5">{children}</div>
    </section>
  );
}

/** Um campo: o nome em cima, a ajuda logo embaixo do nome, e o campo. */
function Campo({ label, help, htmlFor, required, children }: { label: string; help?: string; htmlFor?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </label>
        {help && <p className="text-xs leading-4 text-muted-foreground">{help}</p>}
      </div>
      {children}
    </div>
  );
}

/** Caixa de número com a unidade do lado ("dias", "MB"). */
function Numero({ unidade, className, ...props }: React.ComponentProps<typeof Input> & { unidade: string }) {
  return (
    <div className="flex items-center gap-2">
      <Input type="number" className={cn("w-28", className)} {...props} />
      <span className="text-sm text-muted-foreground">{unidade}</span>
    </div>
  );
}

/** Corpo das telas de configuração com formulário: ocupa a largura toda da tela, com folga nas bordas. */
function Corpo({ children }: { children: React.ReactNode }) {
  return <div className="w-full px-4 pt-5 pb-10 sm:px-6">{children}</div>;
}

interface DadosConfig {
  configuracoes: Configuracoes;
  formatos: { chave: string; nome: string; extensoes: string[] }[];
}

/** A aparência (todos) e as regras do sistema (quem tem Configurações): empresa, envio de arquivos e vencimento. */
function Geral() {
  const { data: sessao } = useSessao();
  if (!pode(sessao?.usuario, "configuracoes"))
    return (
      <div className="h-full overflow-y-auto">
        <TopoSecao titulo="Sistema e aparência" texto="Como o sistema aparece para você." />
        <Corpo>
          <BlocoAparencia />
        </Corpo>
      </div>
    );
  return <RegrasDoSistema />;
}

/** Os quadrinhos de tema, iguais aos do Conecta (dono, 11/12/2026). */
function BlocoAparencia() {
  return (
    <Bloco titulo="Aparência" texto="Claro, escuro ou igual ao do computador. Vale só neste navegador, e também dá para trocar no menu do seu nome.">
      <EscolhaAparencia largura={132} className="gap-5" />
    </Bloco>
  );
}

function RegrasDoSistema() {
  const qc = useQueryClient();
  const { data: sessao } = useSessao();
  const podeEditar = pode(sessao?.usuario, "configuracoes", "editar");
  const consulta = useQuery({ queryKey: ["configuracoes"], queryFn: () => api<DadosConfig>("/configuracoes") });
  const [form, setForm] = useState<Configuracoes | null>(null);
  useEffect(() => {
    if (consulta.data && !form) setForm(consulta.data.configuracoes);
  }, [consulta.data, form]);

  const salvar = useMutation({
    mutationFn: () => api("/configuracoes", { metodo: "PUT", corpo: form }),
    onSuccess: async () => {
      toast.success("Configuração salva.");
      setForm(null);
      await qc.invalidateQueries({ queryKey: ["configuracoes"] });
      await qc.invalidateQueries({ queryKey: ["sessao"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (consulta.isPending || !form) return <Carregando />;
  const d = consulta.data!;
  const campo = (k: keyof Configuracoes) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => (f ? { ...f, [k]: e.target.value } : f));
  const mudou = JSON.stringify(form) !== JSON.stringify(d.configuracoes);

  return (
    <div className="h-full overflow-y-auto">
      <form
        className="flex w-full flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          salvar.mutate();
        }}
      >
        <TopoSecao
          titulo="Sistema e aparência"
          texto="Aparência, empresa, envio de arquivos e vencimento dos documentos."
          acao={
            podeEditar && (
              <div className="flex gap-2">
                <Button type="button" variant="secondary" disabled={!mudou || salvar.isPending} onClick={() => setForm(d.configuracoes)}>
                  Desfazer
                </Button>
                <Button type="submit" disabled={!mudou || salvar.isPending}>
                  {salvar.isPending && <Spinner data-icon="inline-start" />}
                  Salvar
                </Button>
              </div>
            )
          }
        />

        <Corpo>
          <BlocoAparencia />

          <Bloco titulo="Empresa" texto="Como a empresa aparece para o cliente.">
            <Campo label="Nome da empresa" htmlFor="cf-empresa" required help="Aparece no link e nas mensagens para o cliente.">
              <Input id="cf-empresa" className="max-w-md" value={form.empresa_nome} onChange={campo("empresa_nome")} disabled={!podeEditar} maxLength={80} />
            </Campo>
          </Bloco>

          {/* O link do cliente é gerado sozinho pelo sistema: não há endereço para configurar (dono, 11/12/2026). */}
          <Bloco titulo="Envio de arquivos" texto="Vale para o envio por dentro do sistema e pelo link que o cliente recebe.">
            <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
              <Campo label="Validade do link" htmlFor="cf-validade" help="Depois disso o link expira.">
                <Numero id="cf-validade" unidade="dias" min={1} max={90} value={form.link_validade_dias} onChange={campo("link_validade_dias")} disabled={!podeEditar} />
              </Campo>
              <Campo label="Tamanho máximo por arquivo" htmlFor="cf-tamanho" help="Arquivo maior que isso é recusado.">
                <Numero id="cf-tamanho" unidade="MB" min={1} max={200} value={form.tamanho_maximo_mb} onChange={campo("tamanho_maximo_mb")} disabled={!podeEditar} />
              </Campo>
            </div>
            <Campo label="Formatos aceitos" help="Padrão: PDF, PNG e JPEG.">
              <div className="grid gap-x-6 gap-y-3 pt-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                {d.formatos.map((f) => {
                  const lista = form.formatos_aceitos.split(",").filter(Boolean);
                  const marcado = lista.includes(f.chave);
                  return (
                    <Marcar
                      key={f.chave}
                      checked={marcado}
                      disabled={!podeEditar}
                      onChange={(v) =>
                        setForm((atual) => (atual ? { ...atual, formatos_aceitos: (v ? [...lista, f.chave] : lista.filter((x) => x !== f.chave)).join(",") } : atual))
                      }
                    >
                      <span>
                        {f.nome} <span className="text-xs text-muted-foreground">({f.extensoes.join(", ")})</span>
                      </span>
                    </Marcar>
                  );
                })}
              </div>
            </Campo>
          </Bloco>

          <Bloco titulo="Vencimento dos documentos" texto="Quando o sistema começa a avisar que um documento vai vencer.">
            <Campo label="Avisar antes de vencer" htmlFor="cf-aviso" help='Nesse prazo o documento aparece como "Vence em breve".'>
              <Numero id="cf-aviso" unidade="dias antes" min={0} max={365} value={form.aviso_vencimento_dias} onChange={campo("aviso_vencimento_dias")} disabled={!podeEditar} />
            </Campo>
          </Bloco>

        </Corpo>
      </form>
    </div>
  );
}
