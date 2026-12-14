// Ponte do Hub Elev Muniz com o Google Drive (dono, 11/12/2026).
// Roda na conta Google dona da pasta, como "App da Web" do Apps Script (script.google.com).
// O Hub manda pedidos com a senha abaixo; o script grava, lê, move e renomeia na pasta dos clientes
// e manda o e-mail do pedido de documentos ao cliente:
//   <pasta>/Cliente/Operação/Documento.pdf
//
// Não edite à mão: scripts/ligar-drive.mjs gera este arquivo com a senha e a pasta já preenchidas.

var SENHA = '__SENHA__';
var PASTA = '__PASTA__';
var TIPO_PASTA = 'application/vnd.google-apps.folder';

// Rode esta função uma vez pelo botão Executar: o Google pede a permissão de usar o Drive e de enviar e-mail.
function autorizar() {
  Logger.log('Pasta: ' + DriveApp.getFolderById(PASTA).getName());
  Logger.log('E-mails que ainda dá para mandar hoje: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  var saida;
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.senha !== SENHA) throw new Error('Senha errada.');
    saida = { ok: true, r: executar(p) };
  } catch (erro) {
    saida = { ok: false, erro: String(erro && erro.message ? erro.message : erro) };
  }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}

// Abrir o endereço no navegador só mostra que está no ar.
function doGet() {
  return ContentService.createTextOutput('Ponte do Hub Elev Muniz com o Google Drive: no ar.');
}

function executar(p) {
  switch (p.acao) {
    case 'raiz':
      return DriveApp.getFolderById(PASTA).getName();
    case 'email': {
      // O pedido de documentos ao cliente, mandado pela conta dona do script.
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.para || '')) throw new Error('E-mail do cliente inválido.');
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Acabou o limite de e-mails do Google por hoje.');
      var opcoes = { to: p.para, subject: p.assunto, body: p.texto, htmlBody: p.html, name: p.nome || 'Hub Elev Muniz' };
      if (p.responderPara) opcoes.replyTo = p.responderPara;
      MailApp.sendEmail(opcoes);
      return true;
    }
    case 'salvar':
      return comTrava(function () {
        var pai = pasta(dir(p.caminho), true);
        var nome = base(p.caminho);
        if (arquivosCom(pai, nome).length) throw new Error('Já existe um arquivo com esse nome.');
        var blob = Utilities.newBlob(Utilities.base64Decode(p.conteudo), p.tipo || 'application/octet-stream', nome);
        pai.createFile(blob);
        return true;
      });
    case 'listar': {
      var f = pasta(p.caminho, false);
      return f ? arquivos(f).map(function (a) { return a.getName(); }) : [];
    }
    case 'listarTudo': {
      var raiz = pasta(p.caminho, false);
      var lista = [];
      if (raiz) descer(raiz, p.caminho || '', lista);
      return lista;
    }
    case 'temConteudo': {
      var t = pasta(p.caminho, false);
      return !!t && (arquivos(t).length > 0 || pastas(t).length > 0);
    }
    case 'existe':
      return !!arquivo(p.caminho);
    case 'ler': {
      var a = arquivo(p.caminho);
      if (!a) throw new Error('Arquivo não encontrado no Drive.');
      return Utilities.base64Encode(a.getBlob().getBytes());
    }
    case 'mover':
      return comTrava(function () {
        var a = arquivo(p.de);
        if (!a) throw new Error('Arquivo não encontrado no Drive.');
        var destino = pasta(dir(p.para), true);
        a.moveTo(destino);
        a.setName(base(p.para));
        return true;
      });
    case 'apagar':
      (p.caminhos || []).forEach(function (c) {
        var a = arquivo(c);
        if (a) a.setTrashed(true);
      });
      return true;
    case 'criarPasta':
      return comTrava(function () {
        if (p.caminho) pasta(p.caminho, true);
        return true;
      });
    case 'removerPastaVazia': {
      var v = p.caminho && pasta(p.caminho, false);
      if (v && !arquivos(v).length && !pastas(v).length) v.setTrashed(true);
      return true;
    }
    case 'renomearPasta':
      return comTrava(function () {
        var de = pasta(p.de, false);
        if (!de) return true;
        if (p.de.toLowerCase() !== p.para.toLowerCase() && pasta(p.para, false)) throw new Error('Já existe uma pasta com esse nome.');
        var paiNovo = pasta(dir(p.para), true);
        if (dir(p.de) !== dir(p.para)) de.moveTo(paiNovo);
        de.setName(base(p.para));
        return true;
      });
    default:
      throw new Error('Ação desconhecida: ' + p.acao);
  }
}

// --- Caminhos: "Cliente/Operação/Documento.pdf" ------------------------------------------
function partes(caminho) {
  return String(caminho || '').split('/').filter(function (s) { return s; });
}
function dir(caminho) {
  var s = partes(caminho);
  s.pop();
  return s.join('/');
}
function base(caminho) {
  var s = partes(caminho);
  return s[s.length - 1];
}
function aspas(s) {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function pastas(pai, nome) {
  var q = 'trashed = false' + (nome !== undefined ? " and title = '" + aspas(nome) + "'" : '');
  var it = pai.searchFolders(q);
  var lista = [];
  while (it.hasNext()) lista.push(it.next());
  return lista;
}
function arquivos(pai) {
  var it = pai.searchFiles("trashed = false and mimeType != '" + TIPO_PASTA + "'");
  var lista = [];
  while (it.hasNext()) lista.push(it.next());
  return lista;
}
function arquivosCom(pai, nome) {
  var it = pai.searchFiles("trashed = false and title = '" + aspas(nome) + "' and mimeType != '" + TIPO_PASTA + "'");
  var lista = [];
  while (it.hasNext()) lista.push(it.next());
  return lista;
}

// A pasta do caminho; com criar, cria as que faltarem.
function pasta(caminho, criar) {
  var atual = DriveApp.getFolderById(PASTA);
  var s = partes(caminho);
  for (var i = 0; i < s.length; i++) {
    var achadas = pastas(atual, s[i]);
    if (achadas.length) atual = achadas[0];
    else if (criar) atual = atual.createFolder(s[i]);
    else return null;
  }
  return atual;
}

function arquivo(caminho) {
  var pai = pasta(dir(caminho), false);
  if (!pai) return null;
  var achados = arquivosCom(pai, base(caminho));
  return achados.length ? achados[0] : null;
}

function descer(f, caminho, lista) {
  arquivos(f).forEach(function (a) { lista.push((caminho ? caminho + '/' : '') + a.getName()); });
  pastas(f).forEach(function (p) { descer(p, (caminho ? caminho + '/' : '') + p.getName(), lista); });
}

// Um envio por vez cria pastas: dois envios juntos não criam "Acme Logística" duas vezes.
function comTrava(fn) {
  var trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try {
    return fn();
  } finally {
    trava.releaseLock();
  }
}
