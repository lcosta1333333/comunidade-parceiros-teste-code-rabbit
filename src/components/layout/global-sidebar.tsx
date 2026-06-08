"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PRIMARY_NAVIGATION, ADMIN_NAVIGATION } from "@/config/navigation";
import { 
  SidebarGroup, 
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { 
  LogOut, 
  Settings, 
  UserPen, 
  ChevronsUpDown, 
  Search,
  ChevronRight
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";
import { signOut } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

export function GlobalSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, isLoading } = useAuth();
  const { state, setOpenMobile, isMobile } = useSidebar();
  const isCollapsed = state === "collapsed";

  console.log("🖥️ GlobalSidebar: Renderizando...", { 
    userEmail: user?.email, 
    isAdmin, 
    isLoading,
    pathname,
    adminNavAvailable: !!ADMIN_NAVIGATION,
    adminNavGroups: ADMIN_NAVIGATION?.length
  });

  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({});

  // Sincroniza abertura de grupos com o pathname
  React.useEffect(() => {
    ADMIN_NAVIGATION.forEach(group => {
      const isMatch = group.items.some(item => pathname.startsWith(item.href));
      if (isMatch) {
        setOpenGroups(prev => ({ ...prev, [group.title]: true }));
      }
    });
  }, [pathname]);

  const handleMobileClose = React.useCallback(() => {
    if (isMobile) {
      // Faster response for mobile, wait just enough for the link click to register
      setTimeout(() => setOpenMobile(false), 150);
    }
  }, [isMobile, setOpenMobile]);

  const { data: pendingCount } = useQuery({
    queryKey: ["admin_pending_reports_count"],
    queryFn: async () => {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "adminGetPendingReportsCount" })
      });
      if (!res.ok) throw new Error("Erro ao buscar contagem de denúncias");
      return res.json() as Promise<number>;
    },
    enabled: !!user && isAdmin,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const [profileName, setProfileName] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(null);

  // Load profile name + avatar
  React.useEffect(() => {
    if (!user) {
      setProfileName("Visitante");
      return;
    }

    // Use email as immediate fallback
    const fallbackName = user.email?.split("@")[0] || "Membro";
    setProfileName(fallbackName);

    const timeoutId = setTimeout(() => {
      // Logic already handled by initial setProfileName above
    }, 3000);

    fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "getUserProfile", args: [user.id] })
    })
      .then(async (res) => {
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error("Erro na busca do perfil");
        const data = await res.json();
        if (data) {
          setProfileName(data.name || "");
          setAvatarUrl(data.avatar_url || null);
        }
      })
      .catch((error) => {
        console.warn("Sidebar: Profile fetch failed, using fallback.", error.message);
        setProfileName(user?.email?.split("@")[0] || "Membro");
      });

    return () => clearTimeout(timeoutId);
  }, [user]);

  async function handleLogout() {
    console.log("GlobalSidebar: Invocando logout...");

    try {
      // Limpa a sessão do Supabase client-side
      await supabase.auth.signOut();

      // Limpa a sessão do NextAuth com compatibilidade de versão (callbackUrl + redirectTo)
      await signOut({ callbackUrl: "/login", redirectTo: "/login" });
    } catch (error) {
      console.error("GlobalSidebar: Erro no logout", error);
      window.location.href = "/login";
    }
  }

  const initials = profileName
    ? profileName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : "?";


  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-card">
      <SidebarTrigger 
        className={cn(
          "absolute top-[28px] -translate-y-1/2 -right-4 z-20 h-7 w-7 rounded-md border bg-background shadow-sm transition-all hover:bg-accent hover:text-accent-foreground md:flex hidden",
          "text-muted-foreground hover:text-foreground"
        )} 
      />
      <SidebarHeader className="flex flex-col pt-4 px-4 pb-2 transition-all duration-300 ease-in-out">
        <div className="flex items-center gap-4 w-full h-6 relative">
          <Link href="/home" aria-label="Página Inicial Parceiros Promo" className="flex items-center shrink-0">
            <Logo 
              variant="symbol" 
              theme="color" 
              className={cn(
                "h-6 w-6 min-w-6 absolute left-0 transition-all duration-300 ease-in-out",
                isCollapsed ? "opacity-100 scale-100" : "opacity-0 scale-75 pointer-events-none"
              )} 
            />
            <Logo 
              variant="horizontal" 
              theme="color" 
              className={cn(
                "h-6 w-auto absolute left-0 transition-all duration-300 ease-in-out origin-left",
                isCollapsed ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
              )} 
            />
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent className="py-4">
        {/* Search Button */}
        <div className={cn("px-3 mb-2", isCollapsed && "px-2")}>
          <button
            onClick={() => window.dispatchEvent(new Event('open-global-search'))}
            aria-label="Pesquisar"
            className={cn(
              "flex items-center gap-2 w-full rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-sm text-muted-foreground hover:bg-muted/60 transition-colors",
              isCollapsed && "h-9 w-9 justify-center px-0 mx-auto"
            )}
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className={cn("flex-1 text-left font-medium", isCollapsed ? "hidden" : "block")}>Pesquisar...</span>
            <kbd className={cn(
              "pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground",
              isCollapsed ? "hidden" : "sm:flex"
            )}>
              ⌘K
            </kbd>
          </button>
        </div>

        <SidebarMenu className="px-2 gap-1">
          {PRIMARY_NAVIGATION.map((item) => {
            const isActive = pathname === item.href;
            const ItemIcon = item.icon || Settings;
            return (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} aria-label={item.label}>
                  <SidebarMenuButton
                    isActive={isActive}
                    tooltip={item.label}
                    onClick={handleMobileClose}
                    className={cn(
                      "transition-colors duration-200",
                      isActive
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <ItemIcon className="h-5 w-5 shrink-0" />
                    <span className="font-bold text-13 tracking-tight group-data-[collapsible=icon]:hidden">{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>

        {/* NAVEGAÇÃO ADMINISTRATIVA */}
        {isAdmin && (
          <div className="mt-4 flex flex-col gap-2 border-t border-border/40 pt-4 pb-2">
            <div className={cn("px-4 text-[10px] font-black uppercase tracking-[0.2em] text-primary/70 mb-2", isCollapsed && "hidden")}>
              Gestão Admin
            </div>
            {ADMIN_NAVIGATION.map((group) => {
              if (!group.items?.length) return null;
              
              const isGroupOpen = openGroups[group.title] || false;
              const hasMultipleItems = group.items.length > 1;

              if (!hasMultipleItems) {
                const item = group.items[0];
                const isActive = pathname === item.href;
                return (
                  <SidebarMenu className="px-2" key={item.href}>
                    <SidebarMenuItem>
                      <Link href={item.href} aria-label={item.label}>
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.label}
                          onClick={handleMobileClose}
                          className={cn(
                            "h-9 rounded-md transition-all duration-200",
                            isActive
                              ? "bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary font-semibold"
                              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                          )}
                        >
                          {(() => {
                            const ItemIcon = item.icon ?? Settings;
                            return <ItemIcon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground/60")} />;
                          })()}
                          <span className="text-13 group-data-[collapsible=icon]:hidden">{item.label}</span>
                        </SidebarMenuButton>
                      </Link>
                    </SidebarMenuItem>
                  </SidebarMenu>
                );
              }

              return (
                <Collapsible 
                  key={group.title} 
                  open={isGroupOpen}
                  onOpenChange={(isOpen) => setOpenGroups(prev => ({ ...prev, [group.title]: isOpen }))}
                  className="group/collapsible"
                >
                  <SidebarGroup className="p-0">
                    <CollapsibleTrigger
                      aria-label={group.title}
                      className={cn(
                        "px-2 h-8 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all group flex items-center justify-between w-full text-left outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md",
                        "group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:-mt-8",
                        isCollapsed && "justify-center px-0 h-10 w-10 mx-auto rounded-lg opacity-100 mt-0"
                      )}
                    >
                      <div className={cn("flex items-center justify-center w-full", !isCollapsed && "hidden")}>
                        {(() => {
                          const GroupIcon = group.items[0]?.icon || Settings;
                          return <GroupIcon className="h-4 w-4" />;
                        })()}
                      </div>
                      <div className={cn("flex items-center justify-between w-full", isCollapsed && "hidden")}>
                        <span className="truncate mr-2">{group.title}</span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 opacity-50" />
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="animate-in fade-in slide-in-from-top-1">
                      <SidebarGroupContent>
                        <SidebarMenu className="px-2 mt-1 gap-1">
                          {group.items?.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                              <SidebarMenuItem key={item.href}>
                                <Link href={item.href} aria-label={item.label}>
                                  <SidebarMenuButton
                                    isActive={isActive}
                                    tooltip={item.label}
                                    onClick={handleMobileClose}
                                    className={cn(
                                      "h-9 rounded-md transition-all duration-200",
                                      isActive
                                        ? "bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary font-semibold"
                                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                                    )}
                                  >
                                    <div className="flex items-center gap-3 w-full h-full">
                                    {(() => {
                                      const ItemIcon = item.icon || Settings;
                                      return <ItemIcon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground/60")} />;
                                    })()}
                                    <span className="text-13 group-data-[collapsible=icon]:hidden">{item.label}</span>
                                    {item.showBadge && pendingCount ? (
                                      <span className="ml-auto min-w-[18px] h-4 flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full px-1 shadow-sm group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1">
                                        {pendingCount > 9 ? "9+" : pendingCount}
                                      </span>
                                    ) : item.showBadge && (
                                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)] group-data-[collapsible=icon]:hidden" />
                                    )}
                                    </div>
                                  </SidebarMenuButton>
                                </Link>
                              </SidebarMenuItem>
                            );
                          })}
                        </SidebarMenu>
                      </SidebarGroupContent>
                    </CollapsibleContent>
                  </SidebarGroup>
                </Collapsible>
              );
            })}
          </div>
        )}
      </SidebarContent>

      {/* Footer — User Menu Dropdown & Notifications */}
      <SidebarFooter className="p-2 flex flex-col gap-2 border-t border-border bg-muted/10">
        <NotificationBell isCollapsed={isCollapsed} />
        
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={profileName ? `Menu do usuário: ${profileName}` : "Menu do usuário"}
            className={cn(
              "flex items-center gap-3 w-full rounded-lg p-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
              isCollapsed && "justify-center"
            )}
          >
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profileName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-12 font-bold text-primary">{initials}</span>
              )}
            </div>
            {!isCollapsed && (
              <>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-13 font-semibold text-foreground truncate">
                    {profileName || "Carregando..."}
                  </span>
                  <span className="text-12 text-muted-foreground truncate">
                    {user?.email || ""}
                  </span>
                </div>
                <ChevronsUpDown className="w-4 h-4 text-muted-foreground shrink-0" />
              </>
            )}
          </DropdownMenuTrigger>

          <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-56">
            {/* Header */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-3 p-2">
                <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={profileName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-12 font-bold text-primary">{initials}</span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-13 font-semibold text-foreground truncate">{profileName}</span>
                  <span className="text-12 text-muted-foreground truncate">{user?.email}</span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            {/* Actions */}
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => router.push("/configuracoes")}>
                <UserPen className="w-4 h-4" />
                Editar perfil
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            {/* Logout */}
            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
