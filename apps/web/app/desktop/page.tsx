import type { Metadata } from "next"
import { DesktopWorkspace } from "@/components/desktop/desktop-workspace"

export const metadata: Metadata = {
  title: "Codex Desktop",
  description: "A local-first desktop coding agent workspace.",
}

export default function DesktopPage() {
  return <DesktopWorkspace />
}
