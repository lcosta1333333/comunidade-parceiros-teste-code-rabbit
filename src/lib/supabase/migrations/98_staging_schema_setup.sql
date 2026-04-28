-- 98_staging_schema_setup.sql
-- Finalidade: Criar o ambiente de homologação (Staging) via isolamento de Schemas.

-- 1. CRIAR O SCHEMA
CREATE SCHEMA IF NOT EXISTS staging;

-- 2. FUNÇÃO AUXILIAR PARA CLONAR TABELAS (Estrutura e Constraints)
-- Nota: Usamos CREATE TABLE LIKE para garantir fidelidade total sem copiar os dados.
DO $$
DECLARE
    table_name_rec RECORD;
BEGIN
    FOR table_name_rec IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('CREATE TABLE IF NOT EXISTS staging.%I (LIKE public.%I INCLUDING ALL)', 
                       table_name_rec.table_name, table_name_rec.table_name);
        
        -- Habilitar RLS em cada tabela clonada
        EXECUTE format('ALTER TABLE staging.%I ENABLE ROW LEVEL SECURITY', table_name_rec.table_name);
    END LOOP;
END $$;

-- Como as políticas originais apontam para as tabelas do schema public, 
-- precisamos recriá-las manualmente para o schema staging para garantir que o isolamento seja real.

-- [EXEMPLO: PROFILES]
DROP POLICY IF EXISTS "Perfis são visíveis para todos" ON staging.profiles;
CREATE POLICY "Perfis são visíveis para todos" ON staging.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem atualizar seus perfis" ON staging.profiles;
CREATE POLICY "Usuários podem atualizar seus perfis" ON staging.profiles FOR UPDATE USING (auth.uid() = id);

-- [EXEMPLO: POSTS]
DROP POLICY IF EXISTS "Posts são visíveis para todos" ON staging.posts;
CREATE POLICY "Posts são visíveis para todos" ON staging.posts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem criar posts" ON staging.posts;
CREATE POLICY "Usuários podem criar posts" ON staging.posts FOR INSERT WITH CHECK (auth.uid() = author_id);

-- [EXEMPLO: STORAGE/BUCKETS]
-- Nota: O Storage do Supabase usa seu próprio schema e buckets globais.
-- Em vez de isolamento por schema de banco, usaremos buckets com sufixo _staging.
-- Este comando deve ser rodado no editor SQL para criar os buckets se possível:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('feed_posts_staging', 'feed_posts_staging', true) ON CONFLICT DO NOTHING;

-- 4. CONCEDER PERMISSÕES
GRANT USAGE ON SCHEMA staging TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA staging TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA staging TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA staging TO anon, authenticated, service_role;
