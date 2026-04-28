"use client";

import { createContext, useContext, useState, useCallback } from "react";
import dynamic from "next/dynamic";

// Lazy-load ProfileModal to avoid blocking compilation
const ProfileModal = dynamic(
  () => import("@/features/profiles/components/profile-modal").then((m) => ({ default: m.ProfileModal })),
  { ssr: false }
);

interface ProfileModalContextType {
  openProfile: (id: string) => void;
  closeProfile: () => void;
}

const ProfileModalContext = createContext<ProfileModalContextType>({
  openProfile: () => {},
  closeProfile: () => {},
});

export const useProfileModal = () => useContext(ProfileModalContext);

interface ProfileModalProviderProps {
  children: React.ReactNode;
  onOpenPost?: (postId: string) => void;
}

export function ProfileModalProvider({ children, onOpenPost }: ProfileModalProviderProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  const openProfile = useCallback((id: string) => setSelectedProfileId(id), []);
  const closeProfile = useCallback(() => setSelectedProfileId(null), []);

  const handleOpenPost = useCallback((postId: string) => {
    closeProfile();
    setTimeout(() => onOpenPost?.(postId), 80);
  }, [closeProfile, onOpenPost]);

  return (
    <ProfileModalContext.Provider value={{ openProfile, closeProfile }}>
      {children}
      {selectedProfileId && (
        <ProfileModal
          profileId={selectedProfileId}
          onClose={closeProfile}
          onOpenPost={handleOpenPost}
        />
      )}
    </ProfileModalContext.Provider>
  );
}
