"use client";

import { Bell, MessageSquare, Heart, CheckCircle2, XCircle, Trophy, Users, Rocket, TrendingUp } from "lucide-react";
import { useNotifications, Notification } from "../hooks/use-notifications";
import { useAuth } from "@/providers/auth-provider";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

export function NotificationBell({ isCollapsed }: { isCollapsed?: boolean }) {
  const { user } = useAuth();
  const router = useRouter();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications(user?.id);

  const handleNotificationClick = (n: Notification) => {
    markAsRead.mutate(n.id);
    if (n.link) router.push(n.link);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'comment': return <MessageSquare className="w-4 h-4 text-blue-500" />;
      case 'reply': return <MessageSquare className="w-4 h-4 text-purple-500" />;
      case 'like': return <Heart className="w-4 h-4 text-red-500 fill-red-500" />;
      case 'post_fixed': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'post_liked': return <Heart className="w-4 h-4 text-red-500 fill-red-500" />;
      case 'post_commented': return <MessageSquare className="w-4 h-4 text-blue-500" />;
      case 'mission_approved': return <Trophy className="w-4 h-4 text-green-500" />;
      case 'mission_rejected': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'new_follower': return <Users className="w-4 h-4 text-purple-500" />;
      case 'new_campaign': return <Rocket className="w-4 h-4 text-orange-500" />;
      case 'rank_up': return <TrendingUp className="w-4 h-4 text-yellow-500" />;
      default: return <Bell className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getLabel = (n: Notification) => {
    switch (n.type) {
      case 'comment': return "comentou no seu post";
      case 'reply': return "respondeu ao seu comentário";
      case 'like': return "curtiu sua publicação";
      case 'post_fixed': return "fixou seu post";
      case 'post_liked': return "curtiu seu post";
      case 'post_commented': return "comentou no seu post";
      case 'new_follower': return "começou a seguir você";
      default: return "enviou uma notificação";
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger 
        aria-label={unreadCount > 0 ? `Notificações: ${unreadCount} não lidas` : "Notificações"}
        className={cn(
          "flex items-center gap-3 w-full h-10 px-3 rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all relative group",
          isCollapsed && "justify-center px-0"
        )}
      >
        <div className="relative">
          <Bell className="h-5 w-5 shrink-0" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-destructive px-1 text-10 font-bold text-white ring-2 ring-background shadow-sm">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
        {!isCollapsed && (
          <span className="font-medium text-sm flex-1 text-left">Notificações</span>
        )}
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align={isCollapsed ? "start" : "end"} className="w-80 p-0 shadow-2xl border-border/40 overflow-hidden rounded-2xl">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between p-4 bg-muted/30">
            <span className="text-14 font-bold tracking-tight text-foreground">Alertas</span>
            {unreadCount > 0 && (
              <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => markAllAsRead.mutate()}
                  className="h-8 text-xs font-bold text-primary hover:bg-primary/10"
              >
                Marcar tudo como lido
              </Button>
            )}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        
        <DropdownMenuSeparator className="m-0" />
        
        <div className="max-h-[350px] overflow-y-auto custom-scrollbar">
          {notifications.length > 0 ? (
            notifications.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={cn(
                  "flex items-start gap-4 p-4 cursor-pointer transition-colors border-b border-border/10 last:border-0",
                  !n.is_read ? "bg-primary/[0.03] hover:bg-primary/[0.06]" : "opacity-80 grayscale-[0.3]"
                )}
              >
                <div className="relative shrink-0">
                  {(['mission_approved', 'mission_rejected', 'new_campaign', 'rank_up'].includes(n.type)) ? (
                    <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center border border-border/40">
                      {getIcon(n.type)}
                    </div>
                  ) : (
                    <Avatar className="w-9 h-9 border border-border/40">
                      {n.actor?.avatar_url ? (
                        <AvatarImage src={n.actor.avatar_url} />
                      ) : (
                        <AvatarFallback className="text-10 font-bold bg-muted">
                          {n.actor?.name?.substring(0, 2).toUpperCase() || "UN"}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  )}
                  {!(['mission_approved', 'mission_rejected', 'new_campaign', 'rank_up'].includes(n.type)) && (
                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm border border-border/10">
                      {getIcon(n.type)}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  {(['mission_approved', 'mission_rejected', 'new_campaign', 'rank_up'].includes(n.type)) ? (
                    <>
                      <p className="text-13 font-bold text-foreground leading-snug break-words">
                        {n.title}
                      </p>
                      <p className="text-12 text-muted-foreground leading-snug break-words">
                        {n.message}
                      </p>
                    </>
                  ) : (
                    <p className="text-13 font-medium text-foreground leading-snug break-words">
                      <span className="font-bold">{n.actor?.name || "Alguém"}</span> {getLabel(n)}
                    </p>
                  )}
                  <span className="text-11 text-muted-foreground/60 font-medium">
                    {formatTimeAgo(n.created_at)}
                  </span>
                </div>
                
                {!n.is_read && (
                    <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                )}
              </DropdownMenuItem>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-muted/40 flex items-center justify-center mb-3">
                <Bell className="w-6 h-6 text-muted-foreground/30" />
              </div>
              <p className="text-13 font-bold text-muted-foreground">Nenhuma notificação por aqui.</p>
              <p className="text-11 text-muted-foreground/50 mt-1 tracking-tight">Fique atento ao seu Feed!</p>
            </div>
          )}
        </div>
        
        <DropdownMenuSeparator className="m-0" />
        <button 
          className="w-full py-3 text-12 font-bold tracking-tight text-muted-foreground hover:bg-muted/50 transition-all border-t border-border/10"
          onClick={() => router.push("/feed")}
        >
          Ver histórico completo
        </button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
