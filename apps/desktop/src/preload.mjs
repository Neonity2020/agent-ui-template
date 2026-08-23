import { contextBridge, ipcRenderer } from "electron"

contextBridge.exposeInMainWorld("codexDesktop", {
  platform: process.platform,
  status: () => ipcRenderer.invoke("codex:status"),
  prompt: (prompt) => ipcRenderer.invoke("codex:prompt", prompt),
  cancel: () => ipcRenderer.invoke("codex:cancel"),
  selectWorkspace: () => ipcRenderer.invoke("desktop:select-workspace"),
  onDelta: (listener) => {
    const handler = (_event, delta) => listener(delta)
    ipcRenderer.on("codex:delta", handler)
    return () => ipcRenderer.removeListener("codex:delta", handler)
  },
})
