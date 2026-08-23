import { app, BrowserWindow, dialog, ipcMain, shell } from "electron"
import { spawn } from "node:child_process"
import { createServer } from "node:net"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { codexStatus, runCodexPrompt } from "./codex-bridge.mjs"

const currentDir = dirname(fileURLToPath(import.meta.url))
const activeTurns = new Map()
let rendererProcess
let packagedRendererUrl

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.unref()
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      const address = server.address()
      const port = typeof address === "object" && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

async function getRendererUrl() {
  if (!app.isPackaged) return process.env.AGENT_UI_DESKTOP_URL || "http://127.0.0.1:3000/desktop"
  if (packagedRendererUrl) return packagedRendererUrl

  const port = await getFreePort()
  const webRoot = join(process.resourcesPath, "renderer", "apps", "web")
  rendererProcess = spawn(process.execPath, [join(webRoot, "server.js")], {
    cwd: webRoot,
    shell: false,
    stdio: "ignore",
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
    },
  })
  packagedRendererUrl = `http://127.0.0.1:${port}/desktop`
  return packagedRendererUrl
}

async function waitForRenderer(url, attempts = 80) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // The Next.js dev server may still be compiling.
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Renderer did not become ready at ${url}`)
}

async function createWindow() {
  const rendererUrl = await getRendererUrl()
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 18, y: 18 },
    backgroundColor: "#111111",
    show: false,
    webPreferences: {
      preload: join(currentDir, "preload.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url)
    return { action: "deny" }
  })
  window.once("ready-to-show", () => window.show())
  await waitForRenderer(rendererUrl)
  await window.loadURL(rendererUrl)
}

ipcMain.handle("codex:status", () => codexStatus())
ipcMain.handle("codex:prompt", async (event, prompt) => {
  const controller = new AbortController()
  activeTurns.get(event.sender.id)?.abort()
  activeTurns.set(event.sender.id, controller)
  try {
    return await runCodexPrompt(prompt, {
      signal: controller.signal,
      onDelta: (delta) => {
        if (!event.sender.isDestroyed()) event.sender.send("codex:delta", delta)
      },
    })
  } finally {
    activeTurns.delete(event.sender.id)
  }
})
ipcMain.handle("codex:cancel", (event) => {
  activeTurns.get(event.sender.id)?.abort()
  return { cancelled: true }
})
ipcMain.handle("desktop:select-workspace", async () => {
  const result = await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] })
  return result.canceled ? null : result.filePaths[0]
})

app.whenReady().then(async () => {
  await createWindow()
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow()
  })
})

app.on("before-quit", () => {
  for (const controller of activeTurns.values()) controller.abort()
  rendererProcess?.kill()
})
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit()
})
