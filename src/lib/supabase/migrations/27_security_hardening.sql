-- 27_security_hardening.sql
-- Fortalecimento de Segurança e Estrutura antes da Homologação

-- 1. CORREÇÃO DE RLS: Tabela de Cursos (MUITO IMPORTANTE)
-- Removemos a política temporária que era "aberta"
DROP POLICY IF EXISTS "Acesso temporário admin escrita cursos" ON public.courses;
DROP POLICY IF EXISTS "Acesso temporário admin escrita módulos" ON public.modules;
DROP POLICY IF EXISTS "Acesso temporário admin escrita aulas" ON public.lessons;

-- Criamos políticas definitivas baseadas em profiles.is_admin
CREATE POLICY "Apenas admins podem modificar cursos" 
    ON public.courses FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Apenas admins podem modificar módulos" 
    ON public.modules FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Apenas admins podem modificar aulas" 
    ON public.lessons FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

-- 2. CRIAÇÃO DE TABELAS AUSENTES (Resolvendo Erros 404)
CREATE TABLE IF NOT EXISTS public.notifications (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    type text NOT NULL,
    title text,
    message text,
    content jsonb DEFAULT '{}'::jsonb,
    link text,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.reports (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    target_type text NOT NULL, -- 'post', 'comment', 'user'
    target_id uuid NOT NULL,
    reason text NOT NULL,
    details text,
    status text DEFAULT 'pending', -- 'pending', 'resolved', 'dismissed'
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem suas próprias notificações" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Qualquer um pode reportar conteúdo" ON public.reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Apenas admins veem reports" ON public.reports FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

-- 3. GAMIFICAÇÃO: Limite Diário de Pontos (Anti-Abuso)
-- Adicionando metadata para controle de data na user_stats ou verificando eventos recentes
CREATE OR REPLACE FUNCTION public.handle_event_points() 
RETURNS TRIGGER AS $$
DECLARE
    daily_total integer;
BEGIN
    -- Verificar quantos pontos o usuário ganhou HOJE
    SELECT COALESCE(SUM(points), 0) INTO daily_total 
    FROM public.events 
    WHERE user_id = NEW.user_id 
    AND created_at >= CURRENT_DATE;

    -- Se exceder 150 pontos por dia (exemplo), o evento é registrado mas os pontos são zerados na atualização dos stats
    IF daily_total > 150 THEN
        NEW.points := 0; 
    END IF;

    -- Upsert na stats
    INSERT INTO public.user_stats (user_id, total_points, weekly_points, monthly_points, last_updated)
    VALUES (NEW.user_id, NEW.points, NEW.points, NEW.points, now())
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = user_stats.total_points + EXCLUDED.total_points,
    weekly_points = user_stats.weekly_points + EXCLUDED.weekly_points,
    monthly_points = user_stats.monthly_points + EXCLUDED.monthly_points,
    last_updated = now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
