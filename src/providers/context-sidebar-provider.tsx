"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface ContextSidebarContextType {
  content: ReactNode | null;
  title: string;
  className?: string;
  width: string;
  setContent: (content: ReactNode | null, title?: string, className?: string, width?: string) => void;
  setTitle: (title: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  clear: () => void;
}

const ContextSidebarContext = createContext<ContextSidebarContextType | undefined>(undefined);

export function ContextSidebarProvider({ children }: { children: ReactNode }) {
  const [content, setContentState] = useState<ReactNode | null>(null);
  const [title, setTitle] = useState<string>("Detalhes");
  const [className, setClassName] = useState<string | undefined>(undefined);
  const [width, setWidth] = useState<string>("400px");
  const [isOpen, setIsOpen] = useState(true);

  const setContent = useCallback((newContent: ReactNode | null, newTitle?: string, newClassName?: string, newWidth?: string) => {
    setContentState(newContent);
    if (newTitle) setTitle(newTitle);
    setClassName(newClassName);
    if (newWidth) setWidth(newWidth);
    if (newContent) setIsOpen(true);
  }, []);

  const clear = useCallback(() => {
    setContentState(null);
    setTitle("Detalhes");
    setClassName(undefined);
    setWidth("400px");
    setIsOpen(false);
  }, []);

  return (
    <ContextSidebarContext.Provider value={{ content, title, className, width, setContent, setTitle, isOpen, setIsOpen, clear }}>
      {children}
    </ContextSidebarContext.Provider>
  );
}

export function useContextSidebar() {
  const context = useContext(ContextSidebarContext);
  if (context === undefined) {
    throw new Error("useContextSidebar must be used within a ContextSidebarProvider");
  }
  return context;
}
