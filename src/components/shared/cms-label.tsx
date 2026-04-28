"use client";

import { useCMS } from "@/features/cms/hooks/use-cms";
import { Skeleton } from "@/components/ui/skeleton";

interface CMSLabelProps {
  id: string;
  fallback: string;
  className?: string;
  showSkeleton?: boolean;
}

/**
 * Renderiza um texto editável do CMS.
 * Se o dado não estiver carregado, exibe o fallback ou um skeleton.
 */
export function CMSLabel({ id, fallback, className, showSkeleton = false }: CMSLabelProps) {
  const { getLabel, isLoading } = useCMS();

  if (isLoading && showSkeleton) {
    return <Skeleton className="h-4 w-24 inline-block align-middle" />;
  }

  return (
    <span className={className}>
      {getLabel(id, fallback)}
    </span>
  );
}
