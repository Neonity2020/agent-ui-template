export function ComponentPreview({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="my-6 overflow-hidden rounded-lg border">
      {title ? <div className="border-b bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground">{title}</div> : null}
      <div className="grid min-h-32 place-items-center p-6">{children}</div>
    </div>
  )
}
