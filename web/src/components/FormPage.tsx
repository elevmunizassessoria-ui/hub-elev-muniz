import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useRotulosSemQuebra } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

/**
 * Um cadastro na janela do Conecta (ModalFormPadrao, dono 09/12/2026: "os modais, cards e etc também" iguais ao
 * Conecta). No computador: a folha no meio da tela com cantos de 26 px, cabeçalho de 52 px com o título no meio e o X
 * redondo, as seções com o nome cinza pequeno e os campos numa caixa clara, o nome do campo à esquerda com ":",
 * Cancelar e o principal em cápsulas no rodapé. O desenho fica em index.css (.modal-central). Esc fecha.
 */
export function FormPage({
  title,
  status,
  onBack,
  onSubmit,
  busy,
  submitLabel = "Salvar",
  submitDisabled,
  footerNote,
  secondary,
  largura = 800,
  children,
}: {
  title: ReactNode;
  status?: ReactNode;
  onBack: () => void;
  onSubmit?: () => void;
  busy?: boolean;
  submitLabel?: string;
  submitDisabled?: boolean;
  footerNote?: ReactNode;
  secondary?: ReactNode;
  largura?: 576 | 800 | 1152;
  children: ReactNode;
}) {
  const id = useId();
  const [corpo, setCorpo] = useState<HTMLDivElement | null>(null);
  useRotulosSemQuebra(corpo);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || busy) return;
      if (document.querySelector("[role=alertdialog],[role=menu],[role=listbox]")) return;
      onBack();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onBack, busy]);
  return createPortal(
    <>
      <div aria-hidden onClick={() => !busy && onBack()} className="fundo-janela fixed inset-0 z-40 bg-black/30 duration-200 animate-in fade-in motion-reduce:animate-none" />
      <form
        aria-labelledby={`${id}-titulo`}
        noValidate
        style={{ width: `min(${largura}px, calc(100vw - 32px))` }}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!busy) onSubmit?.();
        }}
        data-vidro=""
        className="modal-central fixed top-1/2 left-1/2 z-40 flex max-h-[calc(100dvh-48px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[12px] bg-background shadow-[0_24px_48px_-12px_rgb(0_0_0/0.32)] duration-200 animate-in fade-in zoom-in-[0.97] motion-reduce:animate-none"
      >
        <header data-cabecalho="" className="flex h-[52px] shrink-0 items-center gap-3 border-b bg-card pr-3 pl-5">
          {/* O título e, embaixo dele, o subtítulo (a situação do registro), os dois no meio (dono, 09/12/2026). */}
          <div data-titulos="" className="flex min-w-0 flex-1 flex-col">
            <h2 id={`${id}-titulo`} className="min-w-0 truncate text-[15px] font-semibold">
              {title}
            </h2>
            {status && <div data-situacao="" className="min-w-0 truncate text-xs text-muted-foreground">{status}</div>}
          </div>
          <button
            type="button"
            data-fechar=""
            aria-label="Fechar"
            title="Fechar (Esc)"
            disabled={busy}
            onClick={onBack}
            className="grid size-[34px] shrink-0 place-items-center rounded-full outline-none hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon className="size-4" />
          </button>
        </header>
        <div ref={setCorpo} data-corpo="" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
          {children}
        </div>
        {onSubmit && (
          <div data-rodape="" className="flex shrink-0 items-center gap-2 border-t bg-card px-5 py-3">
            {secondary && <div className="flex items-center gap-1">{secondary}</div>}
            {footerNote && <span className="min-w-0 text-[13px] text-muted-foreground">{footerNote}</span>}
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <Button type="button" variant="secondary" data-cancelar="" disabled={busy} onClick={onBack}>
                Cancelar
              </Button>
              <Button type="submit" data-principal="" disabled={busy || submitDisabled}>
                {busy && <Spinner data-icon="inline-start" />}
                {submitLabel}
              </Button>
            </div>
          </div>
        )}
      </form>
    </>,
    document.body,
  );
}

const COLUMNS = {
  1: "",
  2: "@min-[28rem]:grid-cols-2",
  3: "@min-[28rem]:grid-cols-2 @min-[40rem]:grid-cols-3",
  4: "@min-[28rem]:grid-cols-2 @min-[40rem]:grid-cols-4",
} as const;
const SPAN = {
  1: "",
  2: "@min-[28rem]:col-span-2",
  3: "@min-[28rem]:col-span-2 @min-[40rem]:col-span-3",
  4: "@min-[28rem]:col-span-2 @min-[40rem]:col-span-4",
  full: "col-span-full",
} as const;

/** Uma seção. No celular, um cartão com o nome em cima; no computador, a SecaoForm do Conecta: o nome cinza pequeno
 *  e os campos numa caixa clara, com uma linha fina entre uma seção e outra. */
export function FormSection({
  title,
  action,
  columns = 2,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  action?: ReactNode;
  columns?: keyof typeof COLUMNS;
  children?: ReactNode;
  className?: string;
  /** Corpo livre (sem a grade), para listas dentro da seção. */
  bodyClassName?: string;
}) {
  const id = useId();
  return (
    <section data-secao-form="" aria-labelledby={id} className={cn("mx-4 mt-4 min-w-0 overflow-hidden rounded-[10px] bg-card", className)}>
      <div data-secao-titulo="" className="flex min-h-10 min-w-0 items-center gap-2 border-b px-4 py-1.5">
        <h3 id={id} className="min-w-0 flex-1 text-[13px] leading-5 font-semibold">
          {title}
        </h3>
        {action}
      </div>
      {bodyClassName !== undefined ? (
        <div data-secao-corpo="" className={cn("min-w-0 p-4", bodyClassName)}>
          {children}
        </div>
      ) : (
        <div data-secao-corpo="" className="@container min-w-0 p-4">
          <div className={cn("grid grid-cols-1 gap-x-3 gap-y-3", COLUMNS[columns])}>{children}</div>
        </div>
      )}
    </section>
  );
}

export const FORM_LABEL = "text-xs leading-4 font-medium text-foreground/70";

export function FormField({
  label,
  htmlFor,
  required,
  error,
  help,
  span = 1,
  className,
  children,
}: {
  label?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  error?: ReactNode;
  help?: ReactNode;
  span?: keyof typeof SPAN;
  className?: string;
  children: ReactNode;
}) {
  const name = label != null && (
    <>
      {label}
      <span className="hidden lg:inline" aria-hidden>
        :
      </span>
      {required && (
        <span className="ml-0.5 text-destructive" aria-hidden>
          *
        </span>
      )}
    </>
  );
  // No computador (o CampoForm do Conecta): o nome à esquerda, alinhado à direita e com ":", o campo e o aviso à direita.
  const rotulo = cn(FORM_LABEL, "lg:block lg:min-h-[30px] lg:py-[7px] lg:text-right lg:text-[13px] lg:font-normal lg:leading-4 lg:text-pz-t2");
  return (
    <div
      data-campo-form=""
      className={cn(
        "flex min-w-0 flex-col gap-1",
        name ? "lg:grid lg:grid-cols-[var(--pz-rotulo,116px)_minmax(0,1fr)] lg:items-start lg:gap-x-2.5 lg:gap-y-0" : "lg:gap-[5px]",
        SPAN[span],
        className,
      )}
    >
      {name && (
        // No computador o texto de ajuda fica embaixo do nome do campo, na coluna da esquerda (dono, 09/12/2026).
        <div className="contents lg:flex lg:min-w-0 lg:flex-col">
          {htmlFor ? (
            <label data-rotulo="" htmlFor={htmlFor} className={rotulo}>
              {name}
            </label>
          ) : (
            <span data-rotulo="" className={rotulo}>
              {name}
            </span>
          )}
          {help && !error && (
            <p data-ajuda-rotulo="" className="hidden text-right text-xs leading-4 text-muted-foreground lg:-mt-1 lg:block">
              {help}
            </p>
          )}
        </div>
      )}
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-[5px]">
        {children}
        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : help ? (
          <p className={cn("text-xs text-muted-foreground", name && "lg:hidden")}>{help}</p>
        ) : null}
      </div>
    </div>
  );
}

/** Sim/Não no seletor do padrão: trilho cinza, o escolhido branco e levantado, texto na cor de destaque. */
export function YesNo({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid h-[34px] w-full max-w-48 grid-cols-2 gap-0.5 rounded-[4px] bg-foreground/[0.06] p-0.5">
      {[true, false].map((option) => {
        const on = value === option;
        return (
          <button
            key={String(option)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              "rounded-[3px] text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
              on ? "bg-card font-medium text-primary-ink shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_1px_2px_rgb(0_0_0/0.1)]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option ? "Sim" : "Não"}
          </button>
        );
      })}
    </div>
  );
}

/** Caixinha de marcar. */
export function Marcar({
  checked,
  onChange,
  disabled,
  children,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "group flex min-w-0 items-center gap-2 rounded-sm text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
          checked ? "border-primary bg-primary" : "border-muted-foreground/50 bg-card group-hover:border-primary",
        )}
      >
        {checked && <CheckIcon className="size-3 text-primary-foreground" strokeWidth={3} />}
      </span>
      {children}
    </button>
  );
}
