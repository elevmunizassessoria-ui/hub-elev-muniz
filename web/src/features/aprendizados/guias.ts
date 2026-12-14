import {
  BanknoteIcon,
  CompassIcon,
  FileCheck2Icon,
  FolderKanbanIcon,
  GaugeIcon,
  HandshakeIcon,
  LayersIcon,
  RouteIcon,
  SearchCheckIcon,
  SendIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  UsersIcon,
  UserCogIcon,
  CalculatorIcon,
  FileSignatureIcon,
  type LucideIcon,
} from "lucide-react";

/*
 * Os guias da tela Aprendizados (pedido do dono, 13/12/2026: "bem detalhado, com o passo a passo para usar o sistema").
 * Cada passo pode ter uma foto da tela (`imagem`, o nome do arquivo em assets/aprendizados, sem ".jpg"); o contorno
 * vermelho nas fotos mostra onde clicar. As fotos são dos dados de exemplo, com nomes e e-mails inventados.
 * No texto, **assim** fica em negrito.
 */

export interface Passo {
  texto: string;
  detalhe?: string;
  imagem?: string;
  /** Leva para outro guia ("Ver o guia"). */
  guia?: string;
}

export interface Guia {
  id: string;
  titulo: string;
  resumo: string;
  minutos: number;
  icone: LucideIcon;
  passos: Passo[];
  dica?: string;
  /** O botão "Abrir a tela" no alto do guia. */
  tela?: { label: string; caminho: string };
}

export interface GrupoGuias {
  titulo: string;
  guias: Guia[];
}

export const GRUPOS_GUIAS: GrupoGuias[] = [
  {
    titulo: "Comece por aqui",
    guias: [
      {
        id: "conhecer",
        titulo: "Conhecer a tela",
        resumo: "Onde ficam as abas, os botões, a pesquisa, o menu do seu nome e a barra do celular.",
        minutos: 3,
        icone: CompassIcon,
        passos: [
          {
            texto: "Clique numa **aba** no alto (Painel, Cadastros, Operações, Documentos, Financeiro, Modelos) para abrir o menu dela.",
            detalhe: "Cada aba reúne as telas em grupos. Clique no nome da tela para abrir. A aba da tela aberta fica marcada.",
            imagem: "conhecer-1",
          },
          {
            texto: "Use os **botões da tela**, no alto à direita, na borda da tabela.",
            detalhe: "É ali que ficam Adicionar, Editar, Excluir e os filtros. Os botões de editar e excluir acendem depois que você marca uma linha.",
            imagem: "conhecer-2",
          },
          {
            texto: "Para ir direto a uma tela, clique em **Pesquisar** no meio da barra (ou aperte **Ctrl+K**) e digite o nome.",
            detalhe: "Use as setas para escolher e Enter para abrir.",
            imagem: "conhecer-3",
          },
          {
            texto: "Clique no **seu nome**, no canto direito, para trocar a aparência (claro ou escuro), abrir Meu usuário, Configurações, estes Aprendizados ou sair.",
            imagem: "conhecer-4",
          },
          {
            texto: "**No celular**, as telas principais ficam na barra de baixo (Início, Operações, Clientes, Documentos). Toque em **Menu** para ver todas as outras, a sua conta e a aparência.",
            detalhe: "As listas viram cartões. O botão redondo **+** no canto adiciona. Para marcar, toque na caixa do cartão: as ações aparecem logo acima da barra. Dica: no navegador do celular, use **Adicionar à tela inicial** para abrir o sistema como um aplicativo.",
            imagem: "conhecer-5",
          },
        ],
        dica: "Você só vê as telas que o seu perfil de acesso libera. Se faltar alguma, peça ao administrador.",
      },
      {
        id: "caminho",
        titulo: "O caminho de uma operação",
        resumo: "Do cadastro do cliente até os documentos aprovados, em seis passos.",
        minutos: 2,
        icone: RouteIcon,
        passos: [
          { texto: "**Cadastre o cliente**, com o e-mail e o telefone de quem vai mandar os documentos.", guia: "clientes" },
          { texto: "**Abra a operação** e escolha a predefinição: ela traz a lista de documentos e as etapas com prazo.", guia: "operacao" },
          { texto: "**Peça os documentos**: o sistema gera um link e manda por e-mail para o cliente.", guia: "pedir" },
          { texto: "**O cliente envia** pelo link, no celular ou no computador, sem senha.", guia: "cliente-envia" },
          { texto: "**Aprove ou recuse** cada documento. O recusado volta para o cliente com o motivo.", guia: "aprovar" },
          { texto: "**Mude a etapa** da operação até encerrar. O histórico guarda tudo o que aconteceu.", guia: "acompanhar" },
        ],
        dica: "Os arquivos aprovados ficam guardados na pasta do cliente no Google Drive.",
      },
    ],
  },
  {
    titulo: "Cadastros",
    guias: [
      {
        id: "clientes",
        titulo: "Cadastrar um cliente",
        resumo: "Adicionar a empresa ou pessoa, com o contato que recebe os pedidos.",
        minutos: 3,
        icone: UsersIcon,
        tela: { label: "Abrir Clientes", caminho: "/clientes" },
        passos: [
          { texto: "Abra **Cadastros › Clientes** e clique em **Adicionar cliente**.", imagem: "clientes-1" },
          {
            texto: "Preencha os dados e clique em **Salvar**.",
            detalhe: "O e-mail é para onde vai o link dos documentos. Com o telefone, o link também pode ir pelo WhatsApp.",
            imagem: "clientes-2",
          },
          {
            texto: "Clique no nome do cliente na lista para abrir a **ficha**: dados, operações e documentos dele.",
            imagem: "clientes-3",
          },
        ],
        dica: "Para corrigir um cadastro, marque a linha e clique em Editar cliente.",
      },
      {
        id: "parceiros",
        titulo: "Cadastrar um parceiro",
        resumo: "Bancos, fundos e financeiras para onde vão as propostas.",
        minutos: 2,
        icone: HandshakeIcon,
        tela: { label: "Abrir Parceiros", caminho: "/parceiros" },
        passos: [
          { texto: "Abra **Cadastros › Parceiros** e clique em **Adicionar parceiro**.", imagem: "parceiros-1" },
          {
            texto: "Preencha o nome, o contato e a comissão combinada, e clique em **Salvar**.",
            detalhe: "O parceiro aparece na hora de criar uma proposta.",
            imagem: "parceiros-2",
          },
        ],
      },
    ],
  },
  {
    titulo: "Operações e documentos",
    guias: [
      {
        id: "operacao",
        titulo: "Abrir uma operação",
        resumo: "Criar a operação do cliente com a lista de documentos e as etapas.",
        minutos: 3,
        icone: FolderKanbanIcon,
        tela: { label: "Abrir Operações", caminho: "/operacoes" },
        passos: [
          { texto: "Abra **Operações › Operações** e clique em **Adicionar operação**.", imagem: "operacao-1" },
          {
            texto: "Escolha o **cliente**, dê um **nome** à operação e escolha a **predefinição**.",
            detalhe: "A predefinição já traz os documentos que essa operação exige e as etapas com prazo. Escolha também o consultor responsável.",
            imagem: "operacao-2",
          },
          {
            texto: "Clique na operação na lista para abrir a **página dela**.",
            detalhe: "No alto, as etapas com o prazo e os botões. Embaixo, o crédito da operação, os documentos por grupo (com o estado de cada um) e o histórico. Documentos exigidos muda a lista de documentos.",
            imagem: "operacao-3",
          },
        ],
        dica: "Se a operação não tiver predefinição, a página mostra como escolher uma ou marcar os documentos um a um.",
      },
      {
        id: "pedir",
        titulo: "Pedir documentos ao cliente",
        resumo: "Gerar o link e mandar por e-mail, WhatsApp ou como preferir.",
        minutos: 3,
        icone: SendIcon,
        passos: [
          { texto: "Na página da operação, clique em **Pedir documentos**.", imagem: "pedir-1" },
          {
            texto: "Marque os documentos que quer pedir. Se quiser, escreva um **recado** para o cliente.",
            detalhe: "Os documentos que já estão aprovados ou esperando aprovação ficam travados.",
            imagem: "pedir-2",
          },
          {
            texto: "Clique em **Pedir e enviar e-mail**. Se o cliente não tiver e-mail, o botão é **Gerar link**.",
            detalhe: "Se já houver um pedido aberto, os documentos novos entram nele, com o mesmo link.",
          },
          {
            texto: "Na janela **Link pronto**, copie o link, copie a mensagem pronta ou mande pelo **WhatsApp**.",
            detalhe: "O link vale até a data mostrada. Dá para mandar o e-mail de novo dali.",
            imagem: "pedir-3",
          },
          {
            texto: "Acompanhe em **Documentos › Pedidos ao cliente**: marque o pedido para ver o link, copiar, renovar o prazo ou cancelar.",
            detalhe: "Na página da operação, a faixa Pedido aberto tem os mesmos botões: Copiar link, WhatsApp, Ver link, Renovar prazo e Cancelar.",
            imagem: "pedir-4",
          },
        ],
        dica: "Se cancelar um pedido, o link para de funcionar. O que o cliente já mandou continua guardado.",
      },
      {
        id: "cliente-envia",
        titulo: "Como o cliente envia",
        resumo: "O que o cliente vê ao abrir o link, para você explicar a ele.",
        minutos: 2,
        icone: SmartphoneIcon,
        passos: [
          {
            texto: "O cliente abre o link no **celular ou no computador**. Não precisa de senha nem de cadastro.",
            detalhe: "Ele vê o nome da sua empresa, o recado e a lista de documentos pedidos.",
            imagem: "portal-1",
          },
          {
            texto: "Em cada documento, ele toca em **Tirar foto ou escolher arquivo**. Quando é frente e verso, aparecem os dois.",
            detalhe: "Se o documento tem validade, ele informa a data. Aceita PDF, PNG e JPEG.",
            imagem: "portal-2",
          },
          {
            texto: "Depois de enviar tudo, ele vê **Tudo certo!**. Os arquivos chegam na tela de Aprovação.",
          },
        ],
        dica: "Se o link venceu, renove o prazo em Pedidos ao cliente e mande de novo.",
      },
      {
        id: "aprovar",
        titulo: "Aprovar ou recusar documentos",
        resumo: "Conferir o que o cliente mandou e dar a resposta.",
        minutos: 3,
        icone: FileCheck2Icon,
        tela: { label: "Abrir Aprovação", caminho: "/documentos/aprovacao" },
        passos: [
          { texto: "Abra **Documentos › Aprovação**. A lista mostra tudo o que os clientes enviaram e espera resposta.", imagem: "aprovar-1" },
          { texto: "Clique no ícone de abrir ao lado do arquivo para conferir se está legível, completo e dentro da validade.", detalhe: "Abrir pasta mostra a pasta do cliente no Google Drive." },
          {
            texto: "Clique em **Aprovar**. Se o documento tem validade, informe a data de vencimento.",
            detalhe: "O documento aprovado vai para a pasta do cliente no Google Drive.",
          },
          {
            texto: "Se algo estiver errado, clique em **Recusar** e escreva o motivo.",
            detalhe: "O cliente vê o motivo e pode mandar de novo pelo mesmo link.",
            imagem: "aprovar-2",
          },
        ],
        dica: "Na página da operação, Versões mostra todos os envios de um documento, inclusive os recusados.",
      },
      {
        id: "acompanhar",
        titulo: "Acompanhar a operação",
        resumo: "Filtros, mudança de etapa, transferência e encerramento.",
        minutos: 3,
        icone: GaugeIcon,
        tela: { label: "Abrir Operações", caminho: "/operacoes" },
        passos: [
          {
            texto: "Na lista de **Operações**, use os números do alto e os filtros de situação, consultor e etapa.",
            imagem: "acompanhar-1",
          },
          {
            texto: "Na página da operação, clique em **Mudar de etapa** quando ela avançar.",
            detalhe: "Cada etapa tem um prazo. O Painel de prazos (SLA) mostra o que está atrasado.",
            imagem: "acompanhar-2",
          },
          {
            texto: "Para passar a operação para outro consultor, clique em **Transferir** e escreva o motivo.",
            detalhe: "As transferências ficam em Operações › Transferências.",
            imagem: "acompanhar-3",
          },
          {
            texto: "Para encerrar ou reabrir, use o menu **Mais ações** (os três pontos) na página da operação.",
            detalhe: "O histórico registra cada mudança, com a data e quem fez.",
          },
        ],
      },
    ],
  },
  {
    titulo: "Crédito",
    guias: [
      {
        id: "propostas",
        titulo: "Propostas aos parceiros",
        resumo: "Registrar a proposta, a resposta do parceiro e a liberação.",
        minutos: 4,
        icone: FileSignatureIcon,
        tela: { label: "Abrir Propostas", caminho: "/operacoes/propostas" },
        passos: [
          { texto: "Abra **Operações › Propostas** e clique em **Adicionar proposta**.", imagem: "propostas-1" },
          {
            texto: "Escolha a operação e o parceiro e preencha as **condições**: valor, prazo, taxa ao mês, garantia e comissão.",
            imagem: "propostas-2",
          },
          {
            texto: "Quando o parceiro responder, marque a proposta e clique em **Registrar resposta**: Aprovada, Recusada ou Contraproposta.",
            detalhe: "Na aprovada, informe o valor aprovado, a taxa e o prazo.",
          },
          {
            texto: "Quando o dinheiro sair, clique em **Marcar liberada** e informe o valor, a data e a previsão de recebimento da comissão.",
            detalhe: "A comissão entra sozinha em Financeiro › Comissões.",
          },
        ],
      },
      {
        id: "analise",
        titulo: "Análise de crédito",
        resumo: "Números da empresa, consultas e o parecer de risco.",
        minutos: 3,
        icone: SearchCheckIcon,
        tela: { label: "Abrir Análise", caminho: "/operacoes/analise" },
        passos: [
          { texto: "Abra **Operações › Análise** e clique em **Adicionar análise**.", imagem: "analise-1" },
          {
            texto: "Preencha o **financeiro** (faturamento, dívida, lucro e capacidade mensal), as **consultas** (score e restrições) e o **parecer** (risco e limite sugerido).",
            imagem: "analise-2",
          },
          {
            texto: "Quando a consulta vencer, marque a análise e clique em **Nova consulta**.",
            detalhe: "O campo Válida até avisa quando a consulta fica velha.",
          },
        ],
      },
      {
        id: "riscos",
        titulo: "Garantias e compliance",
        resumo: "Bens dados em garantia e as conferências do cliente.",
        minutos: 3,
        icone: ShieldCheckIcon,
        tela: { label: "Abrir Garantias", caminho: "/operacoes/garantias" },
        passos: [
          {
            texto: "Em **Operações › Garantias**, clique em **Adicionar garantia**: tipo, situação, valor avaliado e quando o laudo vence.",
            imagem: "garantias-1",
          },
          {
            texto: "Em **Operações › Compliance**, acompanhe as conferências de cada cliente: cadastro (KYC), PEP e listas, consentimento LGPD e autorização SCR.",
            detalhe: "Clique em Registrar revisão e escolha a data da próxima em Revisar em.",
            imagem: "compliance-1",
          },
        ],
      },
      {
        id: "simulador",
        titulo: "Simulador e funil",
        resumo: "Calcular a parcela e ver as operações por fase.",
        minutos: 2,
        icone: CalculatorIcon,
        tela: { label: "Abrir Simulador", caminho: "/operacoes/simulador" },
        passos: [
          {
            texto: "No **Simulador**, digite o valor, o prazo e a taxa e escolha **Price** ou **SAC** para ver as parcelas.",
            imagem: "simulador-1",
          },
          { texto: "No **Funil**, as operações aparecem por fase do crédito, para ver onde cada uma está.", imagem: "funil-1" },
        ],
      },
    ],
  },
  {
    titulo: "Painel e financeiro",
    guias: [
      {
        id: "painel",
        titulo: "Painel, prazos e metas",
        resumo: "Os números do mês, o que está atrasado e a meta de cada consultor.",
        minutos: 3,
        icone: GaugeIcon,
        tela: { label: "Abrir o Painel", caminho: "/painel" },
        passos: [
          { texto: "O **Painel** mostra os números gerais: operações, documentos e crédito.", imagem: "painel-1" },
          {
            texto: "Em **Painel › Prazos (SLA)**, veja o que está no prazo, perto do prazo ou fora do prazo, por consultor, processo ou etapa.",
            imagem: "sla-1",
          },
          {
            texto: "Em **Painel › Metas**, clique em **Definir meta**: consultor, mês e o valor liberado esperado.",
            detalhe: "Use Mês anterior e Próximo mês para comparar.",
            imagem: "metas-1",
          },
        ],
      },
      {
        id: "financeiro",
        titulo: "Receitas, despesas e comissões",
        resumo: "Lançar o que entra e o que sai, e acompanhar as comissões.",
        minutos: 4,
        icone: BanknoteIcon,
        tela: { label: "Abrir o Financeiro", caminho: "/financeiro" },
        passos: [
          { texto: "**Financeiro › Visão geral** mostra o saldo do mês, o que está a receber e a pagar.", imagem: "financeiro-1" },
          {
            texto: "Em **Receitas** ou **Despesas**, clique em **Adicionar** e preencha a descrição, o valor, a categoria e o vencimento.",
            detalhe: "Ligue o lançamento a uma operação para saber de onde veio.",
            imagem: "financeiro-2",
          },
          {
            texto: "Em **Comissões**, acompanhe o que o parceiro vai pagar e o que você repassa. Use **Marcar recebida** e **Marcar repassada**.",
            imagem: "comissoes-1",
          },
        ],
      },
    ],
  },
  {
    titulo: "Administração",
    guias: [
      {
        id: "modelos",
        titulo: "Predefinições e documentos base",
        resumo: "Montar a lista de documentos e as etapas de cada tipo de operação.",
        minutos: 4,
        icone: LayersIcon,
        tela: { label: "Abrir Predefinições", caminho: "/operacoes/predefinicoes" },
        passos: [
          {
            texto: "Em **Modelos › Documentos base**, clique em **Adicionar documento**: nome, grupo, se é frente e verso e se tem validade.",
            detalhe: "São os documentos que podem ser pedidos aos clientes.",
            imagem: "docbase-1",
          },
          {
            texto: "Em **Modelos › Predefinições**, clique em **Adicionar predefinição** e dê um nome (por exemplo, Capital de giro).",
            imagem: "predef-1",
          },
          {
            texto: "Marque os documentos que essa operação exige e monte as **etapas e prazos**, com Subir e Descer para mudar a ordem.",
            detalhe: "Os prazos das etapas alimentam o painel de prazos (SLA).",
          },
        ],
      },
      {
        id: "usuarios",
        titulo: "Usuários e perfis de acesso",
        resumo: "Quem entra no sistema e o que cada pessoa pode ver e fazer.",
        minutos: 3,
        icone: UserCogIcon,
        tela: { label: "Abrir Usuários", caminho: "/configuracoes/usuarios" },
        passos: [
          {
            texto: "Em **Configurações › Usuários**, clique em **Novo usuário**: nome, e-mail e perfil de acesso.",
            detalhe: "Com Convite ligado, a pessoa recebe um e-mail com o link para criar a própria senha (vale 7 dias). Se o e-mail não sair, o sistema mostra o link para copiar e mandar pelo WhatsApp.",
            imagem: "usuarios-1",
          },
          {
            texto: "Em **Perfis de acesso**, escolha o que cada perfil pode ver, editar e excluir em cada tela.",
            imagem: "perfis-1",
          },
          {
            texto: "Em **Sistema e aparência**, ajuste o nome da empresa, os arquivos aceitos e o prazo dos links.",
            imagem: "config-1",
          },
        ],
        dica: "Esqueceu a senha? Na tela de login, clique em Esqueci a senha: o link para criar uma senha nova chega por e-mail e vale 1 hora. O administrador também pode abrir o usuário e clicar em Mandar link de senha nova.",
      },
    ],
  },
];

export const TODOS_GUIAS: Guia[] = GRUPOS_GUIAS.flatMap((g) => g.guias);
