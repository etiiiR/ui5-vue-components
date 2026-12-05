import type { ChildProcess } from 'node:child_process'
import type { Plugin } from 'vite'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import process from 'node:process'

export interface SapCapServerOptions {
  /** Directory of the CAP project (contains package.json and node_modules). */
  directory: string
  port: number
}

function isListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

/** Path every CAP project started by this repository serves; used to recognise it on a busy port. */
export const capProbePath = '/planning/$metadata'

async function servesPlanningService(port: number): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${port}${capProbePath}`, { signal: AbortSignal.timeout(3000) })
    return response.ok
  }
  catch {
    return false
  }
}

/**
 * Picks the port for the CAP planning service. The preferred port is used when
 * it is free or when the service already listening there is this repository's
 * planning service. Any other process on that port, such as a CAP server from a
 * different checkout that serves other paths, would answer `/planning/$metadata`
 * with 404, so the next free port is used instead.
 */
export async function resolveCapPort(preferred: number, log: (message: string) => void = console.warn): Promise<number> {
  if (!await isListening(preferred) || await servesPlanningService(preferred))
    return preferred
  for (let port = preferred + 1; port < preferred + 50; port++) {
    if (!await isListening(port)) {
      log(`[sap-cap] Port ${preferred} is used by another process that does not serve ${capProbePath} (for example a CAP server from another checkout). Starting this repository's CAP service on port ${port} instead.`)
      return port
    }
  }
  throw new Error(`[sap-cap] No free port found between ${preferred} and ${preferred + 49} for the CAP planning service.`)
}

async function waitUntilListening(port: number, child: ChildProcess, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (child.exitCode !== null)
      return false
    if (await isListening(port))
      return true
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  return false
}

/**
 * Starts the SAP CAP planning service (the RAP stand-in under cap/) next to the
 * Storybook dev server, unless something already listens on its port. The CAP
 * project keeps its own dependencies; install them once with `pnpm cap:install`.
 */
export function sapCapServer({ directory, port }: SapCapServerOptions): Plugin {
  return {
    name: 'sap-cap-server',
    apply: 'serve',
    async configureServer(server) {
      if (await isListening(port)) {
        if (await servesPlanningService(port)) {
          server.config.logger.info(`[sap-cap] Reusing the CAP service already listening on port ${port}.`)
          return
        }
        server.config.logger.error(`[sap-cap] Port ${port} is used by a process that does not serve ${capProbePath}. Stop it or set CAP_PORT to a free port; the OData stories will fail until then.`)
        return
      }
      const cdsServe = path.join(directory, 'node_modules', '@sap', 'cds', 'bin', 'serve.js')
      if (!existsSync(cdsServe)) {
        server.config.logger.warn(`[sap-cap] CAP dependencies are missing. Run "pnpm cap:install", then restart Storybook. The live SAP service stories will fail until then.`)
        return
      }
      const child = spawn(process.execPath, [cdsServe, '--port', String(port)], {
        cwd: directory,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, NODE_ENV: 'development' },
      })
      const stop = () => {
        if (child.exitCode === null)
          child.kill()
      }
      process.once('exit', stop)
      server.httpServer?.once('close', stop)
      child.stderr?.on('data', chunk => server.config.logger.warn(`[sap-cap] ${String(chunk).trimEnd()}`))
      if (await waitUntilListening(port, child, 30_000))
        server.config.logger.info(`[sap-cap] CAP planning service running at http://localhost:${port}`)
      else
        server.config.logger.error('[sap-cap] The CAP planning service did not start. See the messages above.')
    },
  }
}
