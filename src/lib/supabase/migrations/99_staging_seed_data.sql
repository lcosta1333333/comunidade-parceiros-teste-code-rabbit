-- 99_staging_seed_data.sql
-- Script de Homologação Consolidado para a Comunidade Parceiros Promo
-- Finalidade: Gerar massa de dados fake realista no NOVO ambiente de Staging.

DO $$
DECLARE
    admin_id UUID := '00000000-0000-0000-0000-000000000000'; -- ID fixo para Admin em Staging
    u_id UUID;
    p_id UUID;
    c_id UUID;
    m_id UUID;
    i INT;
    j INT;
    user_email TEXT;
BEGIN
    -- 1. CRIAR USUÁRIO ADMIN PRINCIPAL
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, role, aud)
    VALUES (admin_id, 'admin@comunidade.com', crypt('AdminStaging123!', gen_salt('bf')), now(), 'authenticated', 'authenticated')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.profiles (id, name, is_admin, avatar_url)
    VALUES (admin_id, 'Administrador Homologação', true, 'https://api.dicebear.com/7.x/bottts/svg?seed=admin')
    ON CONFLICT (id) DO UPDATE SET is_admin = true;

    -- 2. GERAR 10 MEMBROS COM DADOS VARIADOS
    FOR i IN 1..10 LOOP
        u_id := gen_random_uuid();
        user_email := 'membro' || i || '@staging.com';
        
        -- Criar no Auth
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, role, aud)
        VALUES (u_id, user_email, crypt('Password123!', gen_salt('bf')), now(), jsonb_build_object('name', 'Membro Staging #' || i), 'authenticated', 'authenticated');

        -- Criar no Profile
        INSERT INTO public.profiles (id, name, avatar_url)
        VALUES (u_id, 'Membro Staging #' || i, 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || user_email);

        -- Gerar Events de Pontuação (XP)
        FOR j IN 1..15 LOOP
            INSERT INTO public.events (user_id, type, points, created_at, reference_id)
            VALUES (u_id, 
                CASE floor(random()*3) WHEN 0 THEN 'post' WHEN 1 THEN 'comment' ELSE 'lesson' END,
                CASE floor(random()*3) WHEN 0 THEN 10 WHEN 1 THEN 5 ELSE 15 END,
                now() - (random() * 30 * interval '1 day'), 
                gen_random_uuid());
        END LOOP;

        -- 3. GERAR POSTS NO FEED
        FOR j IN 1..2 LOOP
            p_id := gen_random_uuid();
            INSERT INTO public.posts (id, author_id, author_name, title, subtitle, body, image_url, created_at)
            VALUES (
                p_id, u_id, 'Membro Staging #' || i,
                'Insight de Staging #' || (i*j),
                'Contexto de teste rápido para homologação.',
                'Este é um corpo de post gerado automaticamente para simular a visualização de conteúdo no feed de staging.',
                CASE WHEN random() > 0.5 THEN 'https://picsum.photos/seed/' || p_id || '/800/450' ELSE NULL END,
                now() - (random() * 5 * interval '1 day')
            );
        END LOOP;
    END LOOP;

    -- 4. GERAR CURSOS E AULAS
    FOR i IN 1..3 LOOP
        c_id := gen_random_uuid();
        INSERT INTO public.courses (id, title, description, category, level, duration_minutes, thumbnail_url)
        VALUES (
            c_id, 
            'Curso Staging: ' || CASE i WHEN 1 THEN 'Iniciante' WHEN 2 THEN 'Vendas' ELSE 'Estratégia' END,
            'Descrição do curso para fins de homologação e teste de progresso.',
            CASE i WHEN 1 THEN 'Setup' WHEN 2 THEN 'Vendas' ELSE 'Marketing' END,
            'Intermediário', 120, 'https://picsum.photos/seed/course' || i || '/400/225'
        );

        -- Adicionar Módulo
        m_id := gen_random_uuid();
        INSERT INTO public.modules (id, course_id, title, "order")
        VALUES (m_id, c_id, 'Módulo Único de Teste', 1);

        -- Adicionar Aulas
        FOR j IN 1..5 LOOP
            INSERT INTO public.lessons (module_id, title, video_url, "order")
            VALUES (m_id, 'Aula de Teste #' || j, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', j);
        END LOOP;
    END LOOP;

    -- 5. SINCRONIZAR RANKINGS
    UPDATE public.user_stats us
    SET 
      total_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id),
      weekly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '7 days')),
      monthly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '30 days')),
      last_updated = now();

END $$;
