import type { MDXComponents } from "mdx/types"
import type { ComponentPropsWithoutRef, ReactNode } from "react"
import { isValidElement } from "react"

import { CopyButton } from "@/components/copy-button"
import { headingId } from "@/lib/heading-id"

function textContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textContent).join("")
  if (isValidElement<{ children?: ReactNode }>(node)) return textContent(node.props.children)
  return ""
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h2: ({ children, ...props }) => <h2 id={headingId(textContent(children))} {...props}>{children}</h2>,
    pre: ({ children, ...props }: ComponentPropsWithoutRef<"pre">) => (
      <div className="doc-code-block">
        <CopyButton value={textContent(children).replace(/\n$/, "")} />
        <pre {...props}>{children}</pre>
      </div>
    ),
    ...components,
  }
}
