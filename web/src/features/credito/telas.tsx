import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BanknoteIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, HandCoinsIcon, PencilIcon, ShieldCheckIcon, Trash2Icon, Undo2Icon, XIcon,
} from "lucide-react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Escolha } from "@/components/Escolha";
import { FormField, FormPage, FormSection } from "@/components/FormPage";
import { MoneyCell, type ReportColumn } from "@/components/ReportTable";
import { StatusPill, type StatusTone } from "@/components/StatusPill";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePode, useUsuario } from "@/app/sessao";
import { api } from "@/lib/api";
import { dataBR, dinheiro, hojeISO, nomeMes } from "@/lib/formato";
import { TelaLista } from "./TelaLista";
import {
  NOME_SITUACAO, PRODUTOS, deCentavos, mesAtual, paraCentavos, pct, useAnalises, useComissoes, useCompliance, useGarantias, useMetas, useOpcoes,
  usePropostas, type Analise, type Comissao, type EstadoItem, type Garantia, type LinhaCompliance, type Meta, type Proposta,
} from "./dados";

export const TOM: Record<string, StatusTone> = {
  "Em análise": "andamento", Aprovada: "concluido", Recusada: "negativo", Contraproposta: "aguardando", Rascunho: "neutro", Liberada: "concluido", Cancelada: "neutro",
  Baixo: "concluido", Médio: "aguardando", Alto: "negativo",
  Vigente: "concluido", "Vence em breve": "aguardando", Vencida: "negativo", "Em avaliação": "andamento",
  "A receber": "aguardando", "A repassar": "andamento", Concluída: "concluido",
  Regular: "concluido", Pendente: "aguardando", Irregular: "negativo", "Sem conferência": "neutro",
  Ok: "concluido", Falta: "negativo", Atenção: "aguardando",
};
export const Pill = ({ t }: { t: string }) => <StatusPill tone={TOM[t] ?? "neutro"}>{t}</StatusPill>;
const Din = ({ v }: { v: number | null | undefined }) => <MoneyCell text={v === null || v === undefined ? "—" : dinheiro(v)} />;
const dinheiroCol = <T,>(id: string, header: string, f: (r: T) => number | null | undefined, extra: Partial<ReportColumn<T>> = {}): ReportColumn<T> => ({ id, header, width: "9rem", type: "money", cell: (r) => <Din v={f(r)} />, ...extra });
const soma = <T,>(l: T[], f: (r: T) => number | null | undefined) => l.reduce((t, r) => t + (f(r) ?? 0), 0);

/** Salvar: chama a API, avisa e recarrega o crédito (e as comissões). */
function useSalvar<V>(fn: (v: V) => Promise<unknown>, ok: string, depois?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      toast.success(ok);
      depois?.();
      await Promise.all([qc.invalidateQueries({ queryKey: ["credito"] }), qc.invalidateQueries({ queryKey: ["comissoes"] })]);
    },
    onError: (e) => toast.error((e as Error).message),
  });
}

/** O estado de um formulário de texto (os campos como o usuário digita). */
function useCampos<C extends Record<string, string>>(inicial: C) {
  const [d, setD] = useState(inicial);
  const set = (k: keyof C, v: string) => setD((x) => ({ ...x, [k]: v }));
  const campo = (k: keyof C) => ({ value: d[k], onChange: (e: { target: { value: string } }) => set(k, e.target.value) });
  return { d, set, campo };
}

const dinheiroAttrs = { inputMode: "decimal" as const, placeholder: "0,00" };
const numeroTexto = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v).replace(".", ","));

// --- Propostas ----------------------------------------------------------------------------------------------

export function PropostasView() {
  const { data = [], isLoading } = usePropostas();
  const editar = usePode("credito", "editar");
  const excluir = usePode("credito", "excluir");
  const [form, setForm] = useState<{ p: Proposta | null } | null>(null);
  const [resposta, setResposta] = useState<Proposta | null>(null);
  const [liberar, setLiberar] = useState<Proposta | null>(null);
  const [cancelar, setCancelar] = useState<Proposta | null>(null);
  const [apagar, setApagar] = useState<Proposta | null>(null);
  const cancelando = useSalvar((p: Proposta) => api(`/credito/propostas/${p.id}/cancelar`, { corpo: {} }), "Proposta cancelada.");
  const apagando = useSalvar((p: Proposta) => api(`/credito/propostas/${p.id}`, { metodo: "DELETE" }), "Proposta excluída.");
  const nome = (p: Proposta) => NOME_SITUACAO[p.situacao];
  const aberta = (p: Proposta) => !["liberada", "cancelada", "recusada"].includes(p.situacao);

  return (
    <TelaLista
      migalhas={[{ label: "Operações", caminho: "/operacoes" }, { label: "Propostas" }]}
      rotulo="Propostas"
      carregando={isLoading}
      abrir={(l) => `/operacoes/${l.operacao_id}`}
      linhas={data}
      chave={(l) => l.id}
      situacao={nome}
      textoBusca={(l) => `${l.codigo} ${l.cliente_nome} ${l.operacao_nome} ${l.parceiro_nome} ${l.produto} ${l.consultor_nome}`}
      adicionar={editar ? { label: "Adicionar proposta", run: () => setForm({ p: null }) } : undefined}
      colunas={[
        { id: "c", header: "Código", width: "6.5rem", cell: (l) => l.codigo },
        { id: "cl", header: "Cliente", primary: true, cell: (l) => <span className="font-medium">{l.cliente_nome}</span> },
        { id: "p", header: "Produto", width: "11rem", hideBelow: "lg", cell: (l) => l.produto },
        { id: "b", header: "Parceiro", width: "9rem", cell: (l) => l.parceiro_nome },
        dinheiroCol("v", "Valor", (l: Proposta) => l.valor_liberado_centavos ?? l.valor_centavos),
        { id: "t", header: "Taxa a.m.", width: "6rem", type: "number", cell: (l) => pct(l.taxa_mensal) },
        { id: "pz", header: "Prazo", width: "5.5rem", type: "number", hideBelow: "xl", cell: (l) => (l.prazo_meses ? `${l.prazo_meses}x` : "—") },
        { id: "e", header: "Enviada em", width: "7rem", type: "date", hideBelow: "xl", cell: (l) => dataBR(l.enviada_em) },
        { id: "co", header: "Consultor", width: "9rem", hideBelow: "2xl", cell: (l) => l.consultor_nome },
        { id: "s", header: "Situação", width: "9rem", cell: (l) => <Pill t={nome(l)} /> },
      ]}
      barra={[
        { id: "an", label: "Em análise", value: dinheiro(soma(data.filter((p) => p.situacao === "enviada" || p.situacao === "contraproposta"), (p) => p.valor_centavos)) },
        { id: "li", label: "Liberado", value: dinheiro(soma(data.filter((p) => p.situacao === "liberada"), (p) => p.valor_liberado_centavos)) },
      ]}
      acoes={[
        editar && { id: "resp", label: "Registrar resposta", icon: CheckIcon, main: true, vale: aberta, run: ([p]) => setResposta(p) },
        editar && { id: "lib", label: "Marcar liberada", icon: BanknoteIcon, vale: (p) => p.situacao === "aprovada" || p.situacao === "contraproposta" || p.situacao === "enviada", run: ([p]) => setLiberar(p) },
        editar && { id: "ed", label: "Editar", icon: PencilIcon, vale: (p) => p.situacao !== "liberada", run: ([p]) => setForm({ p }) },
        editar && { id: "can", label: "Cancelar proposta", icon: XIcon, vale: aberta, run: ([p]) => setCancelar(p) },
        excluir && { id: "del", label: "Excluir", icon: Trash2Icon, destructive: true, run: ([p]) => setApagar(p) },
      ]}
    >
      {form && <PropostaForm proposta={form.p} onClose={() => setForm(null)} />}
      {resposta && <RespostaForm proposta={resposta} onClose={() => setResposta(null)} />}
      {liberar && <LiberarForm proposta={liberar} onClose={() => setLiberar(null)} />}
      <ConfirmDialog
        open={!!cancelar}
        onOpenChange={(v) => !v && setCancelar(null)}
        title="Cancelar a proposta?"
        description={cancelar ? `${cancelar.codigo} · ${cancelar.cliente_nome} · ${cancelar.parceiro_nome}. Ela fica na lista como cancelada.` : ""}
        confirmLabel="Cancelar proposta"
        onConfirm={() => cancelar && cancelando.mutate(cancelar)}
      />
      <ConfirmDialog
        open={!!apagar}
        onOpenChange={(v) => !v && setApagar(null)}
        title="Excluir a proposta?"
        description={apagar ? `${apagar.codigo} · ${apagar.cliente_nome}. ${apagar.situacao === "liberada" ? "A comissão dela também sai. " : ""}Não dá para desfazer.` : ""}
        confirmLabel="Excluir"
        destructive
        onConfirm={() => apagar && apagando.mutate(apagar)}
      />
    </TelaLista>
  );
}

/** Nova proposta (ou editar): a operação, o parceiro e as condições. Também abre na tela da operação. */
export function PropostaForm({ proposta: p, operacaoId, onClose }: { proposta: Proposta | null; operacaoId?: number; onClose: () => void }) {
  const { data: op } = useOpcoes();
  const { d, set, campo } = useCampos({
    operacao_id: p ? String(p.operacao_id) : operacaoId ? String(operacaoId) : "",
    parceiro_id: p?.parceiro_id ? String(p.parceiro_id) : "",
    produto: p?.produto ?? "",
    valor: deCentavos(p?.valor_centavos),
    prazo_meses: p?.prazo_meses ? String(p.prazo_meses) : "",
    taxa_mensal: numeroTexto(p?.taxa_mensal || null),
    garantia: p?.garantia ?? "",
    comissao_pct: numeroTexto(p?.comissao_pct ?? null),
    enviada_em: p?.enviada_em ?? hojeISO(),
    observacao: p?.observacao ?? "",
  });
  const [erro, setErro] = useState("");
  const salvar = useSalvar(
    () => {
      const corpo = { ...d, valor_centavos: paraCentavos(d.valor) };
      return p ? api(`/credito/propostas/${p.id}`, { metodo: "PUT", corpo }) : api("/credito/propostas", { corpo });
    },
    p ? "Proposta salva." : "Proposta registrada.",
    onClose,
  );
  const operacoes = (op?.operacoes ?? []).filter((o) => o.situacao === "ativa" || String(o.id) === d.operacao_id);
  const escolherParceiro = (v: string) => {
    set("parceiro_id", v);
    const parc = op?.parceiros.find((x) => String(x.id) === v);
    if (parc && !d.comissao_pct) set("comissao_pct", numeroTexto(parc.comissao_padrao));
  };
  const produto = PRODUTOS.find((x) => x.nome === d.produto);

  return (
    <FormPage
      title={p ? `Editar ${p.codigo}` : "Nova proposta"}
      onBack={onClose}
      busy={salvar.isPending}
      footerNote={erro && <span className="text-destructive">{erro}</span>}
      onSubmit={() => {
        if (!d.operacao_id) return setErro("Escolha a operação.");
        if (!d.parceiro_id) return setErro("Escolha o parceiro.");
        if (!(paraCentavos(d.valor) > 0)) return setErro("Informe o valor.");
        setErro("");
        salvar.mutate(undefined);
      }}
    >
      <FormSection title="Operação" columns={2}>
        <FormField label="Operação" required span="full">
          <Escolha
            value={d.operacao_id}
            onChange={(v) => set("operacao_id", v)}
            placeholder={op && !operacoes.length ? "Nenhuma operação ativa" : "Escolha a operação"}
            options={operacoes.map((o) => ({ value: String(o.id), label: `${o.codigo} · ${o.cliente_nome} · ${o.nome}` }))}
          />
        </FormField>
        <FormField label="Parceiro" required help={op && !op.parceiros.length ? "Cadastre em Cadastros › Parceiros." : undefined}>
          <Escolha value={d.parceiro_id} onChange={escolherParceiro} placeholder="Escolha o parceiro" options={(op?.parceiros ?? []).map((x) => ({ value: String(x.id), label: x.nome }))} />
        </FormField>
        <FormField label="Produto" htmlFor="pr-produto" help={produto ? `Mercado: ${pct(produto.taxaMin)} a ${pct(produto.taxaMax)} a.m.` : undefined}>
          <Input id="pr-produto" list="pr-produtos" {...campo("produto")} placeholder="Ex.: Capital de giro" />
          <datalist id="pr-produtos">
            {PRODUTOS.map((x) => <option key={x.nome} value={x.nome} />)}
          </datalist>
        </FormField>
      </FormSection>
      <FormSection title="Condições" columns={2}>
        <FormField label="Valor (R$)" htmlFor="pr-valor" required>
          <Input id="pr-valor" {...dinheiroAttrs} {...campo("valor")} />
        </FormField>
        <FormField label="Prazo (meses)" htmlFor="pr-prazo">
          <Input id="pr-prazo" inputMode="numeric" {...campo("prazo_meses")} />
        </FormField>
        <FormField label="Taxa a.m. (%)" htmlFor="pr-taxa">
          <Input id="pr-taxa" inputMode="decimal" {...campo("taxa_mensal")} />
        </FormField>
        <FormField label="Garantia">
          <Escolha value={d.garantia} onChange={(v) => set("garantia", v)} vazio="Sem garantia" options={(op?.tipos_garantia ?? []).map((t) => ({ value: t, label: t }))} />
        </FormField>
        <FormField label="Comissão do parceiro (%)" htmlFor="pr-com" help="Sobre o valor liberado. Vem do cadastro do parceiro.">
          <Input id="pr-com" inputMode="decimal" {...campo("comissao_pct")} />
        </FormField>
        <FormField label="Enviada em" htmlFor="pr-env">
          <Input id="pr-env" type="date" {...campo("enviada_em")} />
        </FormField>
      </FormSection>
      <FormSection title="Observação" columns={1}>
        <FormField label="Observação" htmlFor="pr-obs" span="full">
          <Textarea id="pr-obs" {...campo("observacao")} placeholder="Opcional" />
        </FormField>
      </FormSection>
    </FormPage>
  );
}

function RespostaForm({ proposta: p, onClose }: { proposta: Proposta; onClose: () => void }) {
  const { d, set, campo } = useCampos({ situacao: p.situacao === "enviada" || p.situacao === "rascunho" ? "aprovada" : p.situacao, valor: deCentavos(p.valor_centavos), taxa_mensal: numeroTexto(p.taxa_mensal), prazo_meses: String(p.prazo_meses || "") });
  const salvar = useSalvar(
    () => api(`/credito/propostas/${p.id}/resposta`, { corpo: { situacao: d.situacao, valor_centavos: paraCentavos(d.valor), taxa_mensal: d.taxa_mensal, prazo_meses: d.prazo_meses } }),
    "Resposta registrada.",
    onClose,
  );
  return (
    <FormPage title={`Resposta do parceiro · ${p.codigo}`} largura={576} onBack={onClose} busy={salvar.isPending} onSubmit={() => salvar.mutate(undefined)}>
      <FormSection title={`${p.cliente_nome} · ${p.parceiro_nome}`} columns={2}>
        <FormField label="Resposta" required span="full">
          <Escolha value={d.situacao} onChange={(v) => set("situacao", v)} options={[{ value: "aprovada", label: "Aprovada" }, { value: "contraproposta", label: "Contraproposta" }, { value: "recusada", label: "Recusada" }]} />
        </FormField>
        {d.situacao !== "recusada" && (
          <>
            <FormField label="Valor aprovado (R$)" htmlFor="rs-valor">
              <Input id="rs-valor" {...dinheiroAttrs} {...campo("valor")} />
            </FormField>
            <FormField label="Taxa a.m. (%)" htmlFor="rs-taxa">
              <Input id="rs-taxa" inputMode="decimal" {...campo("taxa_mensal")} />
            </FormField>
            <FormField label="Prazo (meses)" htmlFor="rs-prazo">
              <Input id="rs-prazo" inputMode="numeric" {...campo("prazo_meses")} />
            </FormField>
          </>
        )}
      </FormSection>
    </FormPage>
  );
}

function LiberarForm({ proposta: p, onClose }: { proposta: Proposta; onClose: () => void }) {
  const { d, campo } = useCampos({ valor: deCentavos(p.valor_centavos), liberada_em: hojeISO(), comissao_pct: numeroTexto(p.comissao_pct), previsao: "" });
  const valor = paraCentavos(d.valor);
  const comissao = Math.round((valor * Number(d.comissao_pct.replace(",", ".") || 0)) / 100);
  const salvar = useSalvar(
    () => api(`/credito/propostas/${p.id}/liberar`, { corpo: { valor_liberado_centavos: valor, liberada_em: d.liberada_em, comissao_pct: d.comissao_pct, previsao: d.previsao } }),
    "Crédito liberado. A comissão está em Financeiro › Comissões.",
    onClose,
  );
  return (
    <FormPage
      title={`Marcar liberada · ${p.codigo}`}
      largura={576}
      onBack={onClose}
      busy={salvar.isPending}
      submitLabel="Marcar liberada"
      footerNote={`Comissão: ${dinheiro(comissao)}`}
      onSubmit={() => (valor > 0 ? salvar.mutate(undefined) : toast.error("Informe o valor liberado."))}
    >
      <FormSection title={`${p.cliente_nome} · ${p.parceiro_nome}`} columns={2}>
        <FormField label="Valor liberado (R$)" htmlFor="lb-valor" required>
          <Input id="lb-valor" {...dinheiroAttrs} {...campo("valor")} />
        </FormField>
        <FormField label="Liberado em" htmlFor="lb-data">
          <Input id="lb-data" type="date" {...campo("liberada_em")} />
        </FormField>
        <FormField label="Comissão do parceiro (%)" htmlFor="lb-com">
          <Input id="lb-com" inputMode="decimal" {...campo("comissao_pct")} />
        </FormField>
        <FormField label="Previsão de recebimento" htmlFor="lb-prev">
          <Input id="lb-prev" type="date" {...campo("previsao")} />
        </FormField>
      </FormSection>
    </FormPage>
  );
}

// --- Análise de crédito ---------------------------------------------------------------------------------------

export function AnaliseCreditoView() {
  const { data = [], isLoading } = useAnalises();
  const editar = usePode("credito", "editar");
  const excluir = usePode("credito", "excluir");
  const [form, setForm] = useState<{ a: Analise | null; novaDe?: Analise } | null>(null);
  const [apagar, setApagar] = useState<Analise | null>(null);
  const apagando = useSalvar((a: Analise) => api(`/credito/analises/${a.id}`, { metodo: "DELETE" }), "Análise excluída.");
  // A mais recente de cada cliente.
  const linhas = data.filter((a, i) => data.findIndex((x) => x.cliente_id === a.cliente_id) === i);
  const vencida = (a: Analise) => !!a.valida_ate && a.valida_ate < hojeISO();

  return (
    <TelaLista
      migalhas={[{ label: "Operações", caminho: "/operacoes" }, { label: "Análise de crédito" }]}
      rotulo="Análise de crédito"
      carregando={isLoading}
      abrir={(l) => `/clientes/${l.cliente_id}`}
      linhas={linhas}
      chave={(l) => l.id}
      situacao={(l) => l.risco}
      textoBusca={(l) => `${l.codigo} ${l.cliente_nome} ${l.risco} ${l.restricoes} ${l.parecer}`}
      adicionar={editar ? { label: "Adicionar análise", run: () => setForm({ a: null }) } : undefined}
      colunas={[
        { id: "cl", header: "Cliente", primary: true, cell: (l) => <span className="font-medium">{l.cliente_nome}</span> },
        dinheiroCol("f", "Faturamento anual", (l: Analise) => l.faturamento_centavos),
        { id: "e", header: "Endividamento", width: "8rem", type: "number", cell: (l) => pct(l.endividamento) },
        { id: "sc", header: "Score", width: "5rem", type: "number", cell: (l) => l.score ?? "—" },
        { id: "re", header: "Restrições", width: "11rem", hideBelow: "lg", cell: (l) => l.restricoes },
        dinheiroCol("li", "Limite sugerido", (l: Analise) => l.limite_centavos),
        { id: "va", header: "Válida até", width: "7rem", type: "date", hideBelow: "xl", cell: (l) => <span className={vencida(l) ? "text-destructive" : undefined}>{dataBR(l.valida_ate)}</span> },
        { id: "ri", header: "Risco", width: "6rem", cell: (l) => <Pill t={l.risco} /> },
      ]}
      acoes={[
        editar && { id: "ed", label: "Editar análise", icon: PencilIcon, main: true, run: ([a]) => setForm({ a }) },
        editar && { id: "nova", label: "Nova consulta", icon: CheckIcon, run: ([a]) => setForm({ a: null, novaDe: a }) },
        excluir && { id: "del", label: "Excluir", icon: Trash2Icon, destructive: true, run: ([a]) => setApagar(a) },
      ]}
    >
      {form && <AnaliseForm analise={form.a} base={form.novaDe} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={!!apagar}
        onOpenChange={(v) => !v && setApagar(null)}
        title="Excluir a análise?"
        description={apagar ? `${apagar.codigo} · ${apagar.cliente_nome}. Não dá para desfazer.` : ""}
        confirmLabel="Excluir"
        destructive
        onConfirm={() => apagar && apagando.mutate(apagar)}
      />
    </TelaLista>
  );
}

function AnaliseForm({ analise: a, base, onClose }: { analise: Analise | null; base?: Analise; onClose: () => void }) {
  const { data: op } = useOpcoes();
  const b = a ?? base;
  const { d, set, campo } = useCampos({
    cliente_id: b ? String(b.cliente_id) : "",
    faturamento: deCentavos(b?.faturamento_centavos),
    divida: deCentavos(b?.divida_centavos),
    lucro: deCentavos(b?.lucro_centavos),
    capacidade: deCentavos(b?.capacidade_centavos),
    score: a?.score != null ? String(a.score) : "",
    restricoes: a?.restricoes ?? "Nenhuma",
    consultado_em: a?.consultado_em ?? hojeISO(),
    valida_ate: a?.valida_ate ?? "",
    risco: b?.risco ?? "Médio",
    limite: deCentavos(b?.limite_centavos),
    parecer: a?.parecer ?? "",
  });
  const salvar = useSalvar(
    () => {
      const corpo = {
        ...d,
        faturamento_centavos: paraCentavos(d.faturamento),
        divida_centavos: paraCentavos(d.divida),
        lucro_centavos: paraCentavos(d.lucro),
        capacidade_centavos: paraCentavos(d.capacidade),
        limite_centavos: paraCentavos(d.limite),
      };
      return a ? api(`/credito/analises/${a.id}`, { metodo: "PUT", corpo }) : api("/credito/analises", { corpo });
    },
    a ? "Análise salva." : "Análise registrada.",
    onClose,
  );
  return (
    <FormPage
      title={a ? `Editar ${a.codigo}` : "Nova análise de crédito"}
      onBack={onClose}
      busy={salvar.isPending}
      onSubmit={() => (d.cliente_id ? salvar.mutate(undefined) : toast.error("Escolha o cliente."))}
    >
      <FormSection title="Cliente" columns={2}>
        <FormField label="Cliente" required span="full">
          <Escolha value={d.cliente_id} onChange={(v) => set("cliente_id", v)} placeholder="Escolha o cliente" options={(op?.clientes ?? []).map((c) => ({ value: String(c.id), label: c.nome }))} />
        </FormField>
      </FormSection>
      <FormSection title="Financeiro" columns={2}>
        <FormField label="Faturamento anual (R$)" htmlFor="an-fat"><Input id="an-fat" {...dinheiroAttrs} {...campo("faturamento")} /></FormField>
        <FormField label="Dívida total (R$)" htmlFor="an-div"><Input id="an-div" {...dinheiroAttrs} {...campo("divida")} /></FormField>
        <FormField label="Lucro líquido (R$)" htmlFor="an-luc"><Input id="an-luc" {...dinheiroAttrs} {...campo("lucro")} /></FormField>
        <FormField label="Capacidade mensal de pagamento (R$)" htmlFor="an-cap"><Input id="an-cap" {...dinheiroAttrs} {...campo("capacidade")} /></FormField>
      </FormSection>
      <FormSection title="Consultas" columns={2}>
        <FormField label="Score (0 a 1000)" htmlFor="an-sc"><Input id="an-sc" inputMode="numeric" {...campo("score")} /></FormField>
        <FormField label="Restrições" htmlFor="an-re">
          <Input id="an-re" list="an-restricoes" {...campo("restricoes")} />
          <datalist id="an-restricoes">
            {["Nenhuma", "Protesto", "Pefin", "Refin", "Ação judicial", "Cheque sem fundo"].map((r) => <option key={r} value={r} />)}
          </datalist>
        </FormField>
        <FormField label="Data da consulta" htmlFor="an-dt"><Input id="an-dt" type="date" {...campo("consultado_em")} /></FormField>
        <FormField label="Válida até" htmlFor="an-va"><Input id="an-va" type="date" {...campo("valida_ate")} /></FormField>
      </FormSection>
      <FormSection title="Parecer" columns={2}>
        <FormField label="Risco">
          <Escolha value={d.risco} onChange={(v) => set("risco", v)} options={["Baixo", "Médio", "Alto"].map((r) => ({ value: r, label: r }))} />
        </FormField>
        <FormField label="Limite sugerido (R$)" htmlFor="an-lim"><Input id="an-lim" {...dinheiroAttrs} {...campo("limite")} /></FormField>
        <FormField label="Parecer" htmlFor="an-par" span="full"><Textarea id="an-par" {...campo("parecer")} placeholder="Opcional" /></FormField>
      </FormSection>
    </FormPage>
  );
}

// --- Garantias ------------------------------------------------------------------------------------------------

export function GarantiasView() {
  const { data, isLoading } = useGarantias();
  const linhas = data?.garantias ?? [];
  const editar = usePode("credito", "editar");
  const excluir = usePode("credito", "excluir");
  const [form, setForm] = useState<{ g: Garantia | null } | null>(null);
  const [apagar, setApagar] = useState<Garantia | null>(null);
  const apagando = useSalvar((g: Garantia) => api(`/credito/garantias/${g.id}`, { metodo: "DELETE" }), "Garantia excluída.");

  return (
    <TelaLista
      migalhas={[{ label: "Operações", caminho: "/operacoes" }, { label: "Garantias" }]}
      rotulo="Garantias"
      carregando={isLoading}
      abrir={(l) => (l.operacao_id ? `/operacoes/${l.operacao_id}` : `/clientes/${l.cliente_id}`)}
      linhas={linhas}
      chave={(l) => l.id}
      situacao={(l) => l.situacao_exibida}
      textoBusca={(l) => `${l.codigo} ${l.cliente_nome} ${l.tipo} ${l.descricao} ${l.operacao_nome ?? ""}`}
      adicionar={editar ? { label: "Adicionar garantia", run: () => setForm({ g: null }) } : undefined}
      colunas={[
        { id: "c", header: "Código", width: "6.5rem", cell: (l) => l.codigo },
        { id: "cl", header: "Cliente", width: "14rem", cell: (l) => <span className="font-medium">{l.cliente_nome}</span> },
        { id: "t", header: "Tipo", width: "8rem", cell: (l) => l.tipo },
        { id: "d", header: "Descrição", primary: true, cell: (l) => l.descricao },
        dinheiroCol("v", "Valor avaliado", (l: Garantia) => l.valor_centavos),
        { id: "ve", header: "Laudo vence", width: "7rem", type: "date", cell: (l) => dataBR(l.laudo_vence) },
        { id: "s", header: "Situação", width: "9rem", cell: (l) => <Pill t={l.situacao_exibida} /> },
      ]}
      barra={[{ id: "vg", label: "Vigentes", value: dinheiro(soma(linhas.filter((g) => g.situacao === "Vigente"), (g) => g.valor_centavos)) }]}
      acoes={[
        editar && { id: "ed", label: "Editar garantia", icon: PencilIcon, main: true, run: ([g]) => setForm({ g }) },
        excluir && { id: "del", label: "Excluir", icon: Trash2Icon, destructive: true, run: ([g]) => setApagar(g) },
      ]}
    >
      {form && <GarantiaForm garantia={form.g} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={!!apagar}
        onOpenChange={(v) => !v && setApagar(null)}
        title="Excluir a garantia?"
        description={apagar ? `${apagar.codigo} · ${apagar.descricao}. Não dá para desfazer.` : ""}
        confirmLabel="Excluir"
        destructive
        onConfirm={() => apagar && apagando.mutate(apagar)}
      />
    </TelaLista>
  );
}

function GarantiaForm({ garantia: g, onClose }: { garantia: Garantia | null; onClose: () => void }) {
  const { data: op } = useOpcoes();
  const { d, set, campo } = useCampos({
    cliente_id: g ? String(g.cliente_id) : "",
    operacao_id: g?.operacao_id ? String(g.operacao_id) : "",
    tipo: g?.tipo ?? "Imóvel",
    descricao: g?.descricao ?? "",
    valor: deCentavos(g?.valor_centavos),
    laudo_vence: g?.laudo_vence ?? "",
    situacao: g?.situacao ?? "Em avaliação",
    observacao: g?.observacao ?? "",
  });
  const salvar = useSalvar(
    () => {
      const corpo = { ...d, valor_centavos: paraCentavos(d.valor) };
      return g ? api(`/credito/garantias/${g.id}`, { metodo: "PUT", corpo }) : api("/credito/garantias", { corpo });
    },
    g ? "Garantia salva." : "Garantia cadastrada.",
    onClose,
  );
  const operacoes = (op?.operacoes ?? []).filter((o) => String(o.cliente_id) === d.cliente_id);
  return (
    <FormPage
      title={g ? `Editar ${g.codigo}` : "Nova garantia"}
      onBack={onClose}
      busy={salvar.isPending}
      onSubmit={() => (!d.cliente_id ? toast.error("Escolha o cliente.") : !d.descricao.trim() ? toast.error("Descreva a garantia.") : salvar.mutate(undefined))}
    >
      <FormSection title="Garantia" columns={2}>
        <FormField label="Cliente" required>
          <Escolha value={d.cliente_id} onChange={(v) => { set("cliente_id", v); set("operacao_id", ""); }} placeholder="Escolha o cliente" options={(op?.clientes ?? []).map((c) => ({ value: String(c.id), label: c.nome }))} />
        </FormField>
        <FormField label="Operação">
          <Escolha value={d.operacao_id} onChange={(v) => set("operacao_id", v)} vazio="Nenhuma (do cliente)" disabled={!d.cliente_id} options={operacoes.map((o) => ({ value: String(o.id), label: `${o.codigo} · ${o.nome}` }))} />
        </FormField>
        <FormField label="Tipo" required>
          <Escolha value={d.tipo} onChange={(v) => set("tipo", v)} options={(op?.tipos_garantia ?? []).map((t) => ({ value: t, label: t }))} />
        </FormField>
        <FormField label="Situação">
          <Escolha value={d.situacao} onChange={(v) => set("situacao", v)} options={["Em avaliação", "Vigente", "Liberada"].map((t) => ({ value: t, label: t }))} />
        </FormField>
        <FormField label="Descrição" htmlFor="ga-desc" required span="full"><Input id="ga-desc" {...campo("descricao")} placeholder="Ex.: Galpão na Rua X, matrícula 1234" /></FormField>
        <FormField label="Valor avaliado (R$)" htmlFor="ga-val"><Input id="ga-val" {...dinheiroAttrs} {...campo("valor")} /></FormField>
        <FormField label="Laudo vence em" htmlFor="ga-ven"><Input id="ga-ven" type="date" {...campo("laudo_vence")} /></FormField>
        <FormField label="Observação" htmlFor="ga-obs" span="full"><Textarea id="ga-obs" {...campo("observacao")} placeholder="Opcional" /></FormField>
      </FormSection>
    </FormPage>
  );
}

// --- Compliance --------------------------------------------------------------------------------------------------

const ITENS: { k: "kyc" | "listas" | "lgpd" | "scr"; label: string }[] = [
  { k: "kyc", label: "Cadastro (KYC)" },
  { k: "listas", label: "PEP e listas" },
  { k: "lgpd", label: "Consentimento LGPD" },
  { k: "scr", label: "Autorização SCR" },
];

export function ComplianceView() {
  const { data = [], isLoading } = useCompliance();
  const editar = usePode("compliance", "editar");
  const [revisar, setRevisar] = useState<LinhaCompliance | null>(null);
  return (
    <TelaLista
      migalhas={[{ label: "Operações", caminho: "/operacoes" }, { label: "Compliance" }]}
      rotulo="Compliance"
      carregando={isLoading}
      abrir={(l) => `/clientes/${l.cliente_id}`}
      linhas={data}
      chave={(l) => l.cliente_id}
      situacao={(l) => l.situacao}
      textoBusca={(l) => `${l.cliente_nome} ${l.observacao}`}
      colunas={[
        { id: "cl", header: "Cliente", primary: true, cell: (l) => <span className="font-medium">{l.cliente_nome}</span> },
        ...ITENS.map((i): ReportColumn<LinhaCompliance> => ({ id: i.k, header: i.label, width: i.k === "lgpd" ? "10rem" : "8.5rem", cell: (l) => <Pill t={l[i.k]} /> })),
        { id: "va", header: "Revisar em", width: "7rem", type: "date", cell: (l) => <span className={l.revisar_em && l.revisar_em < hojeISO() ? "text-destructive" : undefined}>{dataBR(l.revisar_em)}</span> },
        { id: "s", header: "Situação", width: "8.5rem", cell: (l) => <Pill t={l.situacao} /> },
      ]}
      acoes={[editar && { id: "rev", label: "Registrar revisão", icon: ShieldCheckIcon, main: true, run: ([l]) => setRevisar(l) }]}
    >
      {revisar && <ComplianceForm linha={revisar} onClose={() => setRevisar(null)} />}
    </TelaLista>
  );
}

function ComplianceForm({ linha: l, onClose }: { linha: LinhaCompliance; onClose: () => void }) {
  const umAno = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10);
  const { d, set, campo } = useCampos({ kyc: l.kyc, listas: l.listas, lgpd: l.lgpd, scr: l.scr, revisar_em: l.revisar_em ?? umAno, observacao: l.observacao });
  const salvar = useSalvar(() => api(`/credito/compliance/${l.cliente_id}`, { metodo: "PUT", corpo: d }), "Compliance revisado.", onClose);
  return (
    <FormPage title={`Compliance · ${l.cliente_nome}`} largura={576} onBack={onClose} busy={salvar.isPending} onSubmit={() => salvar.mutate(undefined)}
      footerNote={l.atualizado_em ? `Última revisão: ${dataBR(l.atualizado_em)} por ${l.atualizado_por}` : undefined}>
      <FormSection title="Conferências" columns={2}>
        {ITENS.map((i) => (
          <FormField key={i.k} label={i.label}>
            <Escolha value={d[i.k]} onChange={(v) => set(i.k, v as EstadoItem)} options={["Ok", "Atenção", "Falta"].map((x) => ({ value: x, label: x }))} />
          </FormField>
        ))}
        <FormField label="Revisar em" htmlFor="co-rev"><Input id="co-rev" type="date" {...campo("revisar_em")} /></FormField>
        <FormField label="Observação" htmlFor="co-obs" span="full"><Textarea id="co-obs" {...campo("observacao")} placeholder="Opcional" /></FormField>
      </FormSection>
    </FormPage>
  );
}

// --- Comissões ---------------------------------------------------------------------------------------------------

export function ComissoesView() {
  const { data = [], isLoading } = useComissoes();
  const admin = useUsuario().admin;
  const [editar, setEditar] = useState<Comissao | null>(null);
  const marcar = useSalvar(
    ({ qual, ids, desfazer }: { qual: "recebida" | "repassada"; ids: number[]; desfazer?: boolean }) => api(`/comissoes/${qual}`, { corpo: { ids, desfazer } }),
    "Comissões atualizadas.",
  );
  return (
    <TelaLista
      migalhas={[{ label: "Financeiro", caminho: "/financeiro" }, { label: "Comissões" }]}
      rotulo="Comissões"
      carregando={isLoading}
      abrir={(l) => `/operacoes/${l.operacao_id}`}
      linhas={data}
      chave={(l) => l.id}
      situacao={(l) => l.situacao}
      textoBusca={(l) => `${l.codigo} ${l.proposta_codigo} ${l.cliente_nome} ${l.parceiro_nome} ${l.consultor_nome}`}
      vazio={<p className="p-6 text-center text-sm text-muted-foreground">A comissão aparece aqui quando uma proposta é marcada como liberada (Operações › Propostas).</p>}
      colunas={[
        { id: "c", header: "Proposta", width: "7rem", cell: (l) => l.proposta_codigo },
        { id: "cl", header: "Cliente", primary: true, cell: (l) => <span className="font-medium">{l.cliente_nome}</span> },
        { id: "b", header: "Parceiro", width: "8rem", hideBelow: "lg", cell: (l) => l.parceiro_nome },
        { id: "co", header: "Consultor", width: "9rem", cell: (l) => l.consultor_nome || "—" },
        dinheiroCol("li", "Liberado", (l: Comissao) => l.base_centavos),
        { id: "p", header: "%", width: "4.5rem", type: "number", cell: (l) => pct(l.percentual) },
        dinheiroCol("br", "Comissão", (l: Comissao) => l.valor_centavos),
        dinheiroCol("re", "Repasse consultor", (l: Comissao) => l.repasse_centavos, { hideBelow: "lg" }),
        { id: "pv", header: "Previsão", width: "7rem", type: "date", hideBelow: "xl", cell: (l) => dataBR(l.previsao) },
        { id: "s", header: "Situação", width: "7.5rem", cell: (l) => <Pill t={l.situacao} /> },
      ]}
      barra={[
        { id: "ar", label: "A receber", value: dinheiro(soma(data.filter((k) => !k.recebida_em), (k) => k.valor_centavos)) },
        { id: "rp", label: "A repassar", value: dinheiro(soma(data.filter((k) => !k.repassada_em), (k) => k.repasse_centavos)) },
      ]}
      acoes={
        admin
          ? [
              { id: "rec", label: "Marcar recebida", icon: CheckIcon, main: true, varias: true, vale: (k) => !k.recebida_em, run: (ls) => marcar.mutate({ qual: "recebida", ids: ls.map((k) => k.id) }) },
              { id: "rep", label: "Marcar repassada", icon: HandCoinsIcon, varias: true, vale: (k) => !!k.recebida_em && !k.repassada_em && k.repasse_centavos > 0, run: (ls) => marcar.mutate({ qual: "repassada", ids: ls.map((k) => k.id) }) },
              { id: "desr", label: "Desfazer recebida", icon: Undo2Icon, varias: true, vale: (k) => !!k.recebida_em && !k.repassada_em, run: (ls) => marcar.mutate({ qual: "recebida", ids: ls.map((k) => k.id), desfazer: true }) },
              { id: "ed", label: "Editar", icon: PencilIcon, run: ([k]) => setEditar(k) },
            ]
          : []
      }
    >
      {editar && <ComissaoForm comissao={editar} onClose={() => setEditar(null)} />}
    </TelaLista>
  );
}

function ComissaoForm({ comissao: k, onClose }: { comissao: Comissao; onClose: () => void }) {
  const { d, campo } = useCampos({ percentual: numeroTexto(k.percentual), repasse_pct: numeroTexto(k.repasse_pct), previsao: k.previsao ?? "" });
  const salvar = useSalvar(
    () => api(`/comissoes/${k.id}`, { metodo: "PUT", corpo: { percentual: d.percentual.replace(",", "."), repasse_pct: d.repasse_pct.replace(",", "."), previsao: d.previsao } }),
    "Comissão salva.",
    onClose,
  );
  const valor = Math.round((k.base_centavos * Number(d.percentual.replace(",", ".") || 0)) / 100);
  const repasse = Math.round((valor * Number(d.repasse_pct.replace(",", ".") || 0)) / 100);
  return (
    <FormPage title={`Comissão · ${k.proposta_codigo}`} largura={576} onBack={onClose} busy={salvar.isPending} onSubmit={() => salvar.mutate(undefined)}
      footerNote={`Comissão ${dinheiro(valor)} · repasse ${dinheiro(repasse)}`}>
      <FormSection title={`${k.cliente_nome} · liberado ${dinheiro(k.base_centavos)}`} columns={2}>
        <FormField label="Comissão do parceiro (%)" htmlFor="cm-p"><Input id="cm-p" inputMode="decimal" {...campo("percentual")} /></FormField>
        <FormField label={`Repasse a ${k.consultor_nome || "consultor"} (%)`} htmlFor="cm-r"><Input id="cm-r" inputMode="decimal" {...campo("repasse_pct")} /></FormField>
        <FormField label="Previsão de recebimento" htmlFor="cm-pv"><Input id="cm-pv" type="date" {...campo("previsao")} /></FormField>
      </FormSection>
    </FormPage>
  );
}

// --- Metas --------------------------------------------------------------------------------------------------------

const somarMes = (mes: string, n: number) => {
  const d = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function MetasView() {
  const [mes, setMes] = useState(mesAtual);
  const { data = [], isLoading } = useMetas(mes);
  const admin = useUsuario().admin;
  const [form, setForm] = useState<{ m: Meta | null } | null>(null);
  const atingido = (l: Meta) => (l.meta_centavos ? Math.round((l.realizado_centavos / l.meta_centavos) * 100) : null);
  return (
    <TelaLista
      migalhas={[{ label: "Painel", caminho: "/painel" }, { label: `Metas · ${nomeMes(mes)}` }]}
      rotulo="Metas"
      carregando={isLoading}
      linhas={data}
      chave={(l) => l.consultor_id}
      textoBusca={(l) => l.consultor}
      adicionar={admin ? { label: "Definir meta", run: () => setForm({ m: null }) } : undefined}
      ferramentasExtras={[
        {
          titulo: nomeMes(mes),
          ferramentas: [
            { id: "ant", label: "Mês anterior", icon: ChevronLeftIcon, run: () => setMes((m) => somarMes(m, -1)) },
            { id: "prox", label: "Próximo mês", icon: ChevronRightIcon, run: () => setMes((m) => somarMes(m, 1)) },
          ],
        },
      ]}
      vazio={<p className="p-6 text-center text-sm text-muted-foreground">Aparecem aqui os consultores com operações ou com meta no mês.</p>}
      colunas={[
        { id: "c", header: "Consultor", primary: true, cell: (l) => <span className="font-medium">{l.consultor}</span> },
        dinheiroCol("m", "Meta do mês", (l: Meta) => l.meta_centavos),
        dinheiroCol("r", "Liberado", (l: Meta) => l.realizado_centavos),
        { id: "a", header: "Atingido", width: "7rem", center: true, cell: (l) => { const a = atingido(l); return a === null ? "—" : <StatusPill tone={a >= 100 ? "concluido" : a >= 70 ? "aguardando" : "negativo"}>{a}%</StatusPill>; } },
        { id: "p", header: "Propostas", width: "6.5rem", type: "number", cell: (l) => l.propostas },
        { id: "li", header: "Liberadas", width: "6.5rem", type: "number", cell: (l) => l.liberadas },
      ]}
      barra={[
        { id: "mt", label: "Meta", value: dinheiro(soma(data, (l) => l.meta_centavos)) },
        { id: "lb", label: "Liberado", value: dinheiro(soma(data, (l) => l.realizado_centavos)) },
      ]}
      acoes={[admin && { id: "ed", label: "Definir meta", icon: PencilIcon, main: true, run: ([m]) => setForm({ m }) }]}
    >
      {form && <MetaForm meta={form.m} mes={mes} onClose={() => setForm(null)} />}
    </TelaLista>
  );
}

function MetaForm({ meta: m, mes, onClose }: { meta: Meta | null; mes: string; onClose: () => void }) {
  const { data: op } = useOpcoes();
  const { d, set, campo } = useCampos({ consultor_id: m ? String(m.consultor_id) : "", mes, valor: deCentavos(m?.meta_centavos) });
  const salvar = useSalvar(
    () => api("/credito/metas", { metodo: "PUT", corpo: { consultor_id: d.consultor_id, mes: d.mes, valor_centavos: paraCentavos(d.valor) } }),
    paraCentavos(d.valor) ? "Meta salva." : "Meta retirada.",
    onClose,
  );
  return (
    <FormPage title={m ? `Meta de ${m.consultor}` : "Definir meta"} largura={576} onBack={onClose} busy={salvar.isPending}
      onSubmit={() => (d.consultor_id ? salvar.mutate(undefined) : toast.error("Escolha o consultor."))}
      footerNote="Valor em branco ou zero retira a meta do mês.">
      <FormSection title="Meta" columns={2}>
        <FormField label="Consultor" required span="full">
          <Escolha value={d.consultor_id} onChange={(v) => set("consultor_id", v)} disabled={!!m} placeholder="Escolha o consultor" options={(op?.consultores ?? (m ? [{ id: m.consultor_id, nome: m.consultor }] : [])).map((u) => ({ value: String(u.id), label: u.nome }))} />
        </FormField>
        <FormField label="Mês" htmlFor="mt-mes"><Input id="mt-mes" type="month" {...campo("mes")} /></FormField>
        <FormField label="R$ liberado no mês" htmlFor="mt-val"><Input id="mt-val" {...dinheiroAttrs} {...campo("valor")} /></FormField>
      </FormSection>
    </FormPage>
  );
}
