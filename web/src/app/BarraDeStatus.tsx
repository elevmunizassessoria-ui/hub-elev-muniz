import { IdCardIcon, MailIcon, UserIcon } from "lucide-react";

import { APP_NAME } from "@/lib/brand";
import { useUsuario } from "./sessao";

/** A barra de status do Conecta+ (34 px, no pé da janela): quem está usando, a conta, o perfil e a versão. */
export function BarraDeStatus() {
  const usuario = useUsuario();
  const perfil = usuario.admin ? "Administrador" : usuario.perfil_acesso_nome || "Sem perfil";
  return (
    <footer className="hidden h-[34px] md:flex shrink-0 items-center gap-3 overflow-hidden border-t border-pz-linha bg-pz-abas px-4 text-[11px] leading-[14px] whitespace-nowrap text-pz-t2 select-none">
      <span className="inline-flex min-w-0 items-center gap-[5px]">
        <UserIcon className="size-3 shrink-0" aria-hidden />
        Usuário: <b className="truncate font-medium text-pz-t1">{usuario.nome}</b>
      </span>
      <span aria-hidden className="h-3 w-px shrink-0 bg-pz-sep" />
      <span className="inline-flex min-w-0 items-center gap-[5px]">
        <MailIcon className="size-3 shrink-0" aria-hidden />
        Conta: <b className="truncate font-medium text-pz-t1">{usuario.email}</b>
      </span>
      <span aria-hidden className="h-3 w-px shrink-0 bg-pz-sep" />
      <span className="inline-flex min-w-0 items-center gap-[5px]">
        <IdCardIcon className="size-3 shrink-0" aria-hidden />
        Perfil: <b className="truncate font-medium text-pz-t1">{perfil}</b>
      </span>
      <span className="ml-auto">
        {APP_NAME}: <b className="font-medium text-pz-t1">versão {__APP_VERSION__}</b>
      </span>
    </footer>
  );
}
