"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { AppContainer } from "@/components/shared/app-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, Search, Type, Globe, Layout, GraduationCap, Trophy, Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  AdminHeader, 
  AdminSection, 
  AdminActionButton, 
  AdminStateMessage 
} from "@/components/admin/admin-components";

interface CMSItem {
  id: string;
  content: string;
  category: string;
}

export default function AdminCMSPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [editingValues, setEditingValues] = useState<Record<string, string>>({});

  const { data: labels = [], isLoading } = useQuery({
    queryKey: ["admin-cms-labels"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cms_content")
        .select("*")
        .order("id");
      if (error) throw error;
      return data as CMSItem[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { error } = await supabase
        .from("cms_content")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-cms-labels"] });
      queryClient.invalidateQueries({ queryKey: ["cms-content"] });
      alert("Conteúdo atualizado com sucesso! 💎");
    }
  });

  const categories = ["Todos", "Home", "Universidade", "Ranking", "Geral"];

  const filteredLabels = labels.filter(label => {
    const matchesSearch = label.id.toLowerCase().includes(search.toLowerCase()) || 
                         label.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === "Todos" || label.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleInputChange = (id: string, value: string) => {
    setEditingValues(prev => ({ ...prev, [id]: value }));
  };

  const handleSave = (id: string) => {
    const newContent = editingValues[id];
    if (newContent !== undefined) {
      updateMutation.mutate({ id, content: newContent });
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch(cat) {
      case 'Home': return <Layout className="w-3.5 h-3.5" />;
      case 'Universidade': return <GraduationCap className="w-3.5 h-3.5" />;
      case 'Ranking': return <Trophy className="w-3.5 h-3.5" />;
      default: return <Globe className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="flex flex-col gap-10 pb-40 animate-in fade-in duration-700">
      <AdminHeader 
        title="Editor de Textos"
        description="Altere títulos, textos e copies de toda a plataforma em tempo real sem precisar de código."
        icon={Type}
        category="CMS / Conteúdo Estático"
      />

      <AdminSection 
        title="Busca e Filtros"
        description="Encontre rapidamente o texto que deseja editar filtrando por categoria ou pesquisando termos."
      >
        <div className="flex flex-col md:flex-row gap-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            <Input 
              placeholder="Buscar por ID ou conteúdo (ex: 'Bem-vindo')..." 
              className="pl-12 h-12 bg-muted/20 border-border/40 focus:bg-background transition-all rounded-xl font-medium"
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
            {categories.map((cat: any) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-12 font-black transition-all whitespace-nowrap flex items-center gap-2 border shadow-sm",
                  activeCategory === cat 
                    ? "bg-primary text-primary-foreground border-primary shadow-primary/20 scale-105" 
                    : "bg-background text-muted-foreground border-border/60 hover:border-primary/30 hover:text-primary"
                )}
              >
                {getCategoryIcon(cat)}
                {cat}
              </button>
            ))}
          </div>
        </div>
      </AdminSection>

      {isLoading ? (
        <AdminStateMessage type="loading" message="Sincronizando banco de dados de conteúdo..." />
      ) : (
        <div className="grid gap-6">
          <div className="flex items-center gap-2 px-2 text-11 font-black text-muted-foreground/60 uppercase tracking-widest">
            <Hash className="w-3 h-3" />
            Mostrando {filteredLabels.length} itens encontrados
          </div>
          
          {filteredLabels.map((label) => (
            <div key={label.id} className="bg-card border border-border/60 rounded-[32px] p-6 md:p-8 shadow-sm hover:border-primary/20 transition-all group/card relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary/0 group-hover/card:bg-primary/40 transition-all" />
              
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="flex flex-col gap-3 lg:w-1/3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-black uppercase tracking-wider">
                      {label.category}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-11 font-black text-muted-foreground/40 uppercase tracking-tighter">Identificador Único</span>
                    <code className="text-14 font-black text-foreground break-all" title={label.id}>{label.id}</code>
                  </div>
                </div>
                
                <div className="flex-1 flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <span className="text-11 font-black text-muted-foreground/40 uppercase tracking-tighter">Conteúdo Atual</span>
                    <Textarea 
                      defaultValue={label.content}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleInputChange(label.id, e.target.value)}
                      className="min-h-[100px] bg-muted/20 border-border/40 focus:bg-background transition-all text-15 font-medium leading-relaxed rounded-2xl p-4"
                    />
                  </div>
                  
                  <div className="flex justify-end">
                    <AdminActionButton 
                      label={updateMutation.isPending && updateMutation.variables?.id === label.id ? "Salvando..." : "Salvar Alteração"}
                      onClick={() => handleSave(label.id)}
                      isLoading={updateMutation.isPending && updateMutation.variables?.id === label.id}
                      disabled={editingValues[label.id] === undefined}
                      icon={Save}
                      className="rounded-2xl h-12"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {filteredLabels.length === 0 && (
            <AdminStateMessage type="empty" message="Nenhum label encontrado para esta busca ou categoria." />
          )}
        </div>
      )}
    </div>
  );
}
