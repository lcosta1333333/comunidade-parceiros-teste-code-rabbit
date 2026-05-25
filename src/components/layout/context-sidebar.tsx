"use client";

import { useContextSidebar } from "@/hooks/use-context-sidebar";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarHeader,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

import { useEffect, useRef, useCallback } from "react";

export function ContextSidebar() {
  const { content, title, className: customClassName, width, isOpen, setIsOpen, clear } = useContextSidebar();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    // Wait for transition before clearing content to avoid "empty box" flash
    timerRef.current = setTimeout(clear, 300);
  }, [setIsOpen, clear]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <Sidebar 
      side="right" 
      collapsible="none" 
      className={cn(
        "border-l border-border bg-card hidden lg:flex h-full transition-all duration-300 overflow-hidden",
        !isOpen || !content ? "w-0 opacity-0 pointer-events-none" : "opacity-100",
        customClassName
      )}
      style={{ width: isOpen && content ? width : 0 }}
    >
      <SidebarHeader className="h-16 flex flex-row items-center justify-between px-4 border-b border-border shrink-0">
        <div className="flex-1 min-w-0">
          <span className="text-sm font-bold text-foreground truncate block">{title}</span>
        </div>
        <Button 
          variant="ghost" 
          size="icon-sm" 
          onClick={handleClose}
          aria-label="Fechar painel"
          className="text-muted-foreground hover:text-foreground shrink-0 ml-2"
        >
          <X className="h-4 w-4" />
        </Button>
      </SidebarHeader>
      
      <SidebarContent className="p-0 overflow-y-auto">
        <div className="p-6">
          {content}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
