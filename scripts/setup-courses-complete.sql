-- scripts/setup-courses-complete.sql
-- Este script cria as tabelas de cursos e popula com dados iniciais.
-- Execute este script no SQL Editor do Supabase.

-- 1. Tabelas (Schema)
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  is_published boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.modules (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  "order" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id uuid REFERENCES public.modules(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text,
  "order" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_progress (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE NOT NULL,
  completed boolean DEFAULT true,
  completed_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, lesson_id)
);

-- Habilitar RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS (Simplificadas para o dev)
DROP POLICY IF EXISTS "Acesso público leitura cursos" ON public.courses;
CREATE POLICY "Acesso público leitura cursos" ON public.courses FOR SELECT USING (true);

DROP POLICY IF EXISTS "Acesso público leitura módulos" ON public.modules;
CREATE POLICY "Acesso público leitura módulos" ON public.modules FOR SELECT USING (true);

DROP POLICY IF EXISTS "Acesso público leitura aulas" ON public.lessons;
CREATE POLICY "Acesso público leitura aulas" ON public.lessons FOR SELECT USING (true);

DROP POLICY IF EXISTS "Progresso individual" ON public.user_progress;
CREATE POLICY "Progresso individual" ON public.user_progress FOR ALL USING (auth.uid() = user_id);

-- 2. DADOS INICIAIS (Seed)

-- Limpeza rápida para evitar duplicatas em IDs fixos (opcional)
DELETE FROM public.lessons WHERE id::text LIKE '22222222%';
DELETE FROM public.modules WHERE id::text LIKE '11111111%';
DELETE FROM public.courses WHERE id::text LIKE '00000000%';

-- Inserir Cursos
INSERT INTO public.courses (id, title, description, is_published)
VALUES 
  ('00000000-0000-0000-0000-000000000001', 'Fundamentos de Afiliados Parceiros Promo', 'Tudo o que você precisa saber para começar a lucrar com a plataforma.', true),
  ('00000000-0000-0000-0000-000000000002', 'SEO para Nichos de Viagem', 'Como ranquear seu site e atrair tráfego qualificado para ofertas de passagens e hotéis.', true);

-- Inserir Módulos para Curso 1
INSERT INTO public.modules (id, course_id, title, "order")
VALUES 
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Introdução ao Programa', 1),
  ('11111111-1111-1111-1111-111111111112', '00000000-0000-0000-0000-000000000001', 'Configurando sua Conta', 2);

-- Inserir Aulas para Curso 1
INSERT INTO public.lessons (id, module_id, title, content, "order")
VALUES 
  ('22222222-2222-2222-2222-222222222211', '11111111-1111-1111-1111-111111111111', 'Bem-vindo ao Parceiros Promo', 'Nesta aula você conhecerá a história da Amo Promo e como nosso ecossistema ajuda afiliados a escalar seus ganhos através de tecnologia e suporte dedicado.', 1),
  ('22222222-2222-2222-2222-222222222212', '11111111-1111-1111-1111-111111111111', 'Como funciona o mercado de afiliados de viagem', 'Exploramos os principais players, sazonalidade e como se posicionar para ganhar comissões em cada etapa da jornada do viajante.', 2),
  ('22222222-2222-2222-2222-222222222213', '11111111-1111-1111-1111-111111111112', 'Criando seus links rastreáveis', 'Passo a passo técnico para gerar links, usar parâmetros de acompanhamento e integrar com seus canais de divulgação.', 1);

-- Inserir Módulos para Curso 2
INSERT INTO public.modules (id, course_id, title, "order")
VALUES 
  ('11111111-1111-1111-1111-111111111121', '00000000-0000-0000-0000-000000000002', 'Estratégia de Conteúdo', 1);

-- Inserir Aulas para Curso 2
INSERT INTO public.lessons (id, module_id, title, content, "order")
VALUES 
  ('22222222-2222-2222-2222-222222222231', '11111111-1111-1111-1111-111111111121', 'Pesquisa de Palavras-chave de Intenção', 'Aprenda a encontrar termos que os viajantes buscam quando estão prontos para comprar passagens ou reservar seguros.', 1);
