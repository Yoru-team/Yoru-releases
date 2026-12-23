// Mexe só no bloco `android` do latest/stable.json (usado pelo celular-estavel-tauri.yml). Nada mais do índice muda.
//   node scripts/android-indice.mjs apk <versao> <arquivo.apk>     põe o APK novo
//   node scripts/android-indice.mjs restaurar <stable-antigo.json>  devolve o bloco que um lançamento só do Windows apagou
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// endereço ANTIGO de propósito, como no resto do índice (o app até a 1.1.2 só aceita esse prefixo; o GitHub redireciona)
const DOWNLOADS = 'https://github.com/EmannuelVitor/Yoru-releases/releases/download/'

export function porApk(idx, versao, apk) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(versao)
  if (!m) throw new Error(`versão inválida: ${versao}`)
  if (idx.channel !== 'stable' || idx.version !== versao) throw new Error(`o índice está na ${idx.version}, não na ${versao}`)
  const versionCode = m[1] * 1e6 + m[2] * 1e4 + m[3] * 100 + 99
  if (idx.android && idx.android.versionCode >= versionCode) throw new Error('o índice já tem um APK igual ou mais novo')
  const android = {
    version: versao,
    versionCode,
    url: `${DOWNLOADS}v${versao}/Yoru-${versao}.apk`,
    size: apk.length,
    sha256: createHash('sha256').update(apk).digest('hex')
  }
  return { ...idx, android }
}

export function restaurar(idx, antigo) {
  const a = antigo.android
  // a URL tem de ser a do arquivo que o workflow confere (release da própria versão)
  if (a?.url !== `${DOWNLOADS}v${a?.version}/Yoru-${a?.version}.apk` || !/^[0-9a-f]{64}$/.test(a.sha256) || !Number.isInteger(a.versionCode)) {
    throw new Error('o commit indicado não tem um bloco android válido')
  }
  if (!idx.android) return { ...idx, android: a }
  if (idx.android.sha256 === a.sha256 && idx.android.versionCode === a.versionCode) return idx
  throw new Error(`o índice já tem o APK ${idx.android.version}; não vou trocar pelo ${a.version}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [modo, ...args] = process.argv.slice(2)
  const arquivo = 'latest/stable.json'
  const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
  const idx = ler(arquivo)
  const novo =
    modo === 'apk' ? porApk(idx, args[0], readFileSync(args[1]))
    : modo === 'restaurar' ? restaurar(idx, ler(args[0]))
    : null
  if (!novo) throw new Error('uso: android-indice.mjs apk <versao> <apk> | restaurar <json>')
  writeFileSync(arquivo, JSON.stringify(novo, null, 2) + '\n')
}
