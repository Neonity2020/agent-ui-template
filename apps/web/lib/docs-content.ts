import type { ComponentType } from "react"

import type { DocSlug } from "@/lib/docs"

type DocModule = { default: ComponentType }

const docContent = {
  "quick-start": () => import("@/content/docs/quick-start.mdx"),
  "components/agent-shell": () => import("@/content/docs/components/agent-shell.mdx"),
  "components/message": () => import("@/content/docs/components/message.mdx"),
  "components/composer": () => import("@/content/docs/components/composer.mdx"),
  theming: () => import("@/content/docs/theming.mdx"),
} satisfies Record<DocSlug, () => Promise<DocModule>>

export async function getDocContent(slug: string) {
  const load = docContent[slug as DocSlug]
  return load ? (await load()).default : undefined
}
