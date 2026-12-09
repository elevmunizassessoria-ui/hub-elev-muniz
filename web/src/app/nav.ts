import {
  ArrowRightLeftIcon,
  BanknoteArrowDownIcon,
  BanknoteArrowUpIcon,
  CalculatorIcon,
  ChartColumnIcon,
  ClipboardCheckIcon,
  FileSearchIcon,
  FileSignatureIcon,
  FolderKanbanIcon,
  GaugeIcon,
  HandCoinsIcon,
  HandshakeIcon,
  KanbanIcon,
  LayersIcon,
  ListChecksIcon,
  ReceiptTextIcon,
  SearchCheckIcon,
  SendIcon,
  ShieldCheckIcon,
  ShieldIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react";

import type { Modulo } from "@/lib/tipos";

/** Uma ferramenta da faixa: abre uma tela. */
export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** O desenho do Conecta (IconeApp). */
  desenho: string;
  caminho: string;
  /** Os endereços que contam como esta ferramenta (para ela ficar acesa); vale o mais longo que bater. */
  prefixos: string[];
  modulo: Modulo;
}

export interface NavGrupo {
  titulo: string;
  itens: NavItem[];
}

/** Uma aba da linha de abas: a faixa embaixo mostra os grupos dela. */
export interface NavAba {
  id: string;
  label: string;
  grupos: NavGrupo[];
}

const item = (id: string, label: string, icon: LucideIcon, desenho: string, caminho: string, modulo: Modulo, prefixos = [caminho]): NavItem => ({
  id,
  label,
  icon,
  desenho,
  caminho,
  prefixos,
  modulo,
});

/**
 * A navegação como no Conecta+ (pedido do dono, 09/12/2026: "ajuste o visual para ficar igual do conecta", com abas):
 * a linha de abas em cima; cada aba abre um menu com as telas dela em grupos. O nome do grupo nunca repete o da aba
 * (dono, 09/12/2026, com o menu "Folha e Tributos" do Conecta de modelo: grupos Folha e Tributos).
 * Clientes só cadastra; Operações reúne a operação e o crédito; Documentos, os documentos, os pedidos e a aprovação;
 * o SLA e as Metas ficam no Painel.
 */
export const ABAS: NavAba[] = [
  {
    id: "painel",
    label: "Painel",
    grupos: [
      { titulo: "Visão geral", itens: [item("painel", "Painel", ChartColumnIcon, "painel", "/painel", "dashboard")] },
      {
        titulo: "Prazos (SLA)",
        itens: [
          item("sla-consultores", "Por consultor", UsersIcon, "pessoas", "/painel/sla", "sla"),
          item("sla-processos", "Por processo", WorkflowIcon, "fluxo", "/painel/sla/processos", "sla"),
          item("sla-etapas", "Por etapa", GaugeIcon, "calendario", "/painel/sla/etapas", "sla"),
        ],
      },
      { titulo: "Resultados", itens: [item("metas", "Metas", TargetIcon, "investimentos", "/painel/metas", "credito")] },
    ],
  },
  {
    id: "cadastros",
    label: "Cadastros",
    grupos: [
      { titulo: "Carteira", itens: [item("clientes", "Clientes", UsersIcon, "pessoas", "/clientes", "clientes")] },
      { titulo: "Rede de crédito", itens: [item("parceiros", "Parceiros", HandshakeIcon, "maleta", "/parceiros", "instituicoes")] },
    ],
  },
  {
    id: "operacoes",
    label: "Operações",
    grupos: [
      {
        titulo: "Acompanhamento",
        itens: [
          item("operacoes", "Operações", FolderKanbanIcon, "colunas", "/operacoes", "operacoes"),
          item("funil", "Funil", KanbanIcon, "fluxo", "/operacoes/funil", "credito"),
          item("transferencias", "Transferências", ArrowRightLeftIcon, "transferir", "/operacoes/transferencias", "operacoes"),
        ],
      },
      {
        titulo: "Crédito",
        itens: [
          item("propostas", "Propostas", FileSignatureIcon, "caneta", "/operacoes/propostas", "credito"),
          item("analise", "Análise", SearchCheckIcon, "lupa-mais", "/operacoes/analise", "credito"),
          item("simulador", "Simulador", CalculatorIcon, "calculadora", "/operacoes/simulador", "credito"),
        ],
      },
      {
        titulo: "Riscos",
        itens: [
          item("garantias", "Garantias", ShieldIcon, "escudo", "/operacoes/garantias", "credito"),
          item("compliance", "Compliance", ShieldCheckIcon, "escudo-check", "/operacoes/compliance", "compliance"),
        ],
      },
    ],
  },
  {
    id: "documentos",
    label: "Documentos",
    grupos: [
      { titulo: "Arquivos", itens: [item("documentos", "Documentos", FileSearchIcon, "documento", "/documentos", "documentos")] },
      {
        titulo: "Com o cliente",
        itens: [
          item("pedidos", "Pedidos ao cliente", SendIcon, "pasta-seta", "/documentos/pedidos", "solicitacoes"),
          item("aprovacao", "Aprovação", ClipboardCheckIcon, "prancheta-check", "/documentos/aprovacao", "aprovacao"),
        ],
      },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    grupos: [
      {
        titulo: "Lançamentos",
        itens: [
          item("financeiro", "Visão geral", WalletIcon, "painel", "/financeiro", "financeiro"),
          item("receitas", "Receitas", BanknoteArrowUpIcon, "receber", "/financeiro/receitas", "financeiro"),
          item("despesas", "Despesas", BanknoteArrowDownIcon, "pagar", "/financeiro/despesas", "financeiro"),
          item("extrato", "Extrato", ReceiptTextIcon, "financeiro", "/financeiro/extrato", "financeiro"),
        ],
      },
      { titulo: "Parceiros", itens: [item("comissoes", "Comissões", HandCoinsIcon, "moedas", "/financeiro/comissoes", "comissoes")] },
    ],
  },
  {
    id: "modelos",
    label: "Modelos",
    grupos: [
      { titulo: "Processos", itens: [item("predefinicoes", "Predefinições", LayersIcon, "layers", "/operacoes/predefinicoes", "cadastro_documentos")] },
      { titulo: "Arquivos", itens: [item("tipos", "Documentos base", ListChecksIcon, "check", "/documentos/cadastrados", "cadastro_documentos")] },
    ],
  },
];

/** Todas as telas, na ordem das abas: a primeira liberada é a de entrada. */
export const TODAS: NavItem[] = ABAS.flatMap((a) => a.grupos.flatMap((g) => g.itens));

/** A ferramenta acesa e a aba dela: a de prefixo mais longo que bate com o endereço. */
export function itemAtual(caminho: string): { aba: NavAba; item: NavItem } | undefined {
  let melhor: { aba: NavAba; item: NavItem } | undefined;
  let tamanho = -1;
  for (const aba of ABAS) {
    for (const g of aba.grupos) {
      for (const i of g.itens) {
        for (const p of i.prefixos) {
          if ((caminho === p || caminho.startsWith(`${p}/`)) && p.length > tamanho) {
            melhor = { aba, item: i };
            tamanho = p.length;
          }
        }
      }
    }
  }
  return melhor;
}
