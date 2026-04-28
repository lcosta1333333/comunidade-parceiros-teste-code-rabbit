"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Campaign } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Loader2, Save } from "lucide-react";
import { cn } from "@/lib/utils";

const campaignSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  start_date: z.date({
    required_error: "Data de início é obrigatória",
  }),
  end_date: z.date({
    required_error: "Data de fim é obrigatória",
  }),
  status: z.enum(["draft", "active", "finished"]),
  rules_text: z.string().optional(),
  banner_url: z.string().url("URL do banner inválida").optional().or(z.literal("")),
  show_ranking: z.boolean().default(true),
});

type CampaignFormValues = z.infer<typeof campaignSchema>;

interface CampaignFormProps {
  initialData?: Campaign | null;
  onSubmit: (data: CampaignFormValues) => Promise<void>;
  isLoading?: boolean;
}

export function CampaignForm({ initialData, onSubmit, isLoading }: CampaignFormProps) {
  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: initialData?.name || "",
      description: initialData?.description || "",
      start_date: initialData?.start_date ? new Date(initialData.start_date) : new Date(),
      end_date: initialData?.end_date ? new Date(initialData.end_date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: initialData?.status || "draft",
      rules_text: initialData?.rules_text || "",
      banner_url: initialData?.banner_url || "",
      show_ranking: initialData?.show_ranking ?? true,
    },
  });

  const handleSubmit = async (values: CampaignFormValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      console.error("Error submitting campaign:", error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Nome */}
        <div className="space-y-2">
          <Label htmlFor="name">Nome da Campanha</Label>
          <Input 
            id="name" 
            {...form.register("name")} 
            placeholder="Ex: Season 1: O Início"
            className="h-12"
          />
          {form.formState.errors.name && (
            <p className="text-12 text-red-500 font-medium">{form.formState.errors.name.message}</p>
          )}
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label>Status</Label>
          <Select 
            onValueChange={(value: any) => form.setValue("status", value)} 
            defaultValue={form.getValues("status")}
          >
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Selecione o status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Rascunho</SelectItem>
              <SelectItem value="active">Ativa</SelectItem>
              <SelectItem value="finished">Finalizada</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Data Início */}
        <div className="space-y-2">
          <Label>Data de Início</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full h-12 justify-start text-left font-normal",
                  !form.watch("start_date") && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {form.watch("start_date") ? (
                  format(form.watch("start_date"), "PPP", { locale: ptBR })
                ) : (
                  <span>Selecione uma data</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={form.watch("start_date")}
                onSelect={(date) => date && form.setValue("start_date", date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Data Fim */}
        <div className="space-y-2">
          <Label>Data de Fim</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full h-12 justify-start text-left font-normal",
                  !form.watch("end_date") && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {form.watch("end_date") ? (
                  format(form.watch("end_date"), "PPP", { locale: ptBR })
                ) : (
                  <span>Selecione uma data</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={form.watch("end_date")}
                onSelect={(date) => date && form.setValue("end_date", date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Descrição */}
      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea 
          id="description" 
          {...form.register("description")} 
          placeholder="Descreva brevemente o objetivo desta campanha..."
          className="min-h-[100px]"
        />
      </div>

      {/* Banner URL */}
      <div className="space-y-2">
        <Label htmlFor="banner_url">URL do Banner (Opcional)</Label>
        <Input 
          id="banner_url" 
          {...form.register("banner_url")} 
          placeholder="https://exemplo.com/imagem.png"
          className="h-12"
        />
        {form.formState.errors.banner_url && (
          <p className="text-12 text-red-500 font-medium">{form.formState.errors.banner_url.message}</p>
        )}
      </div>

      {/* Regras (Markdown/Texto) */}
      <div className="space-y-2">
        <Label htmlFor="rules_text">Regras da Campanha</Label>
        <Textarea 
          id="rules_text" 
          {...form.register("rules_text")} 
          placeholder="Explique as regras, critérios de pontuação, etc."
          className="min-h-[150px]"
        />
      </div>

      {/* Configurações Extras */}
      <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-border/40">
        <div className="space-y-0.5">
          <Label className="text-14 font-bold">Mostrar Ranking</Label>
          <p className="text-12 text-muted-foreground">Exibir a tabela de classificação para os usuários.</p>
        </div>
        <Switch 
          checked={form.watch("show_ranking")}
          onCheckedChange={(checked) => form.setValue("show_ranking", checked)}
        />
      </div>

      <Button 
        type="submit" 
        className="w-full h-14 text-16 font-bold gap-2 shadow-lg shadow-primary/20"
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <Save className="w-5 h-5" />
        )}
        {initialData ? "Salvar Alterações" : "Criar Campanha"}
      </Button>
    </form>
  );
}
