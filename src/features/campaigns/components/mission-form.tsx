"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Mission } from "../types";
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
import { Loader2, Save, ShieldCheck } from "lucide-react";

const missionSchema = z.object({
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
  description: z.string().min(5, "Descrição é obrigatória"),
  xp_reward: z.number().min(0, "XP deve ser positivo"),
  order: z.number().min(0, "Ordem deve ser positiva"),
  status: z.enum(["active", "inactive"]),
  validation_type: z.enum(["manual", "auto"]).default("manual"),
  proof_required: z.boolean().default(false),
  proof_type: z.enum(["image", "text", "link", "any"]).nullable().optional(),
  max_completions: z.number().min(0, "Limite deve ser positivo").nullable().optional(),
});

type MissionFormValues = z.infer<typeof missionSchema>;

interface MissionFormProps {
  initialData?: Mission | null;
  campaignId: string;
  onSubmit: (data: Partial<Mission>) => Promise<void>;
  isLoading?: boolean;
}

export function MissionForm({ initialData, campaignId, onSubmit, isLoading }: MissionFormProps) {
  const form = useForm<MissionFormValues>({
    resolver: zodResolver(missionSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      xp_reward: initialData?.xp_reward || 50,
      order: initialData?.order || 0,
      status: initialData?.status || "active",
      validation_type: initialData?.validation_type || "manual",
      proof_required: initialData?.proof_required || false,
      proof_type: initialData?.proof_type === null ? "any" : (initialData?.proof_type || "text"),
      max_completions: initialData?.max_completions || null,
    },
  });

  const handleSubmit = async (values: MissionFormValues) => {
    try {
      // Normalização: se o tipo de prova for "any", enviamos null para o banco
      // para satisfazer constraints de tipos específicos e representar "qualquer"
      const normalizedValues = {
        ...values,
        proof_type: values.proof_type === "any" ? null : values.proof_type,
        campaign_id: campaignId,
      };

      await onSubmit(normalizedValues);
    } catch (error) {
      console.error("Error submitting mission:", error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Título */}
        <div className="space-y-2">
          <Label htmlFor="title">Título da Missão</Label>
          <Input 
            id="title" 
            {...form.register("title")} 
            placeholder="Ex: Complete seu perfil"
            className="h-12 bg-white text-foreground border-input focus:ring-primary/10"
          />
          {form.formState.errors.title && (
            <p className="text-12 text-red-500 font-medium">{form.formState.errors.title.message}</p>
          )}
        </div>

        {/* XP Reward */}
        <div className="space-y-2">
          <Label htmlFor="xp_reward">XP / Recompensa</Label>
          <Input 
            id="xp_reward" 
            type="number"
            {...form.register("xp_reward", { valueAsNumber: true })} 
            className="h-12 bg-white text-foreground border-input focus:ring-primary/10"
          />
        </div>

        {/* Ordem */}
        <div className="space-y-2">
          <Label htmlFor="order">Ordem de Exibição</Label>
          <Input 
            id="order" 
            type="number"
            {...form.register("order", { valueAsNumber: true })} 
            className="h-12 bg-white text-foreground border-input focus:ring-primary/10"
          />
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label>Status</Label>
          <Select 
            onValueChange={(value: any) => form.setValue("status", value)} 
            defaultValue={form.getValues("status")}
          >
            <SelectTrigger className="h-12 bg-white text-foreground border-input focus:ring-primary/10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Ativa</SelectItem>
              <SelectItem value="inactive">Inativa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Limite de Conclusões */}
        <div className="space-y-2">
          <Label htmlFor="max_completions">Limite de Conclusões (Opcional)</Label>
          <Input 
            id="max_completions" 
            type="number"
            {...form.register("max_completions", { 
              valueAsNumber: true,
              setValueAs: (v) => v === "" ? null : parseInt(v, 10)
            })} 
            placeholder="Ex: 100 (vazio para ilimitado)"
            className="h-12 bg-white text-foreground border-input focus:ring-primary/10"
          />
        </div>
      </div>

      {/* Descrição */}
      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea 
          id="description" 
          {...form.register("description")} 
          placeholder="O que o usuário precisa fazer para completar esta missão?"
          className="min-h-[100px] bg-white text-foreground border-input focus:ring-primary/10"
        />
        {form.formState.errors.description && (
          <p className="text-12 text-red-500 font-medium">{form.formState.errors.description.message}</p>
        )}
      </div>

      {/* Configuração de Validação */}
      <div className="space-y-4 p-6 bg-muted/20 rounded-3xl border border-border/40">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h4 className="text-16 font-bold tracking-tight">Validação e Provas</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-border/40">
            <div className="space-y-0.5">
              <Label className="text-14 font-bold">Exigir Prova?</Label>
              <p className="text-12 text-muted-foreground">O usuário deve enviar algo.</p>
            </div>
            <Switch 
              checked={form.watch("proof_required")}
              onCheckedChange={(checked) => form.setValue("proof_required", checked)}
            />
          </div>

          {form.watch("proof_required") && (
            <div className="space-y-2">
              <Label>Tipo de Prova</Label>
              <Select 
                onValueChange={(value: any) => form.setValue("proof_type", value)} 
                defaultValue={form.getValues("proof_type") || "text"}
              >
                <SelectTrigger className="h-12 bg-white border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Texto / Relato</SelectItem>
                  <SelectItem value="link">Link Externo</SelectItem>
                  <SelectItem value="image">Upload de Imagem</SelectItem>
                  <SelectItem value="any">Qualquer um dos acima</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="mt-4 p-4 bg-primary/5 rounded-xl border border-primary/10">
          <p className="text-12 text-primary font-medium">
            <strong>Nota:</strong> Atualmente apenas validação <strong>Manual</strong> está disponível para este tipo de missão.
          </p>
        </div>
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
        {initialData ? "Salvar Alterações" : "Criar Missão"}
      </Button>
    </form>
  );
}
