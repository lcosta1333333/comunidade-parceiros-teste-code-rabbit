import { Home, Users, Trophy, Settings, BookOpen, ShieldCheck, Zap, History, LayoutDashboard, Map } from "lucide-react";

// Navegação principal orientada ao fluxo do produto
export const PRIMARY_NAVIGATION = [
  {
    label: "Inicio",
    href: "/home",
    icon: Home,
  },
  {
    label: "Feed",
    href: "/comunidade",
    icon: Users,
  },
  {
    label: "Cursos",
    href: "/cursos",
    icon: BookOpen,
  },
  {
    label: "Ranking",
    href: "/ranking",
    icon: Trophy,
  },
];

// Navegação secundária e recursos do sistema (ADMIN)
export const ADMIN_NAVIGATION = [
  {
    title: "Administração",
    items: [
      { label: "Visão Geral", href: "/admin", icon: LayoutDashboard },
    ]
  },
  {
    title: "Gestão de Conteúdo (CMS)",
    items: [
      { label: "Jornada do Usuário", href: "/admin/cms/jornada", icon: Map },
      { label: "Campanhas e Seasons", href: "/admin/cms/campanhas", icon: Trophy },
      { label: "Editor de Textos", href: "/admin/cms/labels", icon: LayoutDashboard },
      { label: "Avisos Globais", href: "/admin/avisos", icon: ShieldCheck },
      { label: "Catálogo de Cursos", href: "/admin/cursos", icon: BookOpen },
    ]
  },
  {
    title: "Comunidade",
    items: [
      { label: "Denúncias e Moderação", href: "/admin/moderacao", icon: ShieldCheck, showBadge: true },
      { label: "Gestão de Membros", href: "/admin/usuarios", icon: Users },
    ]
  },
  {
    title: "Configurações",
    items: [
      { label: "Feature Flags", href: "/admin/feature-flags", icon: Zap },
      { label: "Logs de Auditoria", href: "/admin/auditoria", icon: History },
    ]
  }
];

export const SECONDARY_NAVIGATION = []; // Limpando para migrar para ADMIN_NAVIGATION acima
