import { useSyncExternalStore } from "react";
import {
  ArrowRightLeftIcon,
  BanknoteArrowDownIcon,
  BanknoteArrowUpIcon,
  CalculatorIcon,
  CalendarIcon,
  ChartColumnIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileSearchIcon,
  FileSignatureIcon,
  FilterIcon,
  FolderKanbanIcon,
  FolderOpenIcon,
  GaugeIcon,
  HandCoinsIcon,
  HandshakeIcon,
  HistoryIcon,
  HourglassIcon,
  KanbanIcon,
  LayersIcon,
  LinkIcon,
  ListChecksIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchCheckIcon,
  SendIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  TargetIcon,
  Trash2Icon,
  UploadIcon,
  UsersIcon,
  WalletIcon,
  XCircleIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * Ícone de app da faixa, igual ao do Conecta+ (pedido do dono, 09/12/2026: "ajuste o visual para ficar igual do conecta").
 * Os desenhos são os do Conecta (lib/icones-conecta.generated.js): cartão claro com o desenho grafite no modo claro,
 * grafite com o desenho branco no escuro; a ferramenta aberta com o desenho em azul. Sem desenho, o cartão no mesmo
 * tom com o traço do ícone de linha. Verde e vermelho só para incluir e excluir (e as ações que pedem a cor).
 */

/** O desenho do Conecta de cada ícone de linha que as telas usam. */
const DESENHO_DO_ICONE = new Map<LucideIcon, string>([
  [PlusIcon, "plus"],
  [PencilIcon, "caneta"],
  [Trash2Icon, "trash"],
  [CheckIcon, "check"],
  [ListChecksIcon, "check"],
  [XIcon, "xis"],
  [XCircleIcon, "xis"],
  [SlidersHorizontalIcon, "sliders"],
  [FilterIcon, "sliders"],
  [RefreshCwIcon, "rotate"],
  [DownloadIcon, "download"],
  [UploadIcon, "upload"],
  [SendIcon, "pasta-seta"],
  [EyeIcon, "olho"],
  [CopyIcon, "documento"],
  [FileSignatureIcon, "documento"],
  [FileSearchIcon, "documento"],
  [CalendarIcon, "calendario"],
  [HistoryIcon, "calendario"],
  [HourglassIcon, "calendario"],
  [FolderOpenIcon, "pasta"],
  [FolderKanbanIcon, "colunas"],
  [KanbanIcon, "colunas"],
  [ExternalLinkIcon, "abrir"],
  [LinkIcon, "elo"],
  [ShieldCheckIcon, "escudo-check"],
  [UsersIcon, "pessoas"],
  [HandshakeIcon, "maleta"],
  [HandCoinsIcon, "moedas"],
  [ArrowRightLeftIcon, "transferir"],
  [BanknoteArrowUpIcon, "receber"],
  [BanknoteArrowDownIcon, "pagar"],
  [WalletIcon, "card"],
  [CalculatorIcon, "calculadora"],
  [TargetIcon, "investimentos"],
  [ChartColumnIcon, "painel"],
  [GaugeIcon, "painel"],
  [SearchCheckIcon, "lupa-mais"],
  [LayersIcon, "layers"],
]);

/** Desenhos que já têm cor própria (o cartão colorido do Conecta). */
const COR_DO_DESENHO: Record<string, "verde" | "vermelho"> = { plus: "verde", receber: "verde", conversa: "verde", trash: "vermelho", pagar: "vermelho" };

const GRADIENTE = {
  vermelho: "linear-gradient(to bottom, #f4716d, #d83d39)",
  verde: "linear-gradient(to bottom, #62c982, #2ba651)",
} as const;

// Os desenhos ficam num arquivo à parte, pedido uma vez só, na primeira vez que um ícone aparece.
type Desenhos = { claro: Record<string, string>; escuro: Record<string, string> };
let desenhos: Desenhos | null = null;
let pedido = false;
const esperando = new Set<() => void>();

function assinar(avisar: () => void) {
  esperando.add(avisar);
  if (!pedido) {
    pedido = true;
    import("@/lib/icones-conecta.generated.js")
      .then((m) => {
        desenhos = { claro: m.ICONES_APP, escuro: m.ICONES_APP_ESCURO };
        for (const avisa of esperando) avisa();
      })
      .catch(() => {
        pedido = false;
      });
  }
  return () => {
    esperando.delete(avisar);
  };
}

/*
 * A ferramenta aberta: o desenho em azul (troca o degradê da forma, grafite no claro e branco no escuro, pelo azul do
 * sistema); o cartão fica igual.
 */
const AZUL_EM_CIMA = "%232E9BFF";
const AZUL_EMBAIXO = "%230079E8";
const FORMAS: [string, string][] = [
  ["stop-color='%235A5A5E'/%3E%3Cstop offset='1' stop-color='%233A3A3C'", `stop-color='${AZUL_EM_CIMA}'/%3E%3Cstop offset='1' stop-color='${AZUL_EMBAIXO}'`],
  ["offset='0' stop-color='%23FFFFFF'/%3E%3Cstop offset='1' stop-color='%23E8EBF1'", `offset='0' stop-color='${AZUL_EM_CIMA}'/%3E%3Cstop offset='1' stop-color='${AZUL_EMBAIXO}'`],
];
const azuis = new Map<string, string>();
function emAzul(dados: string | undefined) {
  if (!dados) return dados;
  if (!azuis.has(dados)) azuis.set(dados, FORMAS.reduce((s, [de, para]) => s.split(de).join(para), dados));
  return azuis.get(dados);
}

export type TomIcone = "verde" | "vermelho";

/**
 * `desenho`: o nome de um desenho do Conecta (ex.: "painel"); sem ele, o do ícone de linha (`icone`), quando houver.
 * `tom`: a tela pede o cartão verde ou vermelho. `azul`: a ferramenta aberta.
 */
export function IconeApp({
  desenho,
  icone: Icone,
  tom,
  azul = false,
  tamanho = 38,
  className,
}: {
  desenho?: string;
  icone?: LucideIcon;
  tom?: TomIcone;
  azul?: boolean;
  tamanho?: number;
  className?: string;
}) {
  const carregados = useSyncExternalStore(assinar, () => desenhos, () => null);
  const caixa = { width: tamanho, height: tamanho };
  if (!carregados) return <span aria-hidden className={cn("block shrink-0", className)} style={caixa} />;

  const nome = desenho ?? (Icone ? DESENHO_DO_ICONE.get(Icone) : undefined);
  const claro = nome ? carregados.claro[nome] : undefined;
  if (nome && claro && (!tom || tom === COR_DO_DESENHO[nome])) {
    const escuro = carregados.escuro[nome] ?? claro;
    // Os desenhos coloridos (verde, vermelho) ficam na cor deles também na tela aberta.
    if (COR_DO_DESENHO[nome]) azul = false;
    return (
      <span aria-hidden data-icone-app="" className={cn("block shrink-0", !azul && "saturate-[.7]", className)} style={caixa}>
        <img alt="" draggable={false} src={azul ? emAzul(claro) : claro} className="size-full dark:hidden" />
        <img alt="" draggable={false} src={azul ? emAzul(escuro) : escuro} className="hidden size-full dark:block" />
      </span>
    );
  }

  // Sem desenho: o cartão (squircle a 4% da borda, como o quadro dos desenhos) com o traço do ícone de linha.
  return (
    <span aria-hidden data-icone-app="" className={cn("relative block shrink-0", className)} style={caixa}>
      <span
        className="absolute inset-[4%] flex items-center justify-center rounded-[23%] shadow-[inset_0_0_0_.5px_rgb(0_0_0/9%),inset_0_1px_0_rgb(255_255_255/.18)] [filter:drop-shadow(0_1px_1.5px_rgb(0_0_0/18%))_saturate(.7)]"
        style={{ backgroundImage: tom ? GRADIENTE[tom] : "var(--ic-cartao)", color: tom ? "#fff" : azul ? "var(--primary)" : "var(--ic-traco)" }}
      >
        {Icone && <Icone size={Math.round(tamanho * 0.53)} strokeWidth={2} color="currentColor" />}
      </span>
    </span>
  );
}
