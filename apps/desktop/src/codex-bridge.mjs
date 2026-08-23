import { spawn } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createInterface } from "node:readline"

const DEFAULT_TIMEOUT_MS = 120_000

export async function codexStatus() {
  return new Promise((resolve) => {
    const child = spawn(resolveCodexCommand(), ["app-server", "--help"], {
      shell: false,
      stdio: "ignore",
    })
    child.once("error", () => resolve({ available: false }))
    child.once("exit", (code) => resolve({ available: code === 0 }))
  })
}

export async function runCodexPrompt(prompt, { signal, onDelta = () => {} } = {}) {
  if (typeof prompt !== "string" || !prompt.trim()) throw new Error("Prompt is required")

  const safeCwd = await mkdtemp(join(tmpdir(), "agent-ui-codex-"))
  const child = spawn(resolveCodexCommand(), ["app-server", "--stdio"], {
    cwd: safeCwd,
    shell: false,
    stdio: ["pipe", "pipe", "pipe"],
  })
  const lines = createInterface({ input: child.stdout })
  const pending = new Map()
  let requestId = 0
  let answer = ""
  let finished = false
  let stderr = ""

  const cleanup = async () => {
    lines.close()
    if (!child.killed) child.kill()
    await rm(safeCwd, { recursive: true, force: true })
  }

  const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`)
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = ++requestId
    pending.set(id, { resolve, reject })
    send({ id, method, params })
  })

  child.stderr.setEncoding("utf8")
  child.stderr.on("data", (chunk) => {
    stderr = `${stderr}${chunk}`.slice(-4_000)
  })

  lines.on("line", (line) => {
    let message
    try {
      message = JSON.parse(line)
    } catch {
      return
    }

    if (typeof message.id === "number" && pending.has(message.id)) {
      const waiter = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) waiter.reject(new Error(message.error.message ?? "Codex request failed"))
      else waiter.resolve(message.result)
      return
    }

    if (message.method === "item/agentMessage/delta") {
      const delta = message.params?.delta ?? ""
      answer += delta
      onDelta(delta)
    }
  })

  const abort = () => {
    if (!child.killed) child.kill()
  }
  signal?.addEventListener("abort", abort, { once: true })

  const timeout = setTimeout(abort, DEFAULT_TIMEOUT_MS)
  try {
    await new Promise((resolve, reject) => {
      child.once("spawn", resolve)
      child.once("error", reject)
    })

    await request("initialize", {
      clientInfo: { name: "agent-ui-desktop", title: "Codex Desktop", version: "0.1.0" },
      capabilities: null,
    })
    send({ method: "initialized" })

    const started = await request("thread/start", {
      cwd: safeCwd,
      ephemeral: true,
      approvalPolicy: "never",
      sandbox: "read-only",
      developerInstructions: "Answer the user directly. Do not run shell commands, access files, browse, or call external tools.",
    })

    const threadId = started?.thread?.id
    if (!threadId) throw new Error("Codex did not return a thread id")

    await request("turn/start", {
      threadId,
      input: [{ type: "text", text: prompt.trim(), text_elements: [] }],
    })

    await new Promise((resolve, reject) => {
      const onLine = (line) => {
        try {
          const message = JSON.parse(line)
          if (message.method !== "turn/completed" || message.params?.threadId !== threadId) return
          lines.off("line", onLine)
          const status = message.params?.turn?.status
          if (status === "completed") resolve()
          else reject(new Error(`Codex turn ended with status: ${status ?? "unknown"}`))
        } catch {
          // Ignore non-JSON diagnostic output.
        }
      }
      lines.on("line", onLine)
      child.once("exit", (code) => {
        if (!finished) reject(new Error(stderr || `Codex exited with code ${code}`))
      })
      signal?.addEventListener("abort", () => reject(new DOMException("Cancelled", "AbortError")), { once: true })
    })
    finished = true
    return { content: answer }
  } finally {
    finished = true
    clearTimeout(timeout)
    signal?.removeEventListener("abort", abort)
    for (const waiter of pending.values()) waiter.reject(new Error("Codex connection closed"))
    pending.clear()
    await cleanup()
  }
}

function resolveCodexCommand() {
  return process.env.AGENT_UI_CODEX_COMMAND || "codex"
}
