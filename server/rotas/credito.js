import { Router } from 'express';
import { exigir, exigirAdmin, filtroOperacoes, veOperacao } from '../acesso.js';
import { agora, emTransacao, executar, registrarHistorico, todos, um } from '../banco.js';
import { codigoOperacao, operacaoLinha } from '../etapas.js';
import { dataOpcional, falha, inteiro, texto } from '../http.js';
import { veCliente } from './clientes.js';

// Crédito no banco (09/12/2026): propostas, análise de crédito, garantias, compliance, comissões e metas.
// Regra da casa: só o administrador vê tudo; os demais, o que é das operações em que são o consultor
// (e os clientes que cadastraram ou com quem têm operação).
const rotas = Router();

const hoje = () => agora().slice(0, 10);
const num = (v) => (v === null || v === undefined ? null : Number(v));
const cod = (prefixo, id) => `${prefixo}${String(id).padStart(5, '0')}`;

/** Valor em centavos vindo da tela (já em centavos, inteiro e não negativo). */
function centavos(valor, nome, { obrigatorio = false } = {}) {
  if (valor === '' || valor === null || valor === undefined) {
    if (obrigatorio) falha(400, `${nome}: preencha este campo.`);
    return 0;
  }
  const n = Math.round(Number(valor));
  if (!Number.isFinite(n) || n < 0) falha(400, `${nome}: valor inválido.`);
  if (obrigatorio && n === 0) falha(400, `${nome}: preencha este campo.`);
  return n;
}

/** Número com vírgula ou ponto, dentro de um intervalo. */
function decimal(valor, nome, min, max) {
  if (valor === '' || valor === null || valor === undefined) return 0;
  const n = Number(String(valor).replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) falha(400, `${nome}: de ${min} a ${max}.`);
  return Math.round(n * 1000) / 1000;
}

export const TIPOS_GARANTIA = ['Imóvel', 'Veículo', 'Recebíveis', 'Aval', 'Equipamento', 'Aplicação financeira', 'Outra'];

const escolha = (valor, lista, padrao) => (lista.includes(valor) ? valor : padrao);

// Os clientes que o usuário vê (o alias é da tabela clientes).
function filtroClientes(usuario, alias = 'c') {
  if (usuario.admin) return { sql: '1 = 1', p: [] };
  return {
    sql: `(${alias}.criado_por_id = ? or exists (select 1 from operacoes x where x.cliente_id = ${alias}.id and x.consultor_id = ?))`,
    p: [usuario.id, usuario.id],
  };
}

async function clienteVisivel(id, usuario) {
  const c = await um('select * from clientes where id = ?', inteiro(id) ?? 0);
  if (!c || !(await veCliente(usuario, c))) falha(404, 'Cliente não encontrado.');
  return c;
}

async function operacaoVisivel(id, usuario) {
  const o = await um('select * from operacoes where id = ?', inteiro(id) ?? 0);
  if (!o || !veOperacao(usuario, o)) falha(404, 'Operação não encontrada.');
  return o;
}

// --- Listas para os formulários -------------------------------------------------------------------------
// Leve (sem a pasta de cada operação): clientes e operações que o usuário vê, parceiros ativos e, para o
// administrador, os consultores (para as metas).
rotas.get('/credito/opcoes', exigir('credito'), async (req, res) => {
  const fc = filtroClientes(req.usuario);
  const fo = filtroOperacoes(req.usuario);
  res.json({
    clientes: await todos(`select c.id, c.nome from clientes c where c.ativo = 1 and ${fc.sql} order by lower(c.nome)`, ...fc.p),
    operacoes: (await todos(
      `select o.id, o.nome, o.cliente_id, o.situacao, c.nome as cliente_nome from operacoes o join clientes c on c.id = o.cliente_id
        where ${fo.sql} order by o.situacao, lower(c.nome), o.id desc`,
      ...fo.p,
    )).map((o) => ({ ...o, codigo: codigoOperacao(o.id) })),
    parceiros: (await todos('select id, nome, comissao_padrao from parceiros where ativo = 1 order by lower(nome)')).map((p) => ({ ...p, comissao_padrao: num(p.comissao_padrao) })),
    consultores: req.usuario.admin ? await todos('select id, nome from usuarios where ativo = 1 order by lower(nome)') : [],
    tipos_garantia: TIPOS_GARANTIA,
  });
});

// --- Funil ------------------------------------------------------------------------------------------------------
// As operações ativas na etapa em que estão (as etapas vêm das Predefinições de cada operação), com a proposta da vez.
rotas.get('/credito/funil', exigir('credito'), async (req, res) => {
  const f = filtroOperacoes(req.usuario);
  const ops = await todos(
    `select o.*, c.nome as cliente_nome from operacoes o join clientes c on c.id = o.cliente_id where o.situacao = 'ativa' and ${f.sql} order by o.id desc`,
    ...f.p,
  );
  const props = await propostasVisiveis(req.usuario, "o.situacao = 'ativa'");
  const ordem = ['liberada', 'aprovada', 'contraproposta', 'enviada', 'rascunho', 'recusada', 'cancelada'];
  const cartoes = [];
  for (const o of ops) {
    const l = await operacaoLinha(o);
    const p = props.filter((x) => x.operacao_id === o.id).sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao) || b.id - a.id)[0];
    cartoes.push({
      operacao_id: o.id,
      codigo: l.codigo,
      nome: o.nome,
      cliente_id: o.cliente_id,
      cliente_nome: o.cliente_nome,
      consultor_nome: l.consultor_nome,
      etapa_id: o.etapa_id,
      etapa_nome: l.etapa_nome,
      etapa_ordem: l.etapa_ordem,
      etapas: l.etapas.map((e) => ({ id: e.id, nome: e.nome, ordem: e.ordem, final: e.final })),
      dias_na_etapa: l.dias_na_etapa,
      sla: l.sla,
      proposta: p ? { id: p.id, codigo: p.codigo, parceiro_nome: p.parceiro_nome, produto: p.produto, valor_centavos: p.valor_liberado_centavos ?? p.valor_centavos, situacao: p.situacao } : null,
    });
  }
  res.json({ cartoes });
});

// --- Propostas ------------------------------------------------------------------------------------------

export const SITUACOES_PROPOSTA = ['rascunho', 'enviada', 'contraproposta', 'aprovada', 'recusada', 'liberada', 'cancelada'];

const SQL_PROPOSTAS = `
  select p.*, o.nome as operacao_nome, o.cliente_id, o.consultor_id, o.situacao as operacao_situacao,
         c.nome as cliente_nome, u.nome as consultor_nome
    from credito_propostas p
    join operacoes o on o.id = p.operacao_id
    join clientes c on c.id = o.cliente_id
    left join usuarios u on u.id = o.consultor_id`;

const proposta = (p) => ({
  ...p,
  codigo: cod('PR', p.id),
  operacao_codigo: codigoOperacao(p.operacao_id),
  taxa_mensal: num(p.taxa_mensal),
  comissao_pct: num(p.comissao_pct),
  valor_centavos: num(p.valor_centavos),
  valor_liberado_centavos: num(p.valor_liberado_centavos),
  consultor_nome: p.consultor_nome ?? '',
  exemplo: !!p.exemplo,
});

export async function propostasVisiveis(usuario, onde = '1 = 1', ...params) {
  const f = filtroOperacoes(usuario);
  return (await todos(`${SQL_PROPOSTAS} where ${f.sql} and ${onde} order by p.id desc`, ...f.p, ...params)).map(proposta);
}

async function carregarProposta(id, usuario) {
  const p = (await propostasVisiveis(usuario, 'p.id = ?', inteiro(id) ?? 0))[0];
  if (!p) falha(404, 'Proposta não encontrada.');
  return p;
}

rotas.get('/credito/propostas', exigir('credito'), async (req, res) => {
  res.json({ propostas: await propostasVisiveis(req.usuario) });
});

async function lerProposta(req) {
  const o = await operacaoVisivel(req.body.operacao_id, req.usuario);
  const parceiro = inteiro(req.body.parceiro_id) ? await um('select * from parceiros where id = ?', inteiro(req.body.parceiro_id)) : null;
  if (!parceiro) falha(400, 'Parceiro: escolha um parceiro cadastrado.');
  const comissao = req.body.comissao_pct === undefined || req.body.comissao_pct === '' ? num(parceiro.comissao_padrao) : decimal(req.body.comissao_pct, 'Comissão (%)', 0, 100);
  return {
    o,
    operacao_id: o.id,
    parceiro_id: parceiro.id,
    parceiro_nome: parceiro.nome,
    produto: texto(req.body.produto, { max: 120, nome: 'Produto' }),
    valor_centavos: centavos(req.body.valor_centavos, 'Valor', { obrigatorio: true }),
    prazo_meses: Math.min(Math.max(Math.trunc(Number(req.body.prazo_meses) || 0), 0), 600),
    taxa_mensal: decimal(req.body.taxa_mensal, 'Taxa a.m. (%)', 0, 100),
    garantia: texto(req.body.garantia, { max: 60, nome: 'Garantia' }),
    comissao_pct: comissao,
    observacao: texto(req.body.observacao, { max: 2000, nome: 'Observação' }),
    enviada_em: dataOpcional(req.body.enviada_em, 'Enviada em'),
  };
}

rotas.post('/credito/propostas', exigir('credito', 'editar'), async (req, res) => {
  const d = await lerProposta(req);
  const situacao = req.body.situacao === 'rascunho' ? 'rascunho' : 'enviada';
  const t = agora();
  const { lastInsertRowid } = await executar(
    `insert into credito_propostas (operacao_id, parceiro_id, parceiro_nome, produto, valor_centavos, prazo_meses, taxa_mensal, garantia,
       situacao, comissao_pct, enviada_em, observacao, criado_por, criado_em, atualizado_em)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.operacao_id, d.parceiro_id, d.parceiro_nome, d.produto, d.valor_centavos, d.prazo_meses, d.taxa_mensal, d.garantia,
    situacao, d.comissao_pct, situacao === 'enviada' ? (d.enviada_em ?? hoje()) : null, d.observacao, req.usuario.nome, t, t,
  );
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Proposta criada', cliente_id: d.o.cliente_id, operacao_id: d.o.id, detalhe: `${d.parceiro_nome} · ${d.produto}` });
  res.json({ proposta: await carregarProposta(lastInsertRowid, req.usuario) });
});

rotas.put('/credito/propostas/:id', exigir('credito', 'editar'), async (req, res) => {
  const p = await carregarProposta(req.params.id, req.usuario);
  if (p.situacao === 'liberada') falha(409, 'Proposta liberada não muda: a comissão já foi gerada.');
  const d = await lerProposta(req);
  await executar(
    `update credito_propostas set operacao_id = ?, parceiro_id = ?, parceiro_nome = ?, produto = ?, valor_centavos = ?, prazo_meses = ?,
       taxa_mensal = ?, garantia = ?, comissao_pct = ?, enviada_em = coalesce(?, enviada_em), observacao = ?, atualizado_em = ? where id = ?`,
    d.operacao_id, d.parceiro_id, d.parceiro_nome, d.produto, d.valor_centavos, d.prazo_meses, d.taxa_mensal, d.garantia, d.comissao_pct,
    d.enviada_em, d.observacao, agora(), p.id,
  );
  res.json({ proposta: await carregarProposta(p.id, req.usuario) });
});

// A resposta do parceiro: aprovada, recusada ou contraproposta (com as condições novas, se vierem).
rotas.post('/credito/propostas/:id/resposta', exigir('credito', 'editar'), async (req, res) => {
  const p = await carregarProposta(req.params.id, req.usuario);
  if (['liberada', 'cancelada'].includes(p.situacao)) falha(409, 'Esta proposta já foi encerrada.');
  const situacao = escolha(req.body.situacao, ['aprovada', 'recusada', 'contraproposta', 'enviada'], null);
  if (!situacao) falha(400, 'Resposta: escolha aprovada, recusada ou contraproposta.');
  const valor = req.body.valor_centavos ? centavos(req.body.valor_centavos, 'Valor') : p.valor_centavos;
  const taxa = req.body.taxa_mensal !== undefined && req.body.taxa_mensal !== '' ? decimal(req.body.taxa_mensal, 'Taxa a.m. (%)', 0, 100) : p.taxa_mensal;
  const prazo = Math.trunc(Number(req.body.prazo_meses)) || p.prazo_meses;
  await executar(
    `update credito_propostas set situacao = ?, valor_centavos = ?, taxa_mensal = ?, prazo_meses = ?, respondida_em = ?,
       enviada_em = coalesce(enviada_em, ?), atualizado_em = ? where id = ?`,
    situacao, valor, taxa, prazo, situacao === 'enviada' ? null : hoje(), hoje(), agora(), p.id,
  );
  const nome = { aprovada: 'Proposta aprovada', recusada: 'Proposta recusada', contraproposta: 'Contraproposta recebida', enviada: 'Proposta enviada' }[situacao];
  await registrarHistorico({ usuario: req.usuario.nome, acao: nome, cliente_id: p.cliente_id, operacao_id: p.operacao_id, detalhe: p.parceiro_nome });
  res.json({ proposta: await carregarProposta(p.id, req.usuario) });
});

// Liberada: o dinheiro saiu. Gera a comissão (o % do parceiro sobre o liberado) e o repasse do consultor.
rotas.post('/credito/propostas/:id/liberar', exigir('credito', 'editar'), async (req, res) => {
  const p = await carregarProposta(req.params.id, req.usuario);
  if (p.situacao === 'liberada') falha(409, 'Esta proposta já foi liberada.');
  if (['recusada', 'cancelada'].includes(p.situacao)) falha(409, 'Proposta recusada ou cancelada não libera.');
  const liberado = centavos(req.body.valor_liberado_centavos ?? p.valor_centavos, 'Valor liberado', { obrigatorio: true });
  const quando = dataOpcional(req.body.liberada_em, 'Liberada em') ?? hoje();
  const previsao = dataOpcional(req.body.previsao, 'Previsão da comissão');
  const percentual = req.body.comissao_pct !== undefined && req.body.comissao_pct !== '' ? decimal(req.body.comissao_pct, 'Comissão (%)', 0, 100) : p.comissao_pct;
  const consultor = p.consultor_id ? await um('select id, nome, repasse_pct from usuarios where id = ?', p.consultor_id) : null;
  const repassePct = num(consultor?.repasse_pct) ?? 0;
  const valor = Math.round((liberado * percentual) / 100);
  await emTransacao(async () => {
    await executar(
      `update credito_propostas set situacao = 'liberada', valor_liberado_centavos = ?, liberada_em = ?, comissao_pct = ?,
         respondida_em = coalesce(respondida_em, ?), atualizado_em = ? where id = ?`,
      liberado, quando, percentual, quando, agora(), p.id,
    );
    await executar(
      `insert into comissoes (proposta_id, consultor_id, consultor_nome, base_centavos, percentual, valor_centavos, repasse_pct, repasse_centavos, previsao, criado_em)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.id, consultor?.id ?? null, consultor?.nome ?? '', liberado, percentual, valor, repassePct, Math.round((valor * repassePct) / 100), previsao, agora(),
    );
  });
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Crédito liberado', cliente_id: p.cliente_id, operacao_id: p.operacao_id, detalhe: `${p.parceiro_nome} · ${(liberado / 100).toFixed(2)}` });
  res.json({ proposta: await carregarProposta(p.id, req.usuario) });
});

rotas.post('/credito/propostas/:id/cancelar', exigir('credito', 'editar'), async (req, res) => {
  const p = await carregarProposta(req.params.id, req.usuario);
  if (p.situacao === 'liberada') falha(409, 'Proposta liberada não cancela: exclua a comissão antes, pelo administrador.');
  await executar("update credito_propostas set situacao = 'cancelada', atualizado_em = ? where id = ?", agora(), p.id);
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Proposta cancelada', cliente_id: p.cliente_id, operacao_id: p.operacao_id, detalhe: p.parceiro_nome });
  res.json({ proposta: await carregarProposta(p.id, req.usuario) });
});

rotas.delete('/credito/propostas/:id', exigir('credito', 'excluir'), async (req, res) => {
  const p = await carregarProposta(req.params.id, req.usuario);
  if (p.situacao === 'liberada' && !req.usuario.admin) falha(403, 'Proposta liberada (com comissão) só o administrador exclui.');
  await executar('delete from credito_propostas where id = ?', p.id);
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Proposta excluída', cliente_id: p.cliente_id, operacao_id: p.operacao_id, detalhe: p.parceiro_nome });
  res.json({ ok: true });
});

// --- Análise de crédito ------------------------------------------------------------------------------------

const analise = (a) => ({
  ...a,
  codigo: cod('AN', a.id),
  faturamento_centavos: num(a.faturamento_centavos),
  divida_centavos: num(a.divida_centavos),
  lucro_centavos: num(a.lucro_centavos),
  capacidade_centavos: num(a.capacidade_centavos),
  limite_centavos: num(a.limite_centavos),
  // Dívida sobre o faturamento anual, em %.
  endividamento: Number(a.faturamento_centavos) > 0 ? Math.round((Number(a.divida_centavos) / Number(a.faturamento_centavos)) * 100) : null,
  exemplo: !!a.exemplo,
});

rotas.get('/credito/analises', exigir('credito'), async (req, res) => {
  const f = filtroClientes(req.usuario);
  const linhas = await todos(
    `select a.*, c.nome as cliente_nome from credito_analises a join clientes c on c.id = a.cliente_id where ${f.sql} order by a.id desc`,
    ...f.p,
  );
  res.json({ analises: linhas.map(analise) });
});

async function lerAnalise(req) {
  const c = await clienteVisivel(req.body.cliente_id, req.usuario);
  const score = req.body.score === '' || req.body.score === undefined || req.body.score === null ? null : Math.trunc(Number(req.body.score));
  if (score !== null && (!Number.isFinite(score) || score < 0 || score > 1000)) falha(400, 'Score: de 0 a 1000.');
  return {
    c,
    cliente_id: c.id,
    faturamento_centavos: centavos(req.body.faturamento_centavos, 'Faturamento anual'),
    divida_centavos: centavos(req.body.divida_centavos, 'Dívida total'),
    lucro_centavos: centavos(req.body.lucro_centavos, 'Lucro líquido'),
    capacidade_centavos: centavos(req.body.capacidade_centavos, 'Capacidade mensal de pagamento'),
    score,
    restricoes: texto(req.body.restricoes, { max: 200, nome: 'Restrições' }) || 'Nenhuma',
    consultado_em: dataOpcional(req.body.consultado_em, 'Data da consulta') ?? hoje(),
    valida_ate: dataOpcional(req.body.valida_ate, 'Válida até'),
    risco: escolha(req.body.risco, ['Baixo', 'Médio', 'Alto'], 'Médio'),
    limite_centavos: centavos(req.body.limite_centavos, 'Limite sugerido'),
    parecer: texto(req.body.parecer, { max: 4000, nome: 'Parecer' }),
  };
}

const CAMPOS_ANALISE = ['cliente_id', 'faturamento_centavos', 'divida_centavos', 'lucro_centavos', 'capacidade_centavos', 'score', 'restricoes', 'consultado_em', 'valida_ate', 'risco', 'limite_centavos', 'parecer'];

rotas.post('/credito/analises', exigir('credito', 'editar'), async (req, res) => {
  const d = await lerAnalise(req);
  const t = agora();
  await executar(
    `insert into credito_analises (${CAMPOS_ANALISE.join(', ')}, criado_por, criado_em, atualizado_em) values (${CAMPOS_ANALISE.map(() => '?').join(', ')}, ?, ?, ?)`,
    ...CAMPOS_ANALISE.map((k) => d[k]), req.usuario.nome, t, t,
  );
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Análise de crédito registrada', cliente_id: d.c.id, detalhe: `Risco ${d.risco}` });
  res.json({ ok: true });
});

rotas.put('/credito/analises/:id', exigir('credito', 'editar'), async (req, res) => {
  const a = await um('select * from credito_analises where id = ?', inteiro(req.params.id) ?? 0);
  if (!a) falha(404, 'Análise não encontrada.');
  await clienteVisivel(a.cliente_id, req.usuario);
  const d = await lerAnalise(req);
  await executar(
    `update credito_analises set ${CAMPOS_ANALISE.map((k) => `${k} = ?`).join(', ')}, atualizado_em = ? where id = ?`,
    ...CAMPOS_ANALISE.map((k) => d[k]), agora(), a.id,
  );
  res.json({ ok: true });
});

rotas.delete('/credito/analises/:id', exigir('credito', 'excluir'), async (req, res) => {
  const a = await um('select * from credito_analises where id = ?', inteiro(req.params.id) ?? 0);
  if (!a) falha(404, 'Análise não encontrada.');
  await clienteVisivel(a.cliente_id, req.usuario);
  await executar('delete from credito_analises where id = ?', a.id);
  res.json({ ok: true });
});

// --- Garantias -----------------------------------------------------------------------------------------------

const garantia = (g) => {
  const dias = g.laudo_vence ? Math.floor((Date.parse(g.laudo_vence) - Date.parse(hoje())) / 86_400_000) : null;
  let exibida = g.situacao;
  if (g.situacao === 'Vigente' && dias !== null) exibida = dias < 0 ? 'Vencida' : dias <= 30 ? 'Vence em breve' : 'Vigente';
  return { ...g, codigo: cod('GR', g.id), valor_centavos: num(g.valor_centavos), situacao_exibida: exibida, exemplo: !!g.exemplo };
};

rotas.get('/credito/garantias', exigir('credito'), async (req, res) => {
  const f = filtroClientes(req.usuario);
  const linhas = await todos(
    `select g.*, c.nome as cliente_nome, o.nome as operacao_nome from credito_garantias g join clientes c on c.id = g.cliente_id
       left join operacoes o on o.id = g.operacao_id where ${f.sql} order by g.id desc`,
    ...f.p,
  );
  res.json({ garantias: linhas.map(garantia), tipos: TIPOS_GARANTIA });
});

async function lerGarantia(req) {
  const c = await clienteVisivel(req.body.cliente_id, req.usuario);
  let operacaoId = null;
  if (inteiro(req.body.operacao_id)) {
    const o = await operacaoVisivel(req.body.operacao_id, req.usuario);
    if (o.cliente_id !== c.id) falha(400, 'A operação escolhida é de outro cliente.');
    operacaoId = o.id;
  }
  return {
    c,
    cliente_id: c.id,
    operacao_id: operacaoId,
    tipo: escolha(req.body.tipo, TIPOS_GARANTIA, 'Outra'),
    descricao: texto(req.body.descricao, { max: 300, nome: 'Descrição', obrigatorio: true }),
    valor_centavos: centavos(req.body.valor_centavos, 'Valor avaliado'),
    laudo_vence: dataOpcional(req.body.laudo_vence, 'Laudo vence em'),
    situacao: escolha(req.body.situacao, ['Em avaliação', 'Vigente', 'Liberada'], 'Em avaliação'),
    observacao: texto(req.body.observacao, { max: 2000, nome: 'Observação' }),
  };
}

const CAMPOS_GARANTIA = ['cliente_id', 'operacao_id', 'tipo', 'descricao', 'valor_centavos', 'laudo_vence', 'situacao', 'observacao'];

rotas.post('/credito/garantias', exigir('credito', 'editar'), async (req, res) => {
  const d = await lerGarantia(req);
  const t = agora();
  await executar(
    `insert into credito_garantias (${CAMPOS_GARANTIA.join(', ')}, criado_por, criado_em, atualizado_em) values (${CAMPOS_GARANTIA.map(() => '?').join(', ')}, ?, ?, ?)`,
    ...CAMPOS_GARANTIA.map((k) => d[k]), req.usuario.nome, t, t,
  );
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Garantia cadastrada', cliente_id: d.c.id, operacao_id: d.operacao_id, detalhe: `${d.tipo} · ${d.descricao}` });
  res.json({ ok: true });
});

rotas.put('/credito/garantias/:id', exigir('credito', 'editar'), async (req, res) => {
  const g = await um('select * from credito_garantias where id = ?', inteiro(req.params.id) ?? 0);
  if (!g) falha(404, 'Garantia não encontrada.');
  await clienteVisivel(g.cliente_id, req.usuario);
  const d = await lerGarantia(req);
  await executar(
    `update credito_garantias set ${CAMPOS_GARANTIA.map((k) => `${k} = ?`).join(', ')}, atualizado_em = ? where id = ?`,
    ...CAMPOS_GARANTIA.map((k) => d[k]), agora(), g.id,
  );
  res.json({ ok: true });
});

rotas.delete('/credito/garantias/:id', exigir('credito', 'excluir'), async (req, res) => {
  const g = await um('select * from credito_garantias where id = ?', inteiro(req.params.id) ?? 0);
  if (!g) falha(404, 'Garantia não encontrada.');
  await clienteVisivel(g.cliente_id, req.usuario);
  await executar('delete from credito_garantias where id = ?', g.id);
  res.json({ ok: true });
});

// --- Compliance ------------------------------------------------------------------------------------------------

const ITENS_COMPLIANCE = ['kyc', 'listas', 'lgpd', 'scr'];
const ESTADOS = ['Ok', 'Atenção', 'Falta'];

rotas.get('/credito/compliance', exigir('compliance'), async (req, res) => {
  const f = filtroClientes(req.usuario);
  const linhas = await todos(
    `select c.id as cliente_id, c.nome as cliente_nome, k.kyc, k.listas, k.lgpd, k.scr, k.revisar_em, k.observacao, k.atualizado_por, k.atualizado_em
       from clientes c left join credito_compliance k on k.cliente_id = c.id
      where c.ativo = 1 and ${f.sql} order by lower(c.nome)`,
    ...f.p,
  );
  const compliance = linhas.map((l) => {
    const itens = Object.fromEntries(ITENS_COMPLIANCE.map((k) => [k, l[k] ?? 'Falta']));
    const v = Object.values(itens);
    const vencida = l.revisar_em && l.revisar_em < hoje();
    const situacao = !l.atualizado_em ? 'Sem conferência' : v.includes('Falta') ? 'Irregular' : v.includes('Atenção') || vencida ? 'Pendente' : 'Regular';
    return { ...l, ...itens, observacao: l.observacao ?? '', situacao };
  });
  res.json({ compliance });
});

rotas.put('/credito/compliance/:clienteId', exigir('compliance', 'editar'), async (req, res) => {
  const c = await clienteVisivel(req.params.clienteId, req.usuario);
  const d = Object.fromEntries(ITENS_COMPLIANCE.map((k) => [k, escolha(req.body[k], ESTADOS, 'Falta')]));
  const revisar = dataOpcional(req.body.revisar_em, 'Revisar em');
  const obs = texto(req.body.observacao, { max: 2000, nome: 'Observação' });
  await executar(
    `insert into credito_compliance (cliente_id, kyc, listas, lgpd, scr, revisar_em, observacao, atualizado_por, atualizado_em)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)
     on conflict (cliente_id) do update set kyc = excluded.kyc, listas = excluded.listas, lgpd = excluded.lgpd, scr = excluded.scr,
       revisar_em = excluded.revisar_em, observacao = excluded.observacao, atualizado_por = excluded.atualizado_por, atualizado_em = excluded.atualizado_em
     returning cliente_id`,
    c.id, d.kyc, d.listas, d.lgpd, d.scr, revisar, obs, req.usuario.nome, agora(),
  );
  await registrarHistorico({ usuario: req.usuario.nome, acao: 'Compliance revisado', cliente_id: c.id });
  res.json({ ok: true });
});

// --- Comissões -----------------------------------------------------------------------------------------------------

rotas.get('/comissoes', exigir('comissoes'), async (req, res) => {
  const onde = req.usuario.admin ? '1 = 1' : 'k.consultor_id = ?';
  const linhas = await todos(
    `select k.*, p.parceiro_nome, p.operacao_id, p.liberada_em, o.nome as operacao_nome, c.id as cliente_id, c.nome as cliente_nome
       from comissoes k join credito_propostas p on p.id = k.proposta_id join operacoes o on o.id = p.operacao_id join clientes c on c.id = o.cliente_id
      where ${onde} order by k.id desc`,
    ...(req.usuario.admin ? [] : [req.usuario.id]),
  );
  const comissoes = linhas.map((k) => ({
    ...k,
    codigo: cod('CM', k.id),
    proposta_codigo: cod('PR', k.proposta_id),
    base_centavos: num(k.base_centavos),
    percentual: num(k.percentual),
    valor_centavos: num(k.valor_centavos),
    repasse_pct: num(k.repasse_pct),
    repasse_centavos: num(k.repasse_centavos),
    situacao: k.repassada_em || (k.recebida_em && !Number(k.repasse_centavos)) ? 'Concluída' : k.recebida_em ? 'A repassar' : 'A receber',
    exemplo: !!k.exemplo,
  }));
  res.json({ comissoes });
});

// Marcar recebidas (o parceiro pagou) ou repassadas (o consultor recebeu a parte dele). Só o administrador.
for (const [caminho, coluna, precisa] of [['recebida', 'recebida_em', null], ['repassada', 'repassada_em', 'recebida_em']]) {
  rotas.post(`/comissoes/${caminho}`, exigirAdmin, async (req, res) => {
    const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map(inteiro).filter(Boolean);
    if (!ids.length) falha(400, 'Marque pelo menos uma comissão.');
    const quando = dataOpcional(req.body.quando, 'Data') ?? hoje();
    const desfazer = req.body.desfazer === true;
    let n = 0;
    for (const id of ids) {
      const k = await um('select * from comissoes where id = ?', id);
      if (!k) continue;
      if (!desfazer && precisa && !k[precisa]) continue;
      await executar(`update comissoes set ${coluna} = ? where id = ?`, desfazer ? null : quando, id);
      n += 1;
    }
    if (!n) falha(409, caminho === 'repassada' ? 'Só comissão já recebida pode ser repassada.' : 'Nada para marcar.');
    res.json({ ok: true, marcadas: n });
  });
}

rotas.put('/comissoes/:id', exigirAdmin, async (req, res) => {
  const k = await um('select * from comissoes where id = ?', inteiro(req.params.id) ?? 0);
  if (!k) falha(404, 'Comissão não encontrada.');
  const percentual = decimal(req.body.percentual ?? k.percentual, 'Comissão (%)', 0, 100);
  const repassePct = decimal(req.body.repasse_pct ?? k.repasse_pct, 'Repasse (%)', 0, 100);
  const valor = Math.round((Number(k.base_centavos) * percentual) / 100);
  await executar(
    'update comissoes set percentual = ?, valor_centavos = ?, repasse_pct = ?, repasse_centavos = ?, previsao = ? where id = ?',
    percentual, valor, repassePct, Math.round((valor * repassePct) / 100), dataOpcional(req.body.previsao, 'Previsão'), k.id,
  );
  res.json({ ok: true });
});

// --- Metas ---------------------------------------------------------------------------------------------------------

const mesValido = (m) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? '')) ? String(m) : hoje().slice(0, 7));

// Os consultores (quem tem operação ou meta) com a meta do mês e o que liberou nele.
rotas.get('/credito/metas', exigir('credito'), async (req, res) => {
  const mes = mesValido(req.query.mes);
  const quem = req.usuario.admin ? '1 = 1' : 'u.id = ?';
  const consultores = await todos(
    `select u.id, u.nome from usuarios u
      where u.ativo = 1 and ${quem}
        and (exists (select 1 from operacoes o where o.consultor_id = u.id) or exists (select 1 from credito_metas m where m.consultor_id = u.id))
      order by lower(u.nome)`,
    ...(req.usuario.admin ? [] : [req.usuario.id]),
  );
  const metas = [];
  for (const u of consultores) {
    const meta = await um('select valor_centavos from credito_metas where consultor_id = ? and mes = ?', u.id, mes);
    const props = await todos(
      `select p.situacao, p.liberada_em, p.valor_liberado_centavos, p.enviada_em, p.criado_em from credito_propostas p
         join operacoes o on o.id = p.operacao_id where o.consultor_id = ?`,
      u.id,
    );
    const doMes = (d) => !!d && d.slice(0, 7) === mes;
    metas.push({
      consultor_id: u.id,
      consultor: u.nome,
      mes,
      meta_centavos: meta ? num(meta.valor_centavos) : null,
      realizado_centavos: props.filter((p) => p.situacao === 'liberada' && doMes(p.liberada_em)).reduce((t, p) => t + Number(p.valor_liberado_centavos ?? 0), 0),
      propostas: props.filter((p) => doMes(p.enviada_em ?? p.criado_em)).length,
      liberadas: props.filter((p) => p.situacao === 'liberada' && doMes(p.liberada_em)).length,
    });
  }
  res.json({ mes, metas });
});

rotas.put('/credito/metas', exigirAdmin, async (req, res) => {
  const consultor = await um('select id, nome from usuarios where id = ?', inteiro(req.body.consultor_id) ?? 0);
  if (!consultor) falha(404, 'Consultor não encontrado.');
  const mes = mesValido(req.body.mes);
  const valor = centavos(req.body.valor_centavos, 'Meta');
  if (!valor) {
    await executar('delete from credito_metas where consultor_id = ? and mes = ?', consultor.id, mes);
  } else {
    await executar(
      `insert into credito_metas (consultor_id, mes, valor_centavos, atualizado_por, atualizado_em) values (?, ?, ?, ?, ?)
       on conflict (consultor_id, mes) do update set valor_centavos = excluded.valor_centavos, atualizado_por = excluded.atualizado_por, atualizado_em = excluded.atualizado_em`,
      consultor.id, mes, valor, req.usuario.nome, agora(),
    );
  }
  res.json({ ok: true });
});

export default rotas;
