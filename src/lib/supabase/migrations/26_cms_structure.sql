-- 26_cms_structure.sql
-- Sistema de Labels Dinâmicos para o CMS

-- 1. Criar a tabela de conteúdo
CREATE TABLE IF NOT EXISTS public.cms_content (
    id text PRIMARY KEY, -- Slug/Key amigável (ex: 'home.hero.title')
    content text NOT NULL,
    category text DEFAULT 'Geral',
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_by uuid REFERENCES auth.users(id)
);

-- 2. Habilitar RLS
ALTER TABLE public.cms_content ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso
DROP POLICY IF EXISTS "Qualquer um pode ler o conteúdo do CMS" ON public.cms_content;
CREATE POLICY "Qualquer um pode ler o conteúdo do CMS" 
    ON public.cms_content FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Apenas admins podem editar o CMS" ON public.cms_content;
CREATE POLICY "Apenas admins podem editar o CMS" 
    ON public.cms_content FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() AND profiles.is_admin = true
        )
    );

-- 3. Inserir alguns labels iniciais (Seed)
INSERT INTO public.cms_content (id, content, category)
VALUES 
    ('home.hero.title', 'Bem-vindo ao Parceiros Promo', 'Home'),
    ('home.hero.subtitle', 'A maior comunidade de afiliados do Brasil.', 'Home'),
    ('courses.hero.title', 'Desenvolva suas habilidades', 'Universidade'),
    ('courses.hero.subtitle', 'Aprenda, pratique e conquiste novos resultados com nossa metodologia de treinamentos premium.', 'Universidade'),
    ('ranking.hero.title', 'Ranking da Alcateia', 'Ranking')
ON CONFLICT (id) DO NOTHING;
