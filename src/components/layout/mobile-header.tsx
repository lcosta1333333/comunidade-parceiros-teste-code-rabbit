"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useProfileModal } from "@/providers/profile-modal-provider";
import { supabase } from "@/lib/supabase/client";
import { signOut } from "next-auth/react";
import { 
  ArrowLeft, 
  Menu, 
  X, 
  Home, 
  User, 
  Trophy, 
  Settings, 
  LogOut 
} from "lucide-react";

export function MobileHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { openProfile } = useProfileModal();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Dynamic titles mapping
  const getPageTitle = (path: string): string => {
    if (path === "/home") return "Início";
    if (path === "/comunidade") return "Feed";
    if (path === "/ranking") return "Ranking";
    if (path.startsWith("/cursos")) return "Cursos";
    if (path.startsWith("/configuracoes")) return "Configurações";
    if (path.startsWith("/profile")) return "Perfil";
    if (path.startsWith("/campanha")) return "Campanha";
    if (path.startsWith("/admin")) return "Painel Admin";
    return "Comunidade";
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/home");
    }
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    console.log("MobileHeader: Invocando logout...");
    try {
      await supabase.auth.signOut();
      await signOut({ callbackUrl: "/login", redirectTo: "/login" });
    } catch (error) {
      console.error("MobileHeader: Erro no logout", error);
      window.location.href = "/login";
    }
  };

  const menuItems = [
    {
      label: "Home",
      icon: Home,
      action: () => {
        router.push("/home");
        setIsMenuOpen(false);
      }
    },
    {
      label: "Perfil",
      icon: User,
      action: () => {
        if (user?.id) {
          openProfile(user.id);
        } else {
          router.push("/configuracoes");
        }
        setIsMenuOpen(false);
      }
    },
    {
      label: "Ranking",
      icon: Trophy,
      action: () => {
        router.push("/ranking");
        setIsMenuOpen(false);
      }
    },
    {
      label: "Configurações",
      icon: Settings,
      action: () => {
        router.push("/configuracoes");
        setIsMenuOpen(false);
      }
    },
  ];

  return (
    <div className="md:hidden sticky top-0 z-40 w-full flex flex-col">
      {/* Header Bar */}
      <header className="h-14 min-h-[56px] bg-background/85 backdrop-blur-md border-b border-border/40 px-4 flex items-center justify-between w-full shadow-sm select-none">
        {/* Back Button */}
        <button
          onClick={handleBack}
          aria-label="Voltar para a página anterior"
          className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-muted/60 active:scale-90 transition-all text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Title */}
        <span className="text-16 font-bold tracking-tight text-foreground text-center flex-1 mx-2 truncate">
          {getPageTitle(pathname)}
        </span>

        {/* Hamburger Menu Toggle */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
          className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-muted/60 active:scale-90 transition-all text-muted-foreground hover:text-foreground cursor-pointer"
        >
          {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Slide-Down Navigation Overlay */}
      {isMenuOpen && (
        <>
          {/* Backdrop for click out */}
          <div 
            className="fixed inset-0 top-14 bg-black/40 backdrop-blur-xs z-30 transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsMenuOpen(false)}
          />
          
          <nav className="absolute top-14 left-0 right-0 bg-background/95 backdrop-blur-md border-b border-border/60 shadow-2xl z-40 p-4 flex flex-col gap-1.5 animate-in fade-in slide-in-from-top-4 duration-200">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="w-full h-12 px-4 rounded-xl flex items-center gap-3 text-left font-bold text-14 text-muted-foreground hover:bg-primary/5 hover:text-primary transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Icon className="w-5 h-5 shrink-0 opacity-70" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            
            <div className="h-px bg-border/60 my-2" />

            <button
              onClick={handleLogout}
              className="w-full h-12 px-4 rounded-xl flex items-center gap-3 text-left font-bold text-14 text-red-500 hover:bg-red-500/5 transition-all active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="w-5 h-5 shrink-0 opacity-70" />
              <span>Sair</span>
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
