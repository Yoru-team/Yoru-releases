// node --test scripts/android-indice.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { porApk, restaurar } from './android-indice.mjs'

const velho = {
  version: '1.3.5', versionCode: 1030599,
  url: 'https://github.com/EmannuelVitor/Yoru-releases/releases/download/v1.3.5/Yoru-1.3.5.apk',
  size: 1, sha256: 'a'.repeat(64)
}
const soWindows = { version: '1.4.0', channel: 'stable', date: '2026-12-23', notes: 'n', platforms: { 'win32-x64': {} } }

test('põe o APK sem mexer no resto', () => {
  const { android, ...resto } = porApk({ ...soWindows, android: velho }, '1.4.0', Buffer.from('apk'))
  assert.deepEqual(resto, soWindows)
  assert.equal(android.versionCode, 1040099)
  assert.equal(android.size, 3)
})

test('recusa APK repetido ou mais velho e índice em outra versão', () => {
  const pronto = porApk(soWindows, '1.4.0', Buffer.from('apk'))
  assert.throws(() => porApk(pronto, '1.4.0', Buffer.from('apk')), /igual ou mais novo/)
  assert.throws(() => porApk({ ...soWindows, android: { versionCode: 1040199 } }, '1.4.0', Buffer.from('apk')), /mais novo/)
  assert.throws(() => porApk(soWindows, '1.3.6', Buffer.from('apk')), /não na 1\.3\.6/)
  assert.throws(() => porApk(soWindows, '1.4.0-beta.1', Buffer.from('apk')), /inválida/)
})

test('restaura o bloco apagado, sem passar por cima de outro', () => {
  const volta = restaurar(soWindows, { android: velho })
  assert.deepEqual(volta, { ...soWindows, android: velho })
  assert.equal(restaurar(volta, { android: velho }), volta)
  assert.throws(() => restaurar(porApk(soWindows, '1.4.0', Buffer.from('apk')), { android: velho }), /não vou trocar/)
  assert.throws(() => restaurar(soWindows, {}), /válido/)
  assert.throws(() => restaurar(soWindows, { android: { ...velho, url: velho.url.replace('v1.3.5/', 'v1.0.0/') } }), /válido/)
})
