-- 34_fix_critical_admin_tables.sql
-- Garante que as tabelas fundamentais existam e estejam com o schema correto para o Admin

-- ==========================================
-- 1. TABELA DE REPORTS (DENÚNCIAS)
-- ==========================================

-- Tipos se não existirem
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_target_type') THEN
        CREATE TYPE report_target_type AS ENUM ('post', 'comment');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
        CREATE TYPE report_status AS ENUM ('pending', 'resolved', 'ignored');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_type report_target_type NOT NULL,
    target_id UUID NOT NULL,
    reason TEXT NOT NULL,
    status report_status DEFAULT 'pending',
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Garantir coluna author_id
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reports' AND column_name = 'author_id') THEN
        ALTER TABLE public.reports ADD COLUMN author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
CREATE POLICY "Users can create reports" ON public.reports
    FOR INSERT WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Admins can view reports" ON public.reports;
CREATE POLICY "Admins can view reports" ON public.reports
    FOR SELECT USING (
        EXISTS ( SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true )
    );

DROP POLICY IF EXISTS "Admins can update report status" ON public.reports;
CREATE POLICY "Admins can update report status" ON public.reports
    FOR UPDATE USING (
        EXISTS ( SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true )
    );

-- ==========================================
-- 2. TABELA CMS_HOME_JOURNEY (JORNADA)
-- ==========================================

CREATE TABLE IF NOT EXISTS public.cms_home_journey (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    badge_label text NOT NULL DEFAULT 'Guia de Início',
    title text NOT NULL,
    description text,
    cta_label text DEFAULT 'Ir para próxima missão',
    cta_link text DEFAULT '#',
    cta_enabled boolean DEFAULT true,
    total_steps integer NOT NULL DEFAULT 3,
    steps jsonb NOT NULL DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.cms_home_journey ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Qualquer um pode ler a jornada ativa" ON public.cms_home_journey;
CREATE POLICY "Qualquer um pode ler a jornada ativa" ON public.cms_home_journey FOR SELECT USING (true);

DROP POLICY IF EXISTS "Apenas admins podem gerenciar jornadas" ON public.cms_home_journey;
CREATE POLICY "Apenas admins podem gerenciar jornadas" ON public.cms_home_journey FOR ALL USING (
    EXISTS ( SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true )
);

-- Seed básico se estiver vazio
INSERT INTO public.cms_home_journey (title, badge_label, is_active, steps)
SELECT 'Pronto para sua primeira conquista?', 'Guia de Início', true, '[{"label": "Começar", "milestone_id": "course"}]'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.cms_home_journey);
