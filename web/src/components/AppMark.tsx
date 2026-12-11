import logoCompletoEscuro from "@/assets/marca/logo-completo-escuro.png";
import logoEscuro from "@/assets/marca/logo-escuro.png";
import simbolo from "@/assets/marca/simbolo.png";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * A marca da Elev Muniz (arte original, fundo transparente), em silhueta (pedido do dono, 09/12/2026):
 * toda preta no tema claro e toda branca no escuro. A altura vem da classe (h-6, h-8...).
 */

/** O símbolo (o "M" dourado) sozinho. */
export function AppIcon({ className }: { className?: string }) {
  return <img src={simbolo} alt="" aria-hidden className={cn("block aspect-square w-auto shrink-0 object-contain", className)} />;
}

/** Símbolo + "elev Muniz". Com `completo`, também "Inteligência Financeira" embaixo. */
export function AppLogo({ className, label = APP_NAME, completo = false }: { className?: string; label?: string; completo?: boolean }) {
  const escuro = completo ? logoCompletoEscuro : logoEscuro;
  return (
    <span role="img" aria-label={label} className={cn("inline-flex shrink-0", className)}>
      <img src={escuro} alt="" aria-hidden draggable={false} className="block h-full w-auto brightness-0 dark:invert" />
    </span>
  );
}
