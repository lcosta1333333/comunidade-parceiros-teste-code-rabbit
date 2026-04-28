"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

/**
 * Cabeçalho padrão para páginas administrativas
 */
interface AdminHeaderProps {
  title: string;
  description?: string;
  icon?: React.ElementType;
  actions?: React.ReactNode;
  backHref?: string;
  category?: string;
}

export function AdminHeader({ 
  title, 
  description, 
  icon: Icon, 
  actions, 
  backHref,
  category 
}: AdminHeaderProps) {
  const router = useRouter();

  return (
    <header className="flex flex-col gap-6 mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="flex flex-col gap-4">
        {backHref && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => router.push(backHref)}
            className="-ml-2 text-muted-foreground hover:text-foreground w-fit gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
        )}
        
        <div className="flex flex-col gap-6 md:flex-row md:items-start justify-between">
          <div className="flex flex-col gap-2">
            {category && (
              <span className="text-12 font-bold text-primary uppercase tracking-widest bg-primary/10 w-fit px-2 py-0.5 rounded">
                {category}
              </span>
            )}
            <div className="flex items-center gap-3">
              {Icon && <div className="p-2 bg-card border border-border/50 rounded-xl shadow-sm shrink-0"><Icon className="w-5 h-5 md:w-6 md:h-6 text-primary" /></div>}
              <h1 className="text-24 md:text-32 lg:text-40 font-black tracking-tight text-foreground leading-tight">
                {title}
              </h1>
            </div>
            {description && (
              <p className="text-14 md:text-16 text-muted-foreground max-w-2xl mt-1 md:mt-2 leading-relaxed italic md:not-italic">
                {description}
              </p>
            )}
          </div>
          
          {actions && (
            <div className="flex flex-wrap items-center gap-3 shrink-0 w-full md:w-auto md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-border/10">
              {actions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * Seção de formulário ou conteúdo com título e helper text
 */
interface AdminSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  badge?: string;
}

export function AdminSection({ title, description, children, className, badge }: AdminSectionProps) {
  return (
    <section className={cn("flex flex-col gap-6", className)}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="text-20 font-bold text-foreground tracking-tight">{title}</h2>
          {badge && <span className="text-[10px] font-bold bg-muted px-2 py-0.5 rounded-full uppercase text-muted-foreground">{badge}</span>}
        </div>
        {description && <p className="text-14 text-muted-foreground leading-relaxed italic">{description}</p>}
      </div>
      <div className="bg-card border border-border/60 rounded-3xl p-6 md:p-8 shadow-sm">
        {children}
      </div>
    </section>
  );
}

/**
 * Botão de ação padronizado (Salvar, Publicar, etc)
 */
interface AdminActionButtonProps extends React.ComponentProps<typeof Button> {
  isLoading?: boolean;
  label: string;
  icon?: React.ElementType;
}

export function AdminActionButton({ 
  isLoading, 
  label, 
  icon: Icon, 
  className,
  variant = "default",
  ...props 
}: AdminActionButtonProps) {
  return (
    <Button 
      className={cn("gap-2 font-bold px-8 h-11 rounded-xl shadow-lg transition-all active:scale-95", 
        variant === "default" && "shadow-primary/20",
        className
      )}
      variant={variant}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : Icon ? (
        <Icon className="w-4 h-4" />
      ) : null}
      {label}
    </Button>
  );
}

/**
 * Estado de Loading ou Erro para o CMS
 */
export function AdminStateMessage({ 
  type = "loading", 
  message 
}: { 
  type?: "loading" | "error" | "empty";
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-10 bg-muted/5 border border-dashed border-border/60 rounded-[40px] gap-4">
      {type === "loading" && <Loader2 className="w-10 h-10 animate-spin text-primary opacity-20" />}
      <p className={cn(
        "text-16 font-medium text-center max-w-sm",
        type === "error" ? "text-red-500" : "text-muted-foreground"
      )}>
        {message || (type === "loading" ? "Carregando ferramentas de gestão..." : "Nenhum dado encontrado.")}
      </p>
    </div>
  );
}
