// Roda arquivos SQL no banco de produção dentro de `begin; … rollback;` (nada fica gravado).
// Uso (PowerShell):
//   $env:SUPABASE_ACCESS_TOKEN = [Environment]::GetEnvironmentVariable('SUPABASE_ACCESS_TOKEN','User')
//   node scripts/sql-teste.mjs <arquivo.sql> [...]
import { readFileSync } from 'node:fs'

const PROJETO = 'jpthihuwerepwnlsrxxv'
const arquivos = process.argv.slice(2)
if (arquivos.length === 0) {
  console.error('Uso: node scripts/sql-teste.mjs <arquivo.sql> [...]')
  process.exit(1)
}
const token = process.env.SUPABASE_ACCESS_TOKEN
if (!token) {
  console.error('SUPABASE_ACCESS_TOKEN não definido.')
  process.exit(1)
}

const corpo = arquivos.map((a) => readFileSync(a, 'utf8')).join('\n;\n')
// Recusa qualquer comando que encerre a transação de teste (gravaria no banco).
// Tira comentários, textos entre aspas e corpos $tag$…$tag$ (onde `end;` de plpgsql é legítimo)
// e olha a primeira palavra de cada comando.
const semCorpos = corpo
  .replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, "''")
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/--[^\n]*/g, ' ')
  .replace(/'(?:[^']|'')*'/g, "''")
const encerra = semCorpos
  .split(';')
  .map((c) => c.trim().split(/\s+/)[0]?.toLowerCase())
  .find((p) => ['commit', 'end', 'abort', 'rollback'].includes(p))
if (encerra) {
  console.error(`Recusado: o SQL contém "${encerra}", que encerraria a transação de teste e gravaria no banco.`)
  process.exit(1)
}
const query = `begin;\n${corpo}\n;\nrollback;\n`

const resp = await fetch(`https://api.supabase.com/v1/projects/${PROJETO}/database/query`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'assiscarrer-portal-sql-teste/1.0',
  },
  body: JSON.stringify({ query }),
})

const texto = await resp.text()
console.log(`status ${resp.status}`)
if (!resp.ok) {
  let mensagem = texto
  try {
    const json = JSON.parse(texto)
    mensagem = json.message ?? json.error ?? texto
  } catch {
    // resposta não é JSON; mostra o texto
  }
  console.log(`erro: ${mensagem}`)
  process.exitCode = 1
}
