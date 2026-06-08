"use client";

import React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GlobalSidebar } from "@/components/layout/global-sidebar";
import { ContextSidebar } from "@/components/layout/context-sidebar";
import { SearchDialog } from "@/components/layout/search-dialog";
import { ContextSidebarProvider } from "@/providers/context-sidebar-provider";
import { MobileHeader } from "@/components/layout/mobile-header";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen>
        <ContextSidebarProvider>
          <div className="flex h-screen bg-background w-full overflow-hidden">
            <GlobalSidebar />
            <ContextSidebar />
            <main className="flex-1 flex flex-col w-full overflow-y-auto">
              <MobileHeader />
              {children}
            </main>
          </div>
          <SearchDialog />
        </ContextSidebarProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}
