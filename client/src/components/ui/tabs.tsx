import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, onFocusCapture, onBlurCapture, ...props }, forwardedRef) => {
  const listRef = React.useRef<React.ElementRef<typeof TabsPrimitive.List> | null>(null)
  const indicatorRef = React.useRef<HTMLSpanElement | null>(null)
  const [focusedTab, setFocusedTab] = React.useState<HTMLElement | null>(null)

  React.useImperativeHandle(forwardedRef, () => listRef.current as React.ElementRef<typeof TabsPrimitive.List>)

  React.useLayoutEffect(() => {
    const list = listRef.current
    const indicator = indicatorRef.current
    if (!list || !indicator) return

    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const target = focusedTab?.matches('[role="tab"]')
          ? focusedTab
          : list.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
            ?? list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        if (!target) {
          indicator.dataset.visible = "false"
          return
        }
        // Layout offsets, not screen rects: an entrance animation that scales the
        // card would otherwise shrink and shift the indicator for good.
        const width = target.offsetWidth
        const left = target.offsetLeft
        indicator.style.setProperty("--indicator-width", String(Math.max(width, 1)))
        indicator.style.transform = `translateX(${left}px) scaleX(${width})`
        indicator.dataset.visible = "true"
      })
    }

    const observer = new ResizeObserver(update)
    observer.observe(list)
    list.querySelectorAll('[role="tab"]').forEach((tab) => observer.observe(tab))
    const mutationObserver = new MutationObserver(update)
    mutationObserver.observe(list, { subtree: true, attributes: true, attributeFilter: ["data-state", "aria-selected"] })
    update()
    window.addEventListener("resize", update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [children, focusedTab])

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-motion="tabs-list"
      className={cn(
        "relative inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground",
        className
      )}
      onFocusCapture={(event) => {
        const tab = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[role="tab"]') : null
        setFocusedTab(tab)
        onFocusCapture?.(event)
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusedTab(null)
        onBlurCapture?.(event)
      }}
      {...props}
    >
      <span ref={indicatorRef} aria-hidden="true" data-motion="tabs-indicator" data-visible="false" />
      {children}
    </TabsPrimitive.List>
  )
})
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative z-[1] inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    data-motion="tab-content"
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
