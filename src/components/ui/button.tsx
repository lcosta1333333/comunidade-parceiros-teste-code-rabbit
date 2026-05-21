"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * PADRÕES DE BOTÃO DO PROJETO:
 * 1. Roxo (default)   -> variant="default"   (bg-primary + text-white)
 * 2. Branco (light)   -> variant="secondary" (bg-white + text-primary)
 * 3. Vazado (outline) -> variant="outline"   (border-primary + text-primary)
 *
 * Evite overrides de cor via className.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-14 font-bold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:w-4 [&_svg:not([class*='size-'])]:h-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-white hover:bg-primary/90 shadow-sm",
        outline:
          "border-primary bg-transparent text-primary hover:bg-primary/5 active:bg-primary/10 border-2",
        secondary:
          "bg-white text-primary border border-primary/10 hover:bg-primary/[0.02] shadow-sm",
        ghost:
          "hover:bg-primary/5 text-primary active:bg-primary/10",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 gap-2 px-6",
        xs: "h-8 gap-1.5 px-3 text-12",
        sm: "h-9 gap-2 px-4 text-13",
        lg: "h-12 gap-3 px-8 text-15",
        icon: "w-11 h-11",
        "icon-xs": "w-8 h-8",
        "icon-sm": "w-9 h-9",
        "icon-lg": "w-12 h-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
