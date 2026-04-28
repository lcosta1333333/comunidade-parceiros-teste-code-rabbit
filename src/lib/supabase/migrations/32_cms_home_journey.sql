-- 32_cms_home_journey.sql
-- Tabela para gerenciar blocos de jornada dinâmica na Home

CREATE TABLE IF NOT EXISTS public.cms_home_journey (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    badge_label text NOT NULL DEFAULT 'Guia de Início',
    title text NOT NULL,
    description text,
    cta_label text DEFAULT 'Ir para próxima missão',
    cta_link text DEFAULT '#',
    cta_enabled boolean DEFAULT true,
    total_steps integer NOT NULL DEFAULT 3,
    steps jsonb NOT NULL DEFAULT '[]'::jsonb, -- Array de { label: string, milestone_id: string }
    is_active boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS
ALTER TABLE public.cms_home_journey ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso
DROP POLICY IF EXISTS "Qualquer um pode ler a jornada ativa" ON public.cms_home_journey;
CREATE POLICY "Qualquer um pode ler a jornada ativa" 
    ON public.cms_home_journey FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Apenas admins podem gerenciar jornadas" ON public.cms_home_journey;
CREATE POLICY "Apenas admins podem gerenciar jornadas" 
    ON public.cms_home_journey FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() AND profiles.is_admin = true
        )
    );

-- Trigger para garantir apenas uma jornada ativa por vez
CREATE OR REPLACE FUNCTION public.handle_single_active_journey()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_active = true THEN
        UPDATE public.cms_home_journey SET is_active = false WHERE id != NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_single_active_journey
    BEFORE INSERT OR UPDATE ON public.cms_home_journey
    FOR EACH ROW EXECUTE FUNCTION public.handle_single_active_journey();

-- Inserir jornada inicial (Seed)
INSERT INTO public.cms_home_journey (
    badge_label, 
    title, 
    description, 
    cta_label, 
    cta_link, 
    total_steps, 
    is_active,
    steps
) VALUES (
    'Guia de Início',
    'Pronto para sua primeira conquista?',
    'Complete as missões iniciais para subir de nível e desbloquear novas funcionalidades na comunidade.',
    'Ir para próxima missão',
    '/comunidade',
    3,
    true,
    '[
        {"label": "Começar um curso", "milestone_id": "course"},
        {"label": "Criar uma publicação", "milestone_id": "post"},
        {"label": "Comentar em um post", "milestone_id": "comment"}
    ]'::jsonb
) ON CONFLICT DO NOTHING;
