export type DocPage = {
  slug: string
  title: string
  description: string
  group: "Get Started" | "Components" | "Customization"
  headings: readonly string[]
}

export const docs = [
  {
    slug: "quick-start",
    title: "Quick Start",
    description: "Add the Agent UI shell to a new or existing Next.js application.",
    group: "Get Started",
    headings: ["Create a project", "Add the components", "Embed components", "Render the shell"],
  },
  {
    slug: "components/agent-shell",
    title: "Agent Shell",
    description: "A responsive workspace with threads, activity, and a conversation surface.",
    group: "Components",
    headings: ["Usage", "Responsive behavior"],
  },
  {
    slug: "components/message",
    title: "Message",
    description: "Composable user, assistant, tool, and status messages for agent conversations.",
    group: "Components",
    headings: ["Usage", "Streaming"],
  },
  {
    slug: "components/composer",
    title: "Composer",
    description: "An accessible prompt input with T3-style provider-instance and model selection.",
    group: "Components",
    headings: ["Usage", "Provider switching", "Provider catalog"],
  },
  {
    slug: "theming",
    title: "Theming",
    description: "Customize the template with the same CSS-variable model used by shadcn/ui.",
    group: "Customization",
    headings: ["CSS variables", "Dark mode"],
  },
] as const satisfies readonly DocPage[]

export type DocSlug = (typeof docs)[number]["slug"]

export const docGroups = ["Get Started", "Components", "Customization"] as const

export function findDoc(slug: string) {
  return docs.find((doc) => doc.slug === slug)
}
