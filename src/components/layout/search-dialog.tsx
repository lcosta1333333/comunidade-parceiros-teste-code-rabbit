"use client";

import { useEffect, useState } from "react";
import { Search, Loader2, BookOpen, MessageSquare, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useDebounce } from "use-debounce";
import { useProfileModal } from "@/providers/profile-modal-provider";
import { cn } from "@/lib/utils";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface SearchResult {
  type: "post" | "profile" | "course";
  id: string;
  title: string;
}

export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebounce(query, 300);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const router = useRouter();
  const { openProfile } = useProfileModal();

  // Listen for the global search trigger event
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("open-global-search", handleOpen);
    return () => window.removeEventListener("open-global-search", handleOpen);
  }, []);

  const handleClose = () => setIsOpen(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
      setIsError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    async function performSearch() {
      if (!debouncedQuery.trim() || debouncedQuery.length < 2) {
        setResults([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const [
          { data: posts },
          { data: profiles },
          { data: courses }
        ] = await Promise.all([
          supabase.from("posts").select("id, title").ilike("title", `%${debouncedQuery}%`).limit(5),
          supabase.from("profiles").select("id, name").ilike("name", `%${debouncedQuery}%`).limit(5),
          supabase.from("courses").select("id, title").ilike("title", `%${debouncedQuery}%`).limit(5)
        ]);

        const combined: SearchResult[] = [
          ...(posts || []).map((p: any) => ({ type: "post" as const, id: p.id, title: p.title })),
          ...(profiles || []).map((p: any) => ({ type: "profile" as const, id: p.id, title: p.name })),
          ...(courses || []).map((p: any) => ({ type: "course" as const, id: p.id, title: p.title })),
        ];

        setResults(combined);
        setIsError(false);
      } catch (err) {
        console.error(err);
        setIsError(true);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }
    
    performSearch();
  }, [debouncedQuery]);

  const handleSelect = (item: SearchResult) => {
    handleClose();
    if (item.type === "post") {
      router.push(`/comunidade?openPostId=${item.id}`);
    } else if (item.type === "course") {
      router.push(`/cursos/${item.id}`);
    } else if (item.type === "profile") {
      openProfile(item.id);
    }
  };

  const posts = results.filter(r => r.type === "post");
  const profiles = results.filter(r => r.type === "profile");
  const courses = results.filter(r => r.type === "course");

  return (
    <CommandDialog 
      open={isOpen} 
      onOpenChange={(open) => !open && handleClose()}
      title="Busca Global"
      description="Pesquise posts, membros ou cursos"
    >
      <CommandInput 
        placeholder="O que você está procurando?" 
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="max-h-[60vh]">
        {isLoading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}
        
        {!isLoading && results.length === 0 && query.length > 1 && (
          <CommandEmpty>Nenhum resultado encontrado para "{query}".</CommandEmpty>
        )}

        {isError && (
          <div className="py-6 text-center text-sm text-destructive">
            Erro ao buscar dados. Tente novamente.
          </div>
        )}

        {posts.length > 0 && (
          <CommandGroup heading="Publicações">
            {posts.map((item) => (
              <CommandItem 
                key={`${item.type}-${item.id}`} 
                onSelect={() => handleSelect(item)}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">Comunidade</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {profiles.length > 0 && (
          <CommandGroup heading="Membros">
            {profiles.map((item) => (
              <CommandItem 
                key={`${item.type}-${item.id}`} 
                onSelect={() => handleSelect(item)}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10 text-green-500">
                  <User className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">Perfil</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {courses.length > 0 && (
          <CommandGroup heading="Cursos">
            {courses.map((item) => (
              <CommandItem 
                key={`${item.type}-${item.id}`} 
                onSelect={() => handleSelect(item)}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">Aprendizado</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
