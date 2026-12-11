// Liga o Hub ao Google Drive pela ponte do Apps Script (scripts/drive/Codigo.gs).
//
// 1º passo:  node scripts/ligar-drive.mjs
//    Cria a senha da ponte (guardada no .env) e gera dados/drive/Codigo.gs, pronto para colar
//    em script.google.com com a conta dona da pasta.
// 2º passo:  node scripts/ligar-drive.mjs https://script.google.com/macros/s/.../exec
//    Guarda o endereço do script publicado no .env e confere que ele abre a pasta.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { guardaDrive } from '../server/drive.js';

// A pasta que o dono passou (11/12/2026): drive.google.com/drive/folders/1I988zynQgIbga-SozwkfmgcUwJt_nbcX
const PASTA = '1I988zynQgIbga-SozwkfmgcUwJt_nbcX';
const raiz = path.resolve(import.meta.dirname, '..');
const arquivoEnv = path.join(raiz, '.env');

const lerEnv = () => (fs.existsSync(arquivoEnv) ? fs.readFileSync(arquivoEnv, 'utf8') : '');
const valorEnv = (k) => lerEnv().match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() || '';
function gravarEnv(valores) {
  let texto = lerEnv();
  for (const [k, v] of Object.entries(valores)) {
    const linha = `${k}=${v}`;
    const re = new RegExp(`^${k}=.*$`, 'm');
    texto = re.test(texto) ? texto.replace(re, linha) : `${texto.replace(/\n*$/, '\n')}${linha}\n`;
  }
  fs.writeFileSync(arquivoEnv, texto, { mode: 0o600 });
}

const url = process.argv[2]?.trim();

if (!url) {
  const senha = valorEnv('GOOGLE_DRIVE_SENHA') || crypto.randomBytes(24).toString('base64url');
  gravarEnv({ GOOGLE_DRIVE_SENHA: senha });
  const codigo = fs.readFileSync(path.join(raiz, 'scripts', 'drive', 'Codigo.gs'), 'utf8').replace('__SENHA__', senha).replace('__PASTA__', PASTA);
  const destino = path.join(raiz, 'dados', 'drive', 'Codigo.gs');
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, codigo, { mode: 0o600 });
  console.log(`\nPronto para colar: ${path.relative(raiz, destino)} (a senha está dentro; o arquivo não vai para o git).`);
  console.log('Depois de publicar o script, rode: node scripts/ligar-drive.mjs <endereço do App da Web>\n');
  process.exit(0);
}

if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
  console.log('\nO endereço precisa ser o do App da Web: https://script.google.com/macros/s/.../exec\n');
  process.exit(1);
}
const senha = valorEnv('GOOGLE_DRIVE_SENHA');
if (!senha) {
  console.log('\nRode primeiro sem o endereço (node scripts/ligar-drive.mjs) para criar a senha.\n');
  process.exit(1);
}

let nome;
try {
  nome = await guardaDrive({ url, senha }).nomeDaRaiz();
} catch (erro) {
  console.log(`\nO script não respondeu certo: ${erro.message}\n`);
  process.exit(1);
}
gravarEnv({ GOOGLE_DRIVE_SCRIPT_URL: url });
console.log(`\nLigado. Pasta do Drive: "${nome}".\n`);
