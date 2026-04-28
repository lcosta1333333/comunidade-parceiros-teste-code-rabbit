"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

type CollapsibleContextType = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CollapsibleContext = React.createContext<CollapsibleContextType | undefined>(undefined)

function useCollapsible() {
  const context = React.useContext(CollapsibleContext)
  if (!context) {
    // Fallback para casos onde o componente é usado sem o Provider (uso legado ou direto)
    return { open: false, onOpenChange: () => {} }
  }
  return context
}

const Collapsible = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { 
    open?: boolean; 
    onOpenChange?: (open: boolean) => void;
    defaultOpen?: boolean;
  }
>(({ className, open: openProp, onOpenChange, defaultOpen = false, children, ...props }, ref) => {
  const [openState, setOpenState] = React.useState(defaultOpen)
  const isOpen = openProp !== undefined ? openProp : openState

  const handleToggle = React.useCallback((next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    setOpenState(next)
  }, [onOpenChange])

  const contextValue = React.useMemo(() => ({
    open: isOpen,
    onOpenChange: handleToggle
  }), [isOpen, handleToggle])

  return (
    <CollapsibleContext.Provider value={contextValue}>
      <div
        ref={ref}
        data-state={isOpen ? "open" : "closed"}
        className={cn("w-full", className)}
        {...props}
      >
        {children}
      </div>
    </CollapsibleContext.Provider>
  )
})
Collapsible.displayName = "Collapsible"

const CollapsibleTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(({ className, asChild, onClick, ...props }, ref) => {
  const { open, onOpenChange } = useCollapsible()

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e)
    onOpenChange(!open)
  }

  if (asChild) {
    // Quando asChild é usado, o Radix injecta handlers. 
    // Aqui injetamos manualmente o toggle no onClick do filho
    return React.cloneElement(props.children as React.ReactElement, {
      onClick: (e: React.MouseEvent) => {
        const child = props.children as React.ReactElement
        child.props.onClick?.(e)
        onOpenChange(!open)
      },
      ...props
    })
  }

  return (
    <button
      ref={ref}
      onClick={handleClick}
      className={cn("w-full text-left", className)}
      {...props}
    />
  )
})
CollapsibleTrigger.displayName = "CollapsibleTrigger"

const CollapsibleContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const { open } = useCollapsible()

  if (!open) return null

  return (
    <div
      ref={ref}
      className={cn("overflow-hidden animate-in fade-in slide-in-from-top-1", className)}
      {...props}
    >
      {children}
    </div>
  )
})
CollapsibleContent.displayName = "CollapsibleContent"

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
