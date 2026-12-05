// Local, persistent cache for the SAPUI5 CDN used by the pixel-parity scripts.
//
// Every script starts a fresh browser profile, so without this each run (and
// each reference page) downloads SAPUI5 from sapui5.hana.ondemand.com again.
// Importing this module starts an in-process HTTP server that serves the same
// paths from `node_modules/.cache/ui5-cdn`, downloading a file only on the
// first request. The served bytes are the CDN's own, so references stay exact.
//
// Set UI5_CDN_CACHE=off to bypass the cache and load the CDN directly.
import { Buffer } from 'node:buffer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { dirname, join, normalize } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const upstream = 'https://sapui5.hana.ondemand.com'
const cacheRoot = join(dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', '.cache', 'ui5-cdn')
const pending = new Map()

async function load(path) {
  const file = join(cacheRoot, normalize(path).replace(/^([/\\])+/, ''))
  const meta = `${file}.meta.json`
  try {
    const { status, type } = JSON.parse(await readFile(meta, 'utf8'))
    return { status, type, body: status === 200 ? await readFile(file) : Buffer.alloc(0) }
  }
  catch {}
  if (!pending.has(path)) {
    pending.set(path, (async () => {
      const response = await fetch(`${upstream}${path}`)
      const body = Buffer.from(await response.arrayBuffer())
      const type = response.headers.get('content-type') ?? 'application/octet-stream'
      // Cache misses (404) too: UI5 probes optional bundles on every boot.
      if (response.status === 200 || response.status === 404) {
        await mkdir(dirname(file), { recursive: true })
        if (response.status === 200)
          await writeFile(file, body)
        await writeFile(meta, JSON.stringify({ status: response.status, type }))
      }
      return { status: response.status, type, body }
    })().finally(() => pending.delete(path)))
  }
  return pending.get(path)
}

async function start() {
  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url ?? '/', 'http://localhost').pathname
      const { status, type, body } = await load(path)
      response.writeHead(status, { 'content-type': type, 'access-control-allow-origin': '*', 'cache-control': 'max-age=31536000' })
      response.end(body)
    }
    catch (error) {
      response.writeHead(502, { 'access-control-allow-origin': '*' })
      response.end(String(error))
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  // Never keep a finished script alive, including through the browser's keep-alive sockets.
  server.unref()
  server.on('connection', socket => socket.unref())
  return `http://127.0.0.1:${server.address().port}`
}

/**
 * Fast, reliable browser teardown for every pixel script (they all import this module).
 *
 * On Windows `ChildProcess#kill()` only ends the parent msedge.exe: its helper
 * processes survive, keep the profile locked (EBUSY on cleanup) and keep Node
 * alive, so a passing script used to hang for minutes. Edge children are
 * therefore unref'd and killed as a whole process tree, and HTTP servers drop
 * keep-alive connections on close.
 */
function hardenBrowserTeardown() {
  const require = createRequire(import.meta.url)
  const childProcess = require('node:child_process')
  const http = require('node:http')
  const originalSpawn = childProcess.spawn
  childProcess.spawn = function spawn(command, ...rest) {
    const child = originalSpawn.call(this, command, ...rest)
    if (/msedge|chrome/i.test(String(command))) {
      child.unref()
      const kill = child.kill.bind(child)
      child.kill = (signal) => {
        if (process.platform === 'win32' && child.pid && child.exitCode == null) {
          childProcess.spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
          return true
        }
        return kill(signal)
      }
    }
    return child
  }
  const originalClose = http.Server.prototype.close
  http.Server.prototype.close = function close(...args) {
    this.closeAllConnections?.()
    return originalClose.apply(this, args)
  }
  // Propagate the patched spawn to `import { spawn } from 'node:child_process'` bindings.
  syncBuiltinESMExports()
}
hardenBrowserTeardown()

/** Origin to use instead of https://sapui5.hana.ondemand.com in reference pages. */
export const ui5CdnOrigin = process.env.UI5_CDN_CACHE === 'off' ? upstream : await start()
