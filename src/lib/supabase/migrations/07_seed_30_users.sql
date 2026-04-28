-- 07_seed_30_users.sql (Fixed Version)
-- Script para Gerar 30 Usuários com Atividade Randômica no Ranking
-- Corrigido para lidar com usuários existentes e evitar erro de constraint FK.

DO $$
DECLARE
    new_user_id UUID;
    existing_user_id UUID;
    user_email TEXT;
    user_name TEXT;
    avatar_url TEXT;
    random_date TIMESTAMPTZ;
    i INT;
    j INT;
BEGIN
    FOR i IN 1..30 LOOP
        user_email := 'membro' || i || '@comunidade.com';
        user_name := 'Membro #' || i;
        avatar_url := 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || user_email;

        -- 1. Verificar se o usuário já existe
        SELECT id INTO existing_user_id FROM auth.users WHERE email = user_email;

        IF existing_user_id IS NULL THEN
            new_user_id := gen_random_uuid();
            -- Criar no auth.users (ID novo)
            INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
            VALUES (
                new_user_id, user_email, crypt('Password123!', gen_salt('bf')), now(), 
                '{"provider":"email","providers":["email"]}', jsonb_build_object('name', user_name), 
                now() - (random() * 60 * interval '1 day'), 'authenticated', 'authenticated', ''
            );
        ELSE
            new_user_id := existing_user_id;
        END IF;

        -- 2. Criar no public.profiles (Sempre usa o ID correto do auth.users)
        INSERT INTO public.profiles (id, name, avatar_url)
        VALUES (new_user_id, user_name, avatar_url)
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url;

        -- 3. Gerar Atividade (Events) - Apenas se o usuário for novo ou para garantir massa de dados
        FOR j IN 1..floor(random() * 8 + 4) LOOP
            random_date := now() - (random() * 45 * interval '1 day');
            
            CASE floor(random() * 4)
                WHEN 0 THEN 
                    INSERT INTO public.events (user_id, type, points, created_at, reference_id)
                    VALUES (new_user_id, 'post', 10, random_date, gen_random_uuid())
                    ON CONFLICT DO NOTHING;
                WHEN 1 THEN 
                    INSERT INTO public.events (user_id, type, points, created_at, reference_id)
                    VALUES (new_user_id, 'comment', 5, random_date, gen_random_uuid())
                    ON CONFLICT DO NOTHING;
                WHEN 2 THEN 
                    INSERT INTO public.events (user_id, type, points, created_at, reference_id)
                    VALUES (new_user_id, 'lesson', 15, random_date, gen_random_uuid())
                    ON CONFLICT DO NOTHING;
                ELSE 
                    IF random() > 0.85 THEN
                        INSERT INTO public.events (user_id, type, points, created_at, reference_id)
                        VALUES (new_user_id, 'course_complete', 100, random_date, gen_random_uuid())
                        ON CONFLICT DO NOTHING;
                    END IF;
            END CASE;
        END LOOP;
    END LOOP;

    -- 4. Sincronizar stats globais
    UPDATE public.user_stats us
    SET 
      total_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id),
      weekly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '7 days')),
      monthly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '30 days')),
      last_updated = now();
END $$;
