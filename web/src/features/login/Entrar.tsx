import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { EyeIcon, EyeOffIcon, MailCheckIcon } from "lucide-react";

import logoEscuro from "@/assets/marca/logo-escuro.png";
import { AppLogo } from "@/components/AppMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { CHAVE_SESSAO, useSair } from "@/app/sessao";
import { useForcarClaro } from "@/app/theme";
import { api } from "@/lib/api";
import { APP_NAME } from "@/lib/brand";

/** Os três passos do painel da esquerda (o primeiro em destaque, como no modelo pedido pelo dono, 13/12/2026). */
// Textos curtos: cada um cabe numa linha só, sem quebra (dono, 14/12/2026).
const PASSOS = ["Cadastre o cliente", "Conduza a operação", "Libere o crédito"];

/**
 * A tela de entrada em duas metades (pedido do dono, 13/12/2026): à esquerda, um painel escuro com brilho dourado,
 * a marca e os passos; à direita, o formulário com o título no meio. No celular só aparece o formulário.
 * Sempre no tema claro (dono, 14/12/2026).
 */
function Cartao({ children, onSubmit, aviso, titulo }: { children: ReactNode; onSubmit: () => void; aviso?: ReactNode; titulo: string }) {
  useForcarClaro();
  return (
    <div className="grid h-full overflow-auto bg-card p-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside
        aria-hidden
        className="relative hidden min-h-[560px] flex-col overflow-hidden rounded-[28px] p-10 text-white lg:flex xl:p-12"
        style={{
          background:
            "radial-gradient(55% 50% at 25% 20%, rgb(255 205 70 / 0.75), transparent 72%)," +
            "radial-gradient(50% 45% at 90% 75%, rgb(240 160 0 / 0.6), transparent 72%)," +
            "radial-gradient(40% 35% at 5% 100%, rgb(200 120 0 / 0.55), transparent 72%)," +
            "linear-gradient(150deg, #5a3a00 0%, #2a1a02 50%, #120c02 100%)",
        }}
      >
        <img src={logoEscuro} alt="" draggable={false} className="h-14 w-auto self-start brightness-0 invert xl:h-16" />

        <div className="mt-auto flex flex-col gap-5">
          <span className="self-start rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium backdrop-blur-sm">Inteligência Financeira</span>
          <h2 className="text-[clamp(1.75rem,2.6vw,3rem)] leading-[1.1] font-semibold tracking-tight whitespace-nowrap">Seus clientes em um só lugar</h2>
          <p className="text-base whitespace-nowrap text-white/80">Crédito, operações, documentos e financeiro.</p>
          <ol className="mt-4 grid grid-cols-3 gap-3">
            {PASSOS.map((passo, i) => (
              <li
                key={passo}
                className={
                  i === 0
                    ? "flex min-h-28 min-w-0 flex-col justify-between gap-6 rounded-2xl bg-white p-3 text-[#1a1400] shadow-lg xl:p-4"
                    : "flex min-h-28 min-w-0 flex-col justify-between gap-6 rounded-2xl border border-white/20 bg-white/10 p-3 text-white/85 backdrop-blur-sm xl:p-4"
                }
              >
                <span
                  className={
                    i === 0
                      ? "grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                      : "grid size-7 place-items-center rounded-full border border-white/50 text-xs font-medium"
                  }
                >
                  {i + 1}
                </span>
                <span className="text-[clamp(11px,0.95vw,14px)] font-medium whitespace-nowrap">{passo}</span>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <main className="flex min-h-full items-center justify-center px-4 py-10 sm:px-8">
        <form
          noValidate
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            onSubmit();
          }}
          className="flex w-full max-w-[380px] flex-col gap-5"
        >
          <AppLogo label={APP_NAME} completo className="h-20 self-center lg:hidden" />
          <h1 className="text-center text-3xl font-semibold tracking-tight">{titulo}</h1>
          {aviso}
          {children}
        </form>
      </main>
    </div>
  );
}

/** A caixa de texto do modelo: fundo cinza, sem borda, mais alta. */
const CAIXA = "h-12 rounded-xl border-transparent bg-muted px-4 text-sm shadow-none focus-visible:bg-background dark:bg-muted";

function Campo({ id, label, children, dica }: { id: string; label: string; children: ReactNode; dica?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-semibold">
        {label}
      </Label>
      {children}
      {dica && <p className="text-xs text-muted-foreground">{dica}</p>}
    </div>
  );
}

/** Senha com o olho para mostrar o que foi digitado. */
function CaixaSenha({ id, valor, mudar, autoComplete, autoFocus }: { id: string; valor: string; mudar: (v: string) => void; autoComplete: string; autoFocus?: boolean }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={ver ? "text" : "password"}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        className={`${CAIXA} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-label={ver ? "Esconder a senha" : "Mostrar a senha"}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground"
      >
        {ver ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
      </button>
    </div>
  );
}

/** O botão grande e amarelo do formulário. */
const BOTAO = "h-12 rounded-xl text-base font-semibold";

/** Os links de texto embaixo do botão ("Esqueci a senha", "Voltar para o login"). */
const LINK = "self-center rounded-sm text-sm font-medium text-primary-ink underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

/** Esqueci a senha (dono, 14/12/2026): o link de trocar vai para o e-mail e vale 1 hora. */
function EsqueciASenha({ voltar }: { voltar: () => void }) {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const enviar = async () => {
    setErro("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErro("Digite o seu e-mail.");
    setOcupado(true);
    try {
      await api("/sessao/esqueci", { corpo: { email: email.trim() } });
      setEnviado(true);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  if (enviado)
    return (
      <Cartao titulo="Confira o seu e-mail" onSubmit={voltar}>
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/15 text-primary-ink">
            <MailCheckIcon className="size-7" />
          </span>
          <p className="text-sm text-muted-foreground">
            Se <strong className="font-semibold text-foreground">{email.trim()}</strong> tiver cadastro, o link para criar uma senha nova chega em alguns minutos. Ele vale 1 hora.
          </p>
          <p className="text-xs text-muted-foreground">Não chegou? Veja a caixa de spam ou peça de novo.</p>
        </div>
        <Button type="submit" className={BOTAO}>
          Voltar para o login
        </Button>
      </Cartao>
    );

  return (
    <Cartao
      titulo="Esqueci a senha"
      onSubmit={enviar}
      aviso={<p className="-mt-2 text-center text-sm text-muted-foreground">Digite o seu e-mail. Mandamos um link para você criar uma senha nova.</p>}
    >
      <Campo id="esq-email" label="E-mail">
        <Input id="esq-email" type="email" autoFocus autoComplete="username" placeholder="nome@empresa.com.br" value={email} onChange={(e) => setEmail(e.target.value)} className={CAIXA} />
      </Campo>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={ocupado} className={BOTAO}>
        {ocupado && <Spinner data-icon="inline-start" />}
        Enviar link
      </Button>
      <button type="button" onClick={voltar} className={LINK}>
        Voltar para o login
      </button>
    </Cartao>
  );
}

/**
 * O link de senha que chega por e-mail ("#/senha/<token>"): o convite do usuário novo ou o "esqueci a senha".
 * A pessoa cria a senha e já entra no sistema.
 */
export function DefinirSenha({ token }: { token: string }) {
  const qc = useQueryClient();
  const info = useQuery({
    queryKey: ["link-senha", token],
    queryFn: () => api<{ nome: string; email: string; tipo: "convite" | "recuperar" }>(`/sessao/link-senha/${token}`),
    retry: false,
  });
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const irParaOInicio = () => window.location.replace(`${window.location.pathname}${window.location.search}#/`);

  const enviar = async () => {
    setErro("");
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (senha !== repetir) return setErro("As senhas não são iguais.");
    setOcupado(true);
    try {
      await api(`/sessao/link-senha/${token}`, { corpo: { senha } });
      await qc.invalidateQueries({ queryKey: CHAVE_SESSAO });
      irParaOInicio();
    } catch (e) {
      setErro((e as Error).message);
      setOcupado(false);
    }
  };

  if (info.isPending)
    return (
      <Cartao titulo="Carregando" onSubmit={() => {}}>
        <div className="grid place-items-center py-6">
          <Spinner />
        </div>
      </Cartao>
    );

  if (info.isError)
    return (
      <Cartao titulo="Link sem validade" onSubmit={irParaOInicio}>
        <p className="-mt-2 text-center text-sm text-muted-foreground">{(info.error as Error).message}</p>
        <p className="text-center text-sm text-muted-foreground">No login, clique em Esqueci a senha para receber outro link.</p>
        <Button type="submit" className={BOTAO}>
          Ir para o login
        </Button>
      </Cartao>
    );

  const { nome, email, tipo } = info.data;
  const primeiro = nome.trim().split(/\s+/)[0];
  return (
    <Cartao
      titulo={tipo === "convite" ? "Crie a sua senha" : "Crie uma senha nova"}
      onSubmit={enviar}
      aviso={
        <p className="-mt-2 text-center text-sm text-muted-foreground">
          {tipo === "convite" ? `Olá, ${primeiro}! Crie a sua senha para entrar no sistema.` : `Olá, ${primeiro}! Escolha a sua senha nova.`}
        </p>
      }
    >
      <Campo id="def-email" label="E-mail">
        <Input id="def-email" type="email" readOnly autoComplete="username" value={email} className={`${CAIXA} text-muted-foreground`} />
      </Campo>
      <Campo id="def-senha" label="Senha" dica="Pelo menos 8 caracteres.">
        <CaixaSenha id="def-senha" autoFocus autoComplete="new-password" valor={senha} mudar={setSenha} />
      </Campo>
      <Campo id="def-repetir" label="Repita a senha">
        <CaixaSenha id="def-repetir" autoComplete="new-password" valor={repetir} mudar={setRepetir} />
      </Campo>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={ocupado} className={BOTAO}>
        {ocupado && <Spinner data-icon="inline-start" />}
        Salvar senha e entrar
      </Button>
    </Cartao>
  );
}

export function Entrar({ primeiroAcesso }: { primeiroAcesso: boolean }) {
  const [esqueci, setEsqueci] = useState(false);
  if (esqueci) return <EsqueciASenha voltar={() => setEsqueci(false)} />;
  return <FormEntrar primeiroAcesso={primeiroAcesso} esqueci={() => setEsqueci(true)} />;
}

function FormEntrar({ primeiroAcesso, esqueci }: { primeiroAcesso: boolean; esqueci: () => void }) {
  const qc = useQueryClient();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    setErro("");
    if (primeiroAcesso) {
      if (!nome.trim()) return setErro("Escreva o seu nome.");
      if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
      if (senha !== repetir) return setErro("As senhas não são iguais.");
    }
    setOcupado(true);
    try {
      await api(primeiroAcesso ? "/sessao/primeiro-acesso" : "/sessao/entrar", { corpo: { nome, email, senha } });
      await qc.invalidateQueries({ queryKey: CHAVE_SESSAO });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Cartao
      onSubmit={enviar}
      titulo={primeiroAcesso ? "Primeiro acesso" : "Entrar"}
      aviso={
        primeiroAcesso && (
          <p className="-mt-2 text-center text-sm text-muted-foreground">Crie o administrador do sistema. Depois ele cadastra os outros usuários.</p>
        )
      }
    >
      {primeiroAcesso && (
        <Campo id="nome" label="Nome">
          <Input id="nome" autoFocus autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} className={CAIXA} />
        </Campo>
      )}
      <Campo id="email" label="E-mail">
        <Input id="email" type="email" autoFocus={!primeiroAcesso} autoComplete="username" placeholder="nome@empresa.com.br" value={email} onChange={(e) => setEmail(e.target.value)} className={CAIXA} />
      </Campo>
      <Campo id="senha" label="Senha" dica={primeiroAcesso ? "Pelo menos 8 caracteres." : undefined}>
        <CaixaSenha id="senha" autoComplete={primeiroAcesso ? "new-password" : "current-password"} valor={senha} mudar={setSenha} />
      </Campo>
      {primeiroAcesso && (
        <Campo id="repetir" label="Repita a senha">
          <CaixaSenha id="repetir" autoComplete="new-password" valor={repetir} mudar={setRepetir} />
        </Campo>
      )}
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={ocupado} className={BOTAO}>
        {ocupado && <Spinner data-icon="inline-start" />}
        {primeiroAcesso ? "Criar administrador e entrar" : "Entrar"}
      </Button>
      {!primeiroAcesso && (
        <button type="button" onClick={esqueci} className={LINK}>
          Esqueci a senha
        </button>
      )}
    </Cartao>
  );
}

/** Depois que o administrador define uma senha nova, a pessoa troca por uma só dela. */
export function TrocarSenhaObrigatoria() {
  const qc = useQueryClient();
  const sair = useSair();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    setErro("");
    if (nova.length < 8) return setErro("A senha nova precisa ter pelo menos 8 caracteres.");
    if (nova !== repetir) return setErro("As senhas novas não são iguais.");
    setOcupado(true);
    try {
      await api("/sessao/senha", { metodo: "PUT", corpo: { senha_atual: atual, nova_senha: nova } });
      await qc.invalidateQueries({ queryKey: CHAVE_SESSAO });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  return (
    <Cartao
      onSubmit={enviar}
      titulo="Crie a sua senha"
      aviso={<p className="-mt-2 text-center text-sm text-muted-foreground">Troque a senha que você recebeu por uma só sua.</p>}
    >
      <Campo id="atual" label="Senha que você recebeu">
        <CaixaSenha id="atual" autoFocus autoComplete="current-password" valor={atual} mudar={setAtual} />
      </Campo>
      <Campo id="nova" label="Senha nova" dica="Pelo menos 8 caracteres.">
        <CaixaSenha id="nova" autoComplete="new-password" valor={nova} mudar={setNova} />
      </Campo>
      <Campo id="repetir" label="Repita a senha nova">
        <CaixaSenha id="repetir" autoComplete="new-password" valor={repetir} mudar={setRepetir} />
      </Campo>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={ocupado} className={BOTAO}>
        {ocupado && <Spinner data-icon="inline-start" />}
        Salvar senha
      </Button>
      <button type="button" onClick={() => void sair()} className="text-center text-xs text-muted-foreground underline-offset-4 hover:underline">
        Sair
      </button>
    </Cartao>
  );
}
