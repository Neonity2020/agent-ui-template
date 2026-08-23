"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  Archive,
  ChevronDown,
  CircleHelp,
  Code2,
  FileCode2,
  Folder,
  GitBranch,
  History,
  Inbox,
  LayoutPanelLeft,
  MessageSquarePlus,
  MoreHorizontal,
  PanelRight,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Square,
} from "lucide-react"
import { Badge, Button, Separator, cn } from "@agent-ui/ui"

type DesktopMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  pending?: boolean
}

const starterPrompts = [
  "Explain this codebase",
  "Find and fix a bug",
  "Build a new feature",
  "Review my changes",
]

export function DesktopWorkspace() {
  const [workspace, setWorkspace] = useState<string | null>(null)
  const [messages, setMessages] = useState<DesktopMessage[]>([])
  const [prompt, setPrompt] = useState("")
  const [busy, setBusy] = useState(false)
  const [codexAvailable, setCodexAvailable] = useState<boolean | null>(null)
  const [rightPanel, setRightPanel] = useState(true)
  const assistantId = useRef<string | null>(null)

  const workspaceName = useMemo(() => workspace?.split(/[\\/]/).filter(Boolean).at(-1) ?? "agent-ui-template", [workspace])

  useEffect(() => {
    const desktop = window.codexDesktop
    if (!desktop) {
      void Promise.resolve().then(() => setCodexAvailable(false))
      return
    }
    void desktop.status().then(({ available }) => setCodexAvailable(available))
    return desktop.onDelta((delta) => {
      const id = assistantId.current
      if (!id) return
      setMessages((items) => items.map((item) => item.id === id ? { ...item, content: item.content + delta } : item))
    })
  }, [])

  async function chooseWorkspace() {
    const selected = await window.codexDesktop?.selectWorkspace()
    if (selected) setWorkspace(selected)
  }

  async function submit(nextPrompt = prompt) {
    const text = nextPrompt.trim()
    if (!text || busy) return
    const userId = crypto.randomUUID()
    const responseId = crypto.randomUUID()
    assistantId.current = responseId
    setMessages((items) => [...items, { id: userId, role: "user", content: text }, { id: responseId, role: "assistant", content: "", pending: true }])
    setPrompt("")
    setBusy(true)
    try {
      if (!window.codexDesktop) throw new Error("Open this page from the Electron desktop app.")
      const result = await window.codexDesktop.prompt(text)
      setMessages((items) => items.map((item) => item.id === responseId ? { ...item, content: item.content || result.content, pending: false } : item))
    } catch (error) {
      const message = error instanceof Error ? error.message : "Codex request failed"
      setMessages((items) => items.map((item) => item.id === responseId ? { ...item, content: message, pending: false } : item))
    } finally {
      assistantId.current = null
      setBusy(false)
    }
  }

  async function cancel() {
    await window.codexDesktop?.cancel()
    setBusy(false)
  }

  return (
    <div className="flex h-dvh min-w-[900px] flex-col overflow-hidden bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center border-b bg-muted/30 px-3" style={{ WebkitAppRegion: "drag" } as React.CSSProperties}>
        <div className="w-20 shrink-0" />
        <Button variant="ghost" size="sm" className="gap-2" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties} onClick={() => void chooseWorkspace()}>
          <Folder data-icon="inline-start" />
          <span className="max-w-48 truncate">{workspaceName}</span>
          <ChevronDown data-icon="inline-end" />
        </Button>
        <div className="mx-auto flex items-center gap-1 rounded-lg border bg-background/80 p-1 text-xs text-muted-foreground shadow-sm">
          <Search className="ml-1 size-3.5" />
          <span className="min-w-44">Search threads and files</span>
          <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px]">⌘ K</kbd>
        </div>
        <div className="flex w-52 justify-end gap-1" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
          <Button size="icon" variant="ghost" aria-label="Toggle sidebar"><LayoutPanelLeft /></Button>
          <Button size="icon" variant="ghost" aria-label="Toggle changes" onClick={() => setRightPanel((value) => !value)}><PanelRight /></Button>
          <Button size="icon" variant="ghost" aria-label="More options"><MoreHorizontal /></Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-64 shrink-0 flex-col border-r bg-muted/20 p-2">
          <Button className="mb-2 w-full justify-start" variant="secondary"><MessageSquarePlus data-icon="inline-start" />New thread</Button>
          <nav className="flex flex-col gap-0.5 text-sm">
            <SidebarItem icon={Inbox} label="Inbox" count="3" active />
            <SidebarItem icon={History} label="Threads" />
            <SidebarItem icon={Archive} label="Archived" />
          </nav>
          <Separator className="my-3" />
          <div className="flex items-center justify-between px-2 pb-1">
            <span className="text-xs font-medium text-muted-foreground">Projects</span>
            <Button size="icon" variant="ghost" className="size-7" onClick={() => void chooseWorkspace()} aria-label="Open project"><Folder /></Button>
          </div>
          <button type="button" onClick={() => void chooseWorkspace()} className="flex items-center gap-2 rounded-lg bg-accent px-2.5 py-2 text-left text-sm">
            <span className="grid size-7 place-items-center rounded-md border bg-background"><Code2 className="size-3.5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{workspaceName}</span>
              <span className="block truncate text-[11px] text-muted-foreground">Local workspace</span>
            </span>
          </button>
          <div className="mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pl-2">
            <ThreadItem title="Create Electron desktop app" time="Now" active />
            <ThreadItem title="Upgrade Next.js" time="8m" />
            <ThreadItem title="Review local runner" time="1h" />
          </div>
          <Separator className="my-2" />
          <SidebarItem icon={Settings} label="Settings" />
          <SidebarItem icon={CircleHelp} label="Help" />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-background">
          <div className="flex h-12 shrink-0 items-center border-b px-5">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-medium">Create Electron desktop app</h1>
              <p className="truncate text-[11px] text-muted-foreground">{workspaceName}</p>
            </div>
            <Badge className="gap-1.5"><ShieldCheck className="size-3" />Read only</Badge>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto flex min-h-full max-w-3xl flex-col px-8 py-10">
              {messages.length === 0 ? (
                <div className="my-auto flex flex-col items-center gap-6 text-center">
                  <div className="grid size-12 place-items-center rounded-2xl border bg-muted/40 shadow-sm"><Code2 /></div>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">What should we build?</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Codex can explain code, plan changes, and help you ship.</p>
                  </div>
                  <div className="grid w-full max-w-xl grid-cols-2 gap-2">
                    {starterPrompts.map((item) => (
                      <button key={item} type="button" onClick={() => void submit(item)} className="rounded-xl border bg-card px-4 py-3 text-left text-sm transition-colors hover:bg-accent">{item}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-7">
                  {messages.map((message) => (
                    <article key={message.id} className={cn("flex gap-4", message.role === "user" && "justify-end")}>
                      {message.role === "assistant" ? <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border bg-muted"><Code2 className="size-3.5" /></div> : null}
                      <div className={cn("max-w-[85%] whitespace-pre-wrap text-sm leading-6", message.role === "user" && "rounded-2xl bg-muted px-4 py-2.5")}>
                        {message.content || (message.pending ? "Thinking…" : "")}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 px-6 pb-5">
            <div className="mx-auto max-w-3xl rounded-2xl border bg-card p-2 shadow-lg shadow-black/5 focus-within:ring-1 focus-within:ring-ring">
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    void submit()
                  }
                }}
                rows={3}
                placeholder={codexAvailable === false ? "Open in Electron with a logged-in Codex CLI…" : "Ask Codex to work on your code…"}
                className="w-full resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center gap-2 px-1">
                <Button variant="ghost" size="sm"><FileCode2 data-icon="inline-start" />Attach</Button>
                <Button variant="ghost" size="sm"><GitBranch data-icon="inline-start" />main</Button>
                <span className="ml-auto text-[11px] text-muted-foreground">{codexAvailable === null ? "Checking Codex…" : codexAvailable ? "Local Codex" : "Desktop bridge offline"}</span>
                {busy ? (
                  <Button size="icon" variant="secondary" aria-label="Stop" onClick={() => void cancel()}><Square /></Button>
                ) : (
                  <Button size="icon" aria-label="Send" onClick={() => void submit()} disabled={!prompt.trim() || !codexAvailable}><Send /></Button>
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">Codex can make mistakes. Review changes before applying them.</p>
          </div>
        </main>

        {rightPanel ? (
          <aside className="hidden w-80 shrink-0 flex-col border-l bg-muted/10 xl:flex">
            <div className="flex h-12 items-center border-b px-4"><span className="text-sm font-medium">Changes</span><Badge className="ml-2 bg-secondary">0</Badge></div>
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div className="max-w-52">
                <GitBranch className="mx-auto mb-3 size-7 text-muted-foreground" />
                <p className="text-sm font-medium">No changes yet</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">File edits and diffs will appear here for review.</p>
              </div>
            </div>
            <div className="border-t p-3">
              <div className="flex items-center gap-2 rounded-lg border bg-background p-2 text-xs text-muted-foreground"><ShieldCheck className="size-4" />Safe preview mode</div>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  )
}

function SidebarItem({ icon: Icon, label, count, active = false }: { icon: typeof Inbox; label: string; count?: string; active?: boolean }) {
  return (
    <button type="button" className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-muted-foreground hover:bg-accent hover:text-foreground", active && "bg-accent text-foreground")}>
      <Icon className="size-4" /><span className="flex-1">{label}</span>{count ? <Badge className="bg-secondary">{count}</Badge> : null}
    </button>
  )
}

function ThreadItem({ title, time, active = false }: { title: string; time: string; active?: boolean }) {
  return (
    <button type="button" className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground", active && "bg-accent text-foreground")}>
      <span className="min-w-0 flex-1 truncate">{title}</span><span className="text-[10px] opacity-70">{time}</span>
    </button>
  )
}
