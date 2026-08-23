export {}

declare global {
  interface Window {
    codexDesktop?: {
      platform: string
      status: () => Promise<{ available: boolean }>
      prompt: (prompt: string) => Promise<{ content: string }>
      cancel: () => Promise<{ cancelled: boolean }>
      selectWorkspace: () => Promise<string | null>
      onDelta: (listener: (delta: string) => void) => () => void
    }
  }
}
