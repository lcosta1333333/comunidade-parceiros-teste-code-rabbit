"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { X, Info, Rocket, AlertTriangle, Bell, Target, ArrowRight } from "lucide-react";
import Link from "next/link";

export type AnnouncementType = 'info' | 'success' | 'warning' | 'error' | 'campaign';
export type AnnouncementVariant = 'minimal' | 'premium';

export interface Announcement {
  id: string;
  title: string;
  content?: string;
  type: AnnouncementType;
  variant?: AnnouncementVariant;
  icon?: string;
  cta_label?: string;
  cta_link?: string;
  is_dismissible: boolean;
  priority: number;
  start_at?: string;
  end_at?: string;
}

const TYPE_CONFIG = {
  info: {
    bg: "bg-blue-50/50 hover:bg-blue-50/80 border-blue-200/50 shadow-blue-900/5",
    accent: "bg-blue-600",
    icon: Info,
    iconColor: "text-blue-600",
    glow: "bg-blue-400/10",
  },
  success: {
    bg: "bg-emerald-50/50 hover:bg-emerald-50/80 border-emerald-200/50 shadow-emerald-900/5",
    accent: "bg-emerald-600",
    icon: Rocket,
    iconColor: "text-emerald-600",
    glow: "bg-emerald-400/10",
  },
  warning: {
    bg: "bg-amber-50/50 hover:bg-amber-50/80 border-amber-200/50 shadow-amber-900/5",
    accent: "bg-amber-600",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
    glow: "bg-amber-400/10",
  },
  error: {
    bg: "bg-rose-50/50 hover:bg-rose-50/80 border-rose-200/50 shadow-rose-900/5",
    accent: "bg-rose-600",
    icon: Bell,
    iconColor: "text-rose-600",
    glow: "bg-rose-400/10",
  },
  campaign: {
    bg: "bg-purple-50/50 hover:bg-purple-50/80 border-purple-200/50 shadow-purple-900/5",
    accent: "bg-purple-600",
    icon: Target,
    iconColor: "text-purple-600",
    glow: "bg-purple-400/10",
  },
};

const ICON_MAP: Record<string, any> = {
  rocket: Rocket,
  bell: Bell,
  alert: AlertTriangle,
  info: Info,
  target: Target,
};

export function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const [isVisible, setIsVisible] = useState(true);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(`announcement-dismissed-${announcement.id}`);
    if (dismissed === "true") {
      setIsDismissed(true);
    }
  }, [announcement.id]);

  const handleDismiss = () => {
    setIsVisible(false);
    if (announcement.is_dismissible) {
      localStorage.setItem(`announcement-dismissed-${announcement.id}`, "true");
    }
  };

  if (!isVisible || isDismissed) return null;

  const variant = announcement.variant || 'premium';
  const config = TYPE_CONFIG[announcement.type] || TYPE_CONFIG.info;
  const CustomIcon = announcement.icon ? ICON_MAP[announcement.icon] : config.icon;

  if (variant === 'minimal') {
    return (
      <section className="animate-in fade-in slide-in-from-top-2 duration-500">
        <div className={cn(
          "relative overflow-hidden rounded-2xl border bg-card p-4 transition-all hover:bg-muted/30 flex items-center justify-between gap-4 group",
          "border-l-4",
          announcement.type === 'info' && "border-l-blue-500",
          announcement.type === 'success' && "border-l-emerald-500",
          announcement.type === 'warning' && "border-l-amber-500",
          announcement.type === 'error' && "border-l-rose-500",
          announcement.type === 'campaign' && "border-l-purple-500"
        )}>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <CustomIcon className={cn("w-4 h-4 shrink-0", config.iconColor)} />
            <div className="flex flex-col min-w-0">
              <h3 className="text-14 font-bold text-foreground truncate">{announcement.title}</h3>
              {announcement.content && (
                <p className="text-12 text-muted-foreground truncate">{announcement.content}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {announcement.cta_label && announcement.cta_link && (
              <Link href={announcement.cta_link}>
                <Button variant="ghost" size="sm" className="h-8 text-12 font-bold gap-1 text-primary hover:text-primary hover:bg-primary/5">
                  {announcement.cta_label}
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            )}
            {announcement.is_dismissible && (
              <button onClick={handleDismiss} aria-label="Ignorar aviso" className="p-1.5 rounded-full hover:bg-muted text-muted-foreground/40 hover:text-foreground transition-colors">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300">
      <div className={cn(
        "relative overflow-hidden rounded-3xl border p-5 lg:p-7 transition-all duration-500 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 group",
        "backdrop-blur-md",
        config.bg
      )}>
        {/* Glow effect */}
        <div className={cn("absolute right-0 top-0 -mr-16 -mt-16 w-64 h-64 rounded-full blur-3xl opacity-40 transition-opacity group-hover:opacity-60", config.glow)} />
        
        <div className="flex items-center gap-5 relative z-10 w-full md:w-auto">
          <div className={cn(
            "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-white/50 shadow-inner p-3 transition-transform group-hover:rotate-6 group-hover:scale-110 duration-500",
            config.accent,
            "bg-opacity-20 backdrop-blur-xl"
          )}>
            <div className={cn("absolute inset-0 rounded-2xl opacity-20 animate-pulse", config.accent)} />
            <CustomIcon className={cn("w-7 h-7 relative z-10", config.iconColor)} />
          </div>
          
          <div className="flex flex-col gap-1">
            <h3 className="text-20 font-black text-foreground tracking-tight leading-tight">{announcement.title}</h3>
            {announcement.content && (
              <p className="text-15 text-muted-foreground/80 leading-relaxed max-w-xl font-medium">
                {announcement.content}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto justify-end">
          {announcement.cta_label && announcement.cta_link && (
            <Link href={announcement.cta_link} className="w-full md:w-auto">
              <Button 
                className={cn(
                  "h-11 font-bold text-14 px-8 gap-3 w-full md:w-auto shadow-sm active:scale-95 transition-all",
                  announcement.type === 'campaign' 
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-purple-500/20" 
                    : "bg-white text-primary border border-primary/20 hover:bg-primary/5 hover:border-primary/40 shadow-sm"
                )}
              >
                {announcement.cta_label}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          )}

          {announcement.is_dismissible && (
            <button 
              onClick={handleDismiss}
              aria-label="Ignorar aviso"
              className="p-3 rounded-full hover:bg-black/5 text-muted-foreground/30 hover:text-foreground transition-all active:scale-90 shrink-0"
              title="Ignorar aviso"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
