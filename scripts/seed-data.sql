-- SCRIPT DE SEED: COMUNIDADE PARCEIROS PROMO
-- Este script popula as tabelas auth.users, public.profiles, public.posts e public.comments
-- com dados realistas para testes.

-- 1. Limpeza opcional (CUIDADO EM PRODUÇÃO)
-- TRUNCATE auth.users CASCADE;

DO $$
DECLARE
    user_id_marcos UUID := gen_random_uuid();
    user_id_ana    UUID := gen_random_uuid();
    user_id_lucas  UUID := gen_random_uuid();
    user_id_juli   UUID := gen_random_uuid();
    user_id_thiago UUID := gen_random_uuid();
    
    post_id_1 UUID;
    post_id_2 UUID;
    post_id_3 UUID;
    post_id_4 UUID;
    post_id_5 UUID;
BEGIN
    -- 2. CRIAR USUÁRIOS NO AUTH.USERS (Bypass de email confirmation via inserção direta)
    -- Marcos
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'marcos@example.com') THEN
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
        VALUES (user_id_marcos, 'marcos@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Marcos Ribeiro"}', now(), 'authenticated', 'authenticated', '');
    ELSE
        SELECT id INTO user_id_marcos FROM auth.users WHERE email = 'marcos@example.com';
    END IF;

    -- Ana Clara
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'anaclara@example.com') THEN
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
        VALUES (user_id_ana, 'anaclara@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Ana Clara"}', now(), 'authenticated', 'authenticated', '');
    ELSE
        SELECT id INTO user_id_ana FROM auth.users WHERE email = 'anaclara@example.com';
    END IF;

    -- Lucas
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'lucas@example.com') THEN
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
        VALUES (user_id_lucas, 'lucas@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Lucas Fernandes"}', now(), 'authenticated', 'authenticated', '');
    ELSE
        SELECT id INTO user_id_lucas FROM auth.users WHERE email = 'lucas@example.com';
    END IF;

    -- Juliana
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'juliana@example.com') THEN
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
        VALUES (user_id_juli, 'juliana@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Juliana Mendes"}', now(), 'authenticated', 'authenticated', '');
    ELSE
        SELECT id INTO user_id_juli FROM auth.users WHERE email = 'juliana@example.com';
    END IF;

    -- Thiago
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'thiago@example.com') THEN
        INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, role, aud, confirmation_token)
        VALUES (user_id_thiago, 'thiago@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Thiago Silva"}', now(), 'authenticated', 'authenticated', '');
    ELSE
        SELECT id INTO user_id_thiago FROM auth.users WHERE email = 'thiago@example.com';
    END IF;

    -- Nota: A trigger on_auth_user_created (se definida) deve popular public.profiles automaticamente.
    -- Caso contrário, inserir manualmente:
    -- INSERT INTO public.profiles (id, name) VALUES (user_id_marcos, 'Marcos Ribeiro') ON CONFLICT DO NOTHING;
    -- ... etc

    -- 3. CRIAR POSTS
    -- Post 1
    INSERT INTO public.posts (author_id, title, subtitle, body, created_at)
    VALUES (user_id_marcos, 'Como bati 10k em comissões no nicho de passagens aéreas', 'Minha jornada de 6 meses escalando campanhas no Google Ads.', 'Fala galera! Queria compartilhar que finalmente bati a marca de 10k de comissão num único mês. O segredo foi focar em palavras-chave de fundo de funil.', now() - interval '2 days')
    RETURNING id INTO post_id_1;

    -- Post 2
    INSERT INTO public.posts (author_id, title, subtitle, body, created_at)
    VALUES (user_id_ana, 'Dúvida: Pixel do Facebook não está marcando vendas no checkout', 'Alguém mais está tendo problemas com o rastreamento?', 'Oi pessoal, fiz 3 vendas hoje, mas o meu Pixel no Facebook Ads não marcou nenhuma. Já revisei as configurações. Alguma dica?', now() - interval '1 day')
    RETURNING id INTO post_id_2;

    -- Post 3
    INSERT INTO public.posts (author_id, title, subtitle, body, created_at)
    VALUES (user_id_lucas, 'Estratégia de WhatsApp para converter leads frios', 'O script que uso para fechar 30% mais pacotes de viagem.', 'Trabalhar com turismo exige um contato mais humanizado. Eu parei de mandar o link direto e comecei a levar para o WhatsApp primeiro.', now() - interval '12 hours')
    RETURNING id INTO post_id_3;

    -- Post 4
    INSERT INTO public.posts (author_id, title, subtitle, body, created_at)
    VALUES (user_id_juli, 'Vale a pena começar hoje apenas com tráfego orgânico?', 'Estou com pouco orçamento e queria focar em SEO.', 'Estou começando agora. É possível ter resultados reais apenas com blog e Pinterest hoje em dia?', now() - interval '6 hours')
    RETURNING id INTO post_id_4;

    -- Post 5
    INSERT INTO public.posts (author_id, title, subtitle, body, created_at)
    VALUES (user_id_thiago, 'Google Ads vs Facebook Ads em 2024', 'Minha análise baseada em 50k de investimento.', 'Notei que o Google Ads continua imbatível para intenção imediata, mas o Facebook desperta mais desejo.', now() - interval '2 hours')
    RETURNING id INTO post_id_5;

    -- 4. CRIAR COMENTÁRIOS
    -- No post do Marcos
    INSERT INTO public.comments (post_id, author_id, body, created_at)
    VALUES (post_id_1, user_id_ana, 'Inspirador Marcos! Quantos leads por dia você costuma captar?', now() - interval '1 day');
    
    INSERT INTO public.comments (post_id, author_id, body, created_at)
    VALUES (post_id_1, user_id_marcos, 'Ana, no mês passado a média foi de 60 leads por dia.', now() - interval '20 hours');

    -- No post da Ana
    INSERT INTO public.comments (post_id, author_id, body, created_at)
    VALUES (post_id_2, user_id_thiago, 'Ana, verificou se a API de Conversões está configurada? O Pixel via navegador falha muito.', now() - interval '10 hours');

    -- No post do Lucas
    INSERT INTO public.comments (post_id, author_id, body, created_at)
    VALUES (post_id_3, user_id_juli, 'EU QUERO! Lucas, seus leads chegam muito curiosos ou preparados?', now() - interval '2 hours');

    -- No post da Juliana
    INSERT INTO public.comments (post_id, author_id, body, created_at)
    VALUES (post_id_4, user_id_marcos, 'Juliana, o orgânico é ótimo mas demora. Se tiver 10 reais/dia, já vale um teste no Ads.', now() - interval '1 hour');

END $$;
