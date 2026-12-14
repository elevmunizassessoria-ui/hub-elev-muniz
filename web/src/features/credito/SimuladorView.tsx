import { useMemo, useState, type ReactNode } from "react";
import { Banknote, CalendarClock, Calculator, Percent, TrendingUp } from "lucide-react";

import { Escolha } from "@/components/Escolha";
import { REPORT_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE } from "@/components/ReportTable";
import { Input } from "@/components/ui/input";
import { useMigalhas } from "@/app/migalhas";
import { dinheiro } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { PRODUTOS } from "./dados";

type Sistema = "price" | "sac";

const numero = (t: string) => Number(t.replace(/\./g, "").replace(",", ".")) || 0;

const SISTEMAS: { value: Sistema; label: string; detalhe: string }[] = [
  { value: "price", label: "Price", detalhe: "Parcela fixa" },
  { value: "sac", label: "SAC", detalhe: "Parcela cai" },
];

/** O simulador: conta de verdade, feita aqui na tela. Só a lista de produtos é fictícia. Não grava. */
export function SimuladorView() {
  useMigalhas([{ label: "Operações", caminho: "/operacoes" }, { label: "Simulador" }]);
  const [produto, setProduto] = useState("");
  const [valor, setValor] = useState("500.000,00");
  const [taxa, setTaxa] = useState("1,75");
  const [prazo, setPrazo] = useState("24");
  const [tarifa, setTarifa] = useState("2.500,00");
  const [sistema, setSistema] = useState<Sistema>("price");

  const escolherProduto = (v: string) => {
    setProduto(v);
    const p = PRODUTOS[Number(v)];
    if (p) {
      setTaxa(String((p.taxaMin + p.taxaMax) / 2).replace(".", ","));
      setPrazo(String(Math.min(p.prazo, 60)));
    }
  };
  const faixa = PRODUTOS[Number(produto)] && produto !== "" ? PRODUTOS[Number(produto)] : null;

  const r = useMemo(() => {
    const pv = numero(valor);
    const i = numero(taxa) / 100;
    const n = Math.max(1, Math.min(420, Math.trunc(numero(prazo))));
    const linhas: { n: number; parcela: number; juros: number; amort: number; saldo: number }[] = [];
    let saldo = pv;
    const pmt = i > 0 ? (pv * i) / (1 - (1 + i) ** -n) : pv / n;
    for (let k = 1; k <= n; k++) {
      const juros = saldo * i;
      const amort = sistema === "price" ? pmt - juros : pv / n;
      saldo = Math.max(0, saldo - amort);
      linhas.push({ n: k, parcela: amort + juros, juros, amort, saldo });
    }
    const total = linhas.reduce((t, l) => t + l.parcela, 0);
    const custos = numero(tarifa);
    const liquido = pv - custos;
    // Custo efetivo: a taxa que iguala o valor líquido às parcelas.
    let baixo = 0;
    let alto = 1;
    for (let k = 0; k < 60; k++) {
      const meio = (baixo + alto) / 2;
      const vp = linhas.reduce((t, l) => t + l.parcela / (1 + meio) ** l.n, 0);
      if (vp > liquido) baixo = meio;
      else alto = meio;
    }
    return { pv, n, custos, linhas, total, juros: total - pv, primeira: linhas[0]?.parcela ?? 0, ultima: linhas.at(-1)?.parcela ?? 0, cet: (baixo + alto) / 2 };
  }, [valor, taxa, prazo, tarifa, sistema]);

  const c = (v: number) => dinheiro(Math.round(v * 100));
  const p = (v: number) => `${(v * 100).toFixed(2).replace(".", ",")}%`;
  const base = r.pv + r.juros + r.custos;
  const fatia = (v: number) => (base > 0 ? Math.max(0, (v / base) * 100) : 0);

  return (
    <div className="h-full overflow-y-auto">
      <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:p-5">
        {/* Condições: nome em cima de cada campo, para os campos nunca ficarem espremidos. */}
        <section className="flex flex-col gap-4 self-start rounded-[14px] border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] lg:sticky lg:top-0">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-primary/[0.12] text-primary-text" aria-hidden>
              <Calculator className="size-[18px]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] leading-tight font-semibold">Condições</h2>
              <p className="text-xs text-muted-foreground">Mude os valores e veja na hora.</p>
            </div>
          </div>

          <Campo rotulo="Produto">
            <Escolha value={produto} onChange={escolherProduto} vazio="Sem produto" options={PRODUTOS.map((x, i) => ({ value: String(i), label: x.nome }))} />
            {faixa && (
              <p className="text-xs text-muted-foreground">
                Faixa do produto: {String(faixa.taxaMin).replace(".", ",")}% a {String(faixa.taxaMax).replace(".", ",")}% a.m., até {faixa.prazo} meses.
              </p>
            )}
          </Campo>

          <Campo rotulo="Valor do crédito" id="si-valor">
            <ComUnidade antes="R$">
              <Input id="si-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className="h-10 pl-10 text-[15px] tabular-nums" />
            </ComUnidade>
          </Campo>

          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Taxa" id="si-taxa">
              <ComUnidade depois="% a.m.">
                <Input id="si-taxa" inputMode="decimal" value={taxa} onChange={(e) => setTaxa(e.target.value)} className="h-10 pr-16 text-[15px] tabular-nums" />
              </ComUnidade>
            </Campo>
            <Campo rotulo="Prazo" id="si-prazo">
              <ComUnidade depois="meses">
                <Input id="si-prazo" inputMode="numeric" value={prazo} onChange={(e) => setPrazo(e.target.value)} className="h-10 pr-16 text-[15px] tabular-nums" />
              </ComUnidade>
            </Campo>
          </div>

          <Campo rotulo="Tarifas e custos" id="si-tarifa">
            <ComUnidade antes="R$">
              <Input id="si-tarifa" inputMode="decimal" value={tarifa} onChange={(e) => setTarifa(e.target.value)} className="h-10 pl-10 text-[15px] tabular-nums" />
            </ComUnidade>
          </Campo>

          <Campo rotulo="Sistema de amortização">
            <div role="radiogroup" aria-label="Sistema de amortização" className="grid grid-cols-2 gap-2">
              {SISTEMAS.map((s) => {
                const ativo = sistema === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => setSistema(s.value)}
                    className={cn(
                      "flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      ativo ? "border-primary bg-primary/[0.08]" : "border-input hover:bg-muted",
                    )}
                  >
                    <span className="text-sm font-semibold">{s.label}</span>
                    <span className="text-xs text-muted-foreground">{s.detalhe}</span>
                  </button>
                );
              })}
            </div>
          </Campo>

          <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
            Simulação de referência. Não substitui a proposta da instituição e não é gravada.
          </p>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Numero
              destaque
              icone={<CalendarClock />}
              rotulo={sistema === "price" ? "Parcela mensal" : "Primeira parcela"}
              valor={c(r.primeira)}
              detalhe={sistema === "sac" ? `Última: ${c(r.ultima)}` : `${r.n} parcelas iguais`}
            />
            <Numero icone={<Banknote />} rotulo="Total pago" valor={c(r.total)} detalhe={`Em ${r.n} meses`} />
            <Numero icone={<TrendingUp />} rotulo="Total de juros" valor={c(r.juros)} detalhe={r.pv > 0 ? `${p(r.juros / r.pv)} do valor` : undefined} />
            <Numero icone={<Percent />} rotulo="Custo efetivo" valor={`${p(r.cet)} a.m.`} detalhe={`${p((1 + r.cet) ** 12 - 1)} ao ano`} />
          </div>

          {/* Para onde vai o dinheiro: o valor, os juros e as tarifas na mesma barra. */}
          <section className="rounded-[14px] border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-[15px] font-semibold">Composição do custo</h2>
              <p className="text-sm text-muted-foreground tabular-nums">Total com tarifas: {c(base)}</p>
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="h-full bg-primary" style={{ width: `${fatia(r.pv)}%` }} />
              <span className="h-full bg-amber-600/80" style={{ width: `${fatia(r.juros)}%` }} />
              <span className="h-full bg-foreground/60" style={{ width: `${fatia(r.custos)}%` }} />
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
              <Legenda cor="bg-primary" nome="Valor do crédito" valor={c(r.pv)} parte={fatia(r.pv)} />
              <Legenda cor="bg-amber-600/80" nome="Juros" valor={c(r.juros)} parte={fatia(r.juros)} />
              <Legenda cor="bg-foreground/60" nome="Tarifas e custos" valor={c(r.custos)} parte={fatia(r.custos)} />
            </ul>
          </section>

          <section className="min-w-0 overflow-hidden rounded-[14px] border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
            <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3 sm:px-5">
              <h2 className="text-[15px] font-semibold">Parcelas</h2>
              <p className="text-sm text-muted-foreground">
                {r.n} {r.n === 1 ? "parcela" : "parcelas"} · {sistema === "price" ? "Price" : "SAC"}
              </p>
            </div>
            <div className="max-h-[520px] overflow-auto">
              <table className={REPORT_TABLE}>
                <thead>
                  <tr>
                    <th className={cn(REPORT_HEAD, "sticky top-0 z-[1] w-16 text-center")}>Nº</th>
                    {["Parcela", "Juros", "Amortização", "Saldo devedor"].map((t) => (
                      <th key={t} className={cn(REPORT_HEAD, "sticky top-0 z-[1] text-right lg:px-5")}>
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.linhas.map((l) => (
                    <tr key={l.n} className={REPORT_ROW}>
                      <td className={cn(REPORT_CELL, "text-center text-muted-foreground tabular-nums")}>{l.n}</td>
                      <td className={cn(REPORT_CELL, "text-right font-medium tabular-nums lg:px-5")}>
                        {c(l.parcela)}
                      </td>
                      <td className={cn(REPORT_CELL, "text-right text-foreground/80 tabular-nums lg:px-5")}>
                        {c(l.juros)}
                      </td>
                      <td className={cn(REPORT_CELL, "text-right text-foreground/80 tabular-nums lg:px-5")}>
                        {c(l.amort)}
                      </td>
                      <td className={cn(REPORT_CELL, "text-right text-foreground/80 tabular-nums lg:px-5")}>
                        {c(l.saldo)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Um campo com o nome em cima (o padrão de formulário com o nome ao lado espreme campos lado a lado). */
function Campo({ rotulo, id, children }: { rotulo: string; id?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {id ? (
        <label htmlFor={id} className="text-[13px] font-medium text-foreground/75">
          {rotulo}
        </label>
      ) : (
        <span className="text-[13px] font-medium text-foreground/75">{rotulo}</span>
      )}
      {children}
    </div>
  );
}

/** O campo com a unidade escrita dentro dele: "R$" na frente ou "% a.m." / "meses" no fim. */
function ComUnidade({ antes, depois, children }: { antes?: string; depois?: string; children: ReactNode }) {
  return (
    <div className="relative">
      {antes && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">{antes}</span>}
      {children}
      {depois && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{depois}</span>}
    </div>
  );
}

function Numero({ rotulo, valor, detalhe, icone, destaque }: { rotulo: string; valor: string; detalhe?: string; icone: ReactNode; destaque?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-[14px] border p-3 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-4",
        destaque ? "border-primary/40 bg-primary/[0.08]" : "bg-card",
      )}
    >
      <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
        {icone}
        <span className="truncate">{rotulo}</span>
      </p>
      <p className="text-[17px] leading-tight font-bold tracking-tight whitespace-nowrap tabular-nums sm:text-xl 2xl:text-2xl">{valor}</p>
      {detalhe && <p className="truncate text-xs text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

function Legenda({ cor, nome, valor, parte }: { cor: string; nome: string; valor: string; parte: number }) {
  return (
    <li className="flex min-w-0 items-center gap-2">
      <span className={cn("size-2.5 shrink-0 rounded-full", cor)} aria-hidden />
      <span className="min-w-0 truncate text-muted-foreground">{nome}</span>
      <span className="ml-auto shrink-0 font-medium tabular-nums sm:ml-1">{valor}</span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">({parte < 1 && parte > 0 ? parte.toFixed(1).replace(".", ",") : parte.toFixed(0)}%)</span>
    </li>
  );
}
