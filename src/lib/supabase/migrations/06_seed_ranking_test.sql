-- 06_seed_ranking_test.sql
-- Script de Seed Completo para Testar Ranking e Gamificação

DO $$
DECLARE
    -- IDs fixos para facilitar testes consistentes
    u1 UUID := '00000000-0000-0000-0000-000000000001'; -- Top 1 (Total)
    u2 UUID := '00000000-0000-0000-0000-000000000002'; -- Ativo 7d
    u3 UUID := '00000000-0000-0000-0000-000000000003'; -- Ativo 30d
    u4 UUID := '00000000-0000-0000-0000-000000000004'; -- Comentador
    u5 UUID := '00000000-0000-0000-0000-000000000005'; -- Novo Usuário
    
    p1 UUID; p2 UUID; p3 UUID; p4 UUID;
BEGIN
    -- 1. Criar Usuários (auth.users e public.profiles)
    -- TOP 1 Total: Marcos (marcos@seed.com)
    INSERT INTO auth.users (id, email) VALUES (u1, 'marcos@seed.com') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, name, avatar_url) 
    VALUES (u1, 'Marcos Ribeiro', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80') 
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    -- Ativo 7d: Ana (ana@seed.com)
    INSERT INTO auth.users (id, email) VALUES (u2, 'ana@seed.com') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, name, avatar_url) 
    VALUES (u2, 'Ana Clara', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80') 
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    -- Ativo 30d: Lucas (lucas@seed.com)
    INSERT INTO auth.users (id, email) VALUES (u3, 'lucas@seed.com') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, name, avatar_url) 
    VALUES (u3, 'Lucas Fernandes', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80') 
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    -- Comentador: Juliana (juliana@seed.com)
    INSERT INTO auth.users (id, email) VALUES (u4, 'juliana@seed.com') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, name, avatar_url) 
    VALUES (u4, 'Juliana Mendes', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80') 
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    -- Novo: Thiago (thiago@seed.com)
    INSERT INTO auth.users (id, email) VALUES (u5, 'thiago@seed.com') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, name, avatar_url) 
    VALUES (u5, 'Thiago Silva', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80') 
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    -- 2. Limpar eventos e stats antigos para um reset limpo de teste
    DELETE FROM public.events WHERE user_id IN (u1, u2, u3, u4, u5);
    DELETE FROM public.user_stats WHERE user_id IN (u1, u2, u3, u4, u5);

    -- 3. INSERIR EVENTOS MANUAIS (Simulando histórico e períodos)
    -- Marcos (Total Top 1, mas pouco recente)
    INSERT INTO public.events (user_id, type, points, created_at, reference_id) VALUES 
    (u1, 'course_complete', 100, now() - interval '40 days', gen_random_uuid()),
    (u1, 'post', 10, now() - interval '35 days', gen_random_uuid()),
    (u1, 'lesson', 15, now() - interval '32 days', gen_random_uuid()),
    (u1, 'post', 10, now() - interval '10 days', gen_random_uuid()); -- Recente 30d

    -- Ana (Foco em Ranking 7 dias)
    INSERT INTO public.events (user_id, type, points, created_at, reference_id) VALUES 
    (u2, 'post', 10, now() - interval '2 days', gen_random_uuid()),
    (u2, 'comment', 5, now() - interval '1 day', gen_random_uuid()),
    (u2, 'lesson', 15, now() - interval '6 hours', gen_random_uuid()),
    (u2, 'lesson', 15, now() - interval '3 hours', gen_random_uuid()),
    (u2, 'lesson', 15, now() - interval '1 hour', gen_random_uuid()); -- Muita pontuação recente

    -- Lucas (Foco em Ranking 30 dias)
    INSERT INTO public.events (user_id, type, points, created_at, reference_id) VALUES 
    (u3, 'course_complete', 100, now() - interval '20 days', gen_random_uuid()),
    (u3, 'post', 10, now() - interval '15 days', gen_random_uuid()),
    (u3, 'comment', 5, now() - interval '12 days', gen_random_uuid());

    -- Juliana (Muitos comentários reais)
    INSERT INTO public.events (user_id, type, points, created_at, reference_id) VALUES 
    (u4, 'comment', 5, now() - interval '1 day', gen_random_uuid()),
    (u4, 'comment', 5, now() - interval '2 days', gen_random_uuid()),
    (u4, 'comment', 5, now() - interval '3 days', gen_random_uuid()),
    (u4, 'comment', 5, now() - interval '4 days', gen_random_uuid()),
    (u4, 'comment', 5, now() - interval '5 days', gen_random_uuid());

    -- 4. CRIAR POSTS E ENGALAMENTO REAL (Para testar UI da comunidade)
    INSERT INTO public.posts (id, author_id, title, subtitle, body, created_at) VALUES 
    (gen_random_uuid(), u2, 'Dica de Passagem Ultra-Barata!', 'Como encontrar bugs de tarifa em 2024.', 'Pessoal, acabei de encontrar um bug na LATAM para a Europa. Corre pra ver!', now() - interval '2 days') RETURNING id INTO p1;

    INSERT INTO public.posts (id, author_id, title, subtitle, body, created_at) VALUES 
    (gen_random_uuid(), u3, 'Minha primeira venda como Parceiro!', 'Dicas para quem está começando agora.', 'Finalmente caiu o primeiro boleto pago! A sensação é indescritível.', now() - interval '5 days') RETURNING id INTO p2;

    -- 5. LIKES (Testando o limite diário de 50 no user_stats via trigger)
    -- Simulando muitos likes para o Post da Ana (u2)
    -- Nota: Inserir em 'likes' dispara o trigger track_like_event automaticamente.
    FOR i IN 1..60 LOOP -- 60 likes. Devem gerar apenas 50 pontos para a Ana (u2) no events/user_stats se disparados hoje.
        INSERT INTO public.likes (user_id, post_id, created_at) 
        VALUES (u1, p1, now() - (i || ' minutes')::interval) 
        ON CONFLICT DO NOTHING;
    END LOOP;

END $$;

-- 6. Recalcular Stats Manuais (Caso os eventos inseridos manualmente acima não tenham disparado os triggers dependendo da ordem)
-- O trigger 'on_event_inserted' deve ter funcionado para os inserts manuais do passo 3.
-- Mas vamos garantir rodando um update no user_stats se necessário:
UPDATE public.user_stats us
SET 
  total_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id),
  weekly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '7 days')),
  monthly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '30 days')),
  last_updated = now();
