"use client";

import Link from "next/link";
import { X, User as UserIcon } from "lucide-react";
import { Profile } from "@/features/profiles/types";

interface FollowersListModalProps {
  title: string;
  users: Profile[];
  onClose: () => void;
}

export function FollowersListModal({ title, users, onClose }: FollowersListModalProps) {
  return (
    <>
      {/* Backdrop */}
      <div
        className="modal-backdrop z-50"
        onClick={onClose}
      />
      {/* Modal */}
      <div className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-card border border-border/40 rounded-l shadow-2xl flex flex-col max-h-[70vh]">
        <header className="flex items-center justify-between px-lg py-md border-b border-border/40 flex-shrink-0">
          <h2 className="text-18 font-bold text-foreground">{title}</h2>
          <button
            onClick={onClose}
            className="p-xs hover:bg-muted/50 rounded-full transition-colors"
          >
            <X className="w-500 h-500 text-muted-foreground" />
          </button>
        </header>

        <ul className="overflow-y-auto flex-1 p-md flex flex-col gap-xs">
          {users.length === 0 ? (
            <li className="py-2xl text-center text-14 text-muted-foreground">Nenhum usuário encontrado.</li>
          ) : (
            users.map((user) => {
              const names = user.name.trim().split(" ");
              const initials = names.length > 1
                ? (names[0][0] + names[names.length - 1][0]).toUpperCase()
                : names[0].substring(0, 2).toUpperCase();

              return (
                <li key={user.id}>
                  <Link
                    href={`/profile/${user.id}`}
                    onClick={onClose}
                    className="flex items-center gap-md p-sm rounded-m hover:bg-muted/40 transition-colors"
                  >
                    <div className="w-900 h-900 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 border border-border/50 overflow-hidden">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-14 font-semibold text-primary">{initials}</span>
                      )}
                    </div>
                    <span className="text-14 font-semibold text-foreground">{user.name}</span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </>
  );
}
