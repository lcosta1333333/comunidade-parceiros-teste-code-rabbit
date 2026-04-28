import Image from "next/image";
import { LOGO_MAP, LogoVariant, LogoTheme } from "@/lib/logo/logo-map";
import { cn } from "@/lib/utils"; 

interface LogoProps {
  variant: LogoVariant;
  theme: LogoTheme;
  className?: string;
  alt?: string;
}

export function Logo({ variant, theme, className, alt = "Parceiros Promo Logo" }: LogoProps) {
  const src = LOGO_MAP[theme]?.[variant];

  // Fallback seguro nativo para evitar Crashing na UI em caso de parâmetros injetados dinamicamente em runtime e que não mapeiam 
  if (!src) {
    console.warn(`[Design System]: Combinação de Logo Variant '${variant}' com Theme '${theme}' inexistente.`);
    return <div className={cn("w-1100 h-1100 bg-muted rounded animate-pulse", className)} />;
  }

  return (
    <Image 
      src={src} 
      alt={alt} 
      // Next.js Image com "src" importado estaticamente infere Height e Width originais do SVG com segurança,
      // Apenas forçamos classes auxiliares de contenção e o className externo override para a casca.
      className={cn("max-w-full h-auto object-contain", className)}
    />
  );
}
