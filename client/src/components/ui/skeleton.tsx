import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-motion="skeleton"
      className={cn("citizai-skeleton rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
