import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PencilIcon, PlusIcon, ShieldCheckIcon, Trash2Icon, UsersIcon } from "lucide-react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EstadoVazio } from "@/components/EstadoVazio";
import { FormField, FormPage, FormSection, YesNo } from "@/components/FormPage";
import { Segmented } from "@/components/Segmented";
import { StatusPill } from "@/components/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePode } from "@/app/sessao";
import { api } from "@/lib/api";
import { plural } from "@/lib/formato";
import type { Modulo, ModuloInfo, Nivel, PerfilAcesso } from "@/lib/tipos";

const NOME_NIVEL: Record<Nivel, string> = { ver: "Ver", editar: "Editar", excluir: "Excluir" };

/** Perfis de acesso: o que cada grupo de pessoas pode ver e mudar no sistema. */
export function PerfisAcessoView() {
  const qc = useQueryClient();
  const podeEditar = usePode("acessos", "editar");
  const podeExcluir = usePode("acessos", "excluir");
  const [form, setForm] = useState<{ perfil: PerfilAcesso | null } | null>(null);
  const [excluir, setExcluir] = useState<PerfilAcesso | null>(null);
  const consulta = useQuery({ queryKey: ["perfis-acesso"], queryFn: () => api<{ perfis: PerfilAcesso[] }>("/perfis-acesso") });
  const modulos = useQuery({ queryKey: ["modulos"], queryFn: () => api<{ modulos: ModuloInfo[] }>("/modulos") });

  const apagar = useMutation({
    mutationFn: (p: PerfilAcesso) => api(`/perfis-acesso/${p.id}`, { metodo: "DELETE" }),
    onSuccess: async () => {
      toast.success("Perfil excluído.");
      await qc.invalidateQueries({ queryKey: ["perfis-acesso"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const nomeModulo = new Map((modulos.data?.modulos ?? []).map((m) => [m.chave, m.nome]));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex w-full shrink-0 flex-wrap items-end gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold tracking-[-0.011em]">Perfis de acesso</h1>
          <p className="text-sm text-muted-foreground">O que cada grupo de pessoas pode ver e mudar. Administradores podem tudo.</p>
        </div>
        {podeEditar && (
          <Button className="ml-auto shrink-0" onClick={() => setForm({ perfil: null })}>
            <PlusIcon data-icon="inline-start" />
            Novo perfil
          </Button>
        )}
      </header>
      {/* Cada perfil é um cartão (dono, 11/12/2026). */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {consulta.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        ) : (consulta.data?.perfis ?? []).length === 0 ? (
          <EstadoVazio compact icon={<ShieldCheckIcon />} title="Nenhum perfil de acesso" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {consulta.data!.perfis.map((p) => (
              <CartaoPerfil
                key={p.id}
                perfil={p}
                nomeModulo={nomeModulo}
                onEditar={podeEditar ? () => setForm({ perfil: p }) : undefined}
                onExcluir={podeExcluir ? () => setExcluir(p) : undefined}
              />
            ))}
          </div>
        )}
      </div>
      {form && modulos.data && <PerfilAcessoForm perfil={form.perfil} modulos={modulos.data.modulos} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={!!excluir}
        onOpenChange={(o) => !o && setExcluir(null)}
        title="Excluir perfil de acesso?"
        description={`"${excluir?.nome}" sai da lista. Só dá para excluir um perfil sem usuários.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={() => excluir && apagar.mutate(excluir)}
      />
    </div>
  );
}

/** Um perfil de acesso: nome, para que serve, as áreas que libera e quantas pessoas usam. */
function CartaoPerfil({
  perfil: p,
  nomeModulo,
  onEditar,
  onExcluir,
}: {
  perfil: PerfilAcesso;
  nomeModulo: Map<Modulo, string>;
  onEditar?: () => void;
  onExcluir?: () => void;
}) {
  const areas = Object.entries(p.permissoes) as [Modulo, Nivel][];
  return (
    <article className="flex min-w-0 flex-col rounded-xl border bg-card shadow-xs">
      <header className="flex items-start gap-3 p-4 pb-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/[0.14] text-primary-ink [&>svg]:size-5">
          <ShieldCheckIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold">{p.nome}</h2>
          <p className="line-clamp-2 text-[13px] leading-5 text-muted-foreground">{p.descricao || "Sem descrição."}</p>
        </div>
        {p.ativo ? <StatusPill tone="concluido">Ativo</StatusPill> : <StatusPill tone="neutro">Inativo</StatusPill>}
      </header>
      <div className="flex-1 border-t px-4 py-3">
        <p className="mb-2 text-xs font-medium text-muted-foreground">{areas.length === 0 ? "Não libera nenhuma área" : `Libera ${plural(areas.length, "área", "áreas")}`}</p>
        <ul className="flex flex-wrap gap-1.5">
          {areas.map(([m, n]) => (
            <li key={m} className="rounded-md bg-muted px-2 py-0.5 text-xs">
              {nomeModulo.get(m) ?? m} <span className="text-muted-foreground">· {NOME_NIVEL[n]}</span>
            </li>
          ))}
        </ul>
      </div>
      <footer className="flex items-center gap-2 border-t px-4 py-2.5">
        <span className="flex-1 text-[13px] text-muted-foreground">
          <UsersIcon aria-hidden className="mr-1.5 inline size-3.5 align-[-2px]" />
          {p.usuarios === 0 ? "Nenhum usuário" : plural(p.usuarios, "usuário", "usuários")}
        </span>
        {onEditar && (
          <Button variant="secondary" size="sm" onClick={onEditar}>
            <PencilIcon data-icon="inline-start" />
            Editar
          </Button>
        )}
        {onExcluir && (
          <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${p.nome}`} title="Excluir" onClick={onExcluir} className="text-muted-foreground hover:text-destructive">
            <Trash2Icon />
          </Button>
        )}
      </footer>
    </article>
  );
}

type Escolha = Nivel | "nenhum";

function PerfilAcessoForm({ perfil, modulos, onClose }: { perfil: PerfilAcesso | null; modulos: ModuloInfo[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [nome, setNome] = useState(perfil?.nome ?? "");
  const [descricao, setDescricao] = useState(perfil?.descricao ?? "");
  const [ativo, setAtivo] = useState(perfil?.ativo ?? true);
  const [permissoes, setPermissoes] = useState<Partial<Record<Modulo, Nivel>>>(perfil?.permissoes ?? {});
  const [erro, setErro] = useState("");
  const salvar = useMutation({
    mutationFn: () => {
      const corpo = { nome, descricao, ativo, permissoes };
      return perfil ? api(`/perfis-acesso/${perfil.id}`, { metodo: "PUT", corpo }) : api("/perfis-acesso", { corpo });
    },
    onSuccess: async () => {
      toast.success(perfil ? "Perfil salvo. Vale no próximo clique de quem usa este perfil." : "Perfil criado.");
      await qc.invalidateQueries({ queryKey: ["perfis-acesso"] });
      await qc.invalidateQueries({ queryKey: ["usuarios"] });
      onClose();
    },
    onError: (e) => setErro((e as Error).message),
  });

  return (
    <FormPage
      title={perfil ? `Editar ${perfil.nome}` : "Novo perfil de acesso"}
      status={perfil ? plural(perfil.usuarios, "usuário usa este perfil", "usuários usam este perfil") : undefined}
      onBack={onClose}
      onSubmit={() => {
        if (!nome.trim()) return setErro("Escreva o nome do perfil.");
        setErro("");
        salvar.mutate();
      }}
      busy={salvar.isPending}
      footerNote={erro && <span className="text-destructive">{erro}</span>}
    >
      <FormSection title="Perfil">
        <FormField label="Nome" htmlFor="pa-nome" required span={2}>
          <Input id="pa-nome" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} />
        </FormField>
        <FormField label="Perfil ativo">
          <YesNo label="Perfil ativo" value={ativo} onChange={setAtivo} />
        </FormField>
        <FormField label="Descrição" htmlFor="pa-desc" span="full">
          <Input id="pa-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={200} placeholder="Opcional" />
        </FormField>
      </FormSection>
      <FormSection title="Libera" bodyClassName="">
        {modulos.map((m) => {
          const valor: Escolha = permissoes[m.chave] ?? "nenhum";
          return (
            <div key={m.chave} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b py-2.5 first:pt-0">
              <div className="min-w-0 flex-1 basis-56">
                <p className="text-sm font-medium">{m.nome}</p>
                <p className="text-xs text-muted-foreground">{m.descricao}</p>
              </div>
              <Segmented<Escolha>
                label={m.nome}
                size="sm"
                value={valor}
                onChange={(v) =>
                  setPermissoes((p) => {
                    const n = { ...p };
                    if (v === "nenhum") delete n[m.chave];
                    else n[m.chave] = v;
                    return n;
                  })
                }
                options={[
                  { value: "nenhum", label: "Sem acesso" },
                  { value: "ver", label: NOME_NIVEL.ver },
                  { value: "editar", label: NOME_NIVEL.editar },
                  { value: "excluir", label: NOME_NIVEL.excluir },
                ]}
              />
            </div>
          );
        })}
        <p className="pt-3 text-xs text-muted-foreground">Ver: só olha. Editar: cadastra e muda. Excluir: também apaga. Cada nível inclui o anterior. Quem não é administrador só enxerga os dados das próprias operações.</p>
      </FormSection>
    </FormPage>
  );
}
