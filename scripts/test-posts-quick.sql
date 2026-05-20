-- Criar perfil (se não existir)
INSERT INTO public.profiles (id, name, avatar_url, created_at, updated_at)
SELECT auth.uid(), 'User Test', 'https://api.dicebear.com/7.x/avataaars/svg?seed=test', now(), now()
WHERE NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
ON CONFLICT DO NOTHING;

-- Inserir 3 posts de teste com engagement
INSERT INTO public.posts (id, title, author_id, author_name, content, is_published, created_at, updated_at)
VALUES
(
  'post-' || gen_random_uuid()::text,
  '🎯 Dica: Como Aumentar Engagement',
  auth.uid(),
  'User Test',
  '# Dica Prática\n\n1. Postar em horários certos\n2. Usar chamadas para ação\n3. Responder rápido\n\nQual é sua melhor dica?',
  true,
  now() - interval '2 days',
  now()
),
(
  'post-' || gen_random_uuid()::text,
  '📈 Case: Meu Primeiro Produto Digital',
  auth.uid(),
  'User Test',
  '# Case de Sucesso\n\nCriei um produto em 2 semanas e vendi para 15 pessoas.\n\n**Resultado:** $450 em receita\n\nVocê quer começar um projeto digital também?',
  true,
  now() - interval '1 day',
  now()
),
(
  'post-' || gen_random_uuid()::text,
  '⚡ Ferramenta: ChatGPT Plugin',
  auth.uid(),
  'User Test',
  '# Descobri uma Ferramenta Incrível\n\n**O que é:** Um plugin que usa ChatGPT para gerar conteúdo\n\n**Preço:** $29/mês\n\n**Link:** www.exemplo.com/ferramentas',
  true,
  now() - interval '12 hours',
  now()
);

-- Adicionar likes aos posts para criar engagement
WITH posts_ids AS (
  SELECT id FROM public.posts
  WHERE author_id = auth.uid()
  ORDER BY created_at DESC
  LIMIT 3
)
INSERT INTO public.likes (id, post_id, user_id, created_at)
SELECT gen_random_uuid(), p.id, auth.uid(), now()
FROM posts_ids p, generate_series(1, 5);

-- Adicionar comentários
WITH posts_ids AS (
  SELECT id FROM public.posts
  WHERE author_id = auth.uid()
  ORDER BY created_at DESC
  LIMIT 1
)
INSERT INTO public.comments (id, post_id, body, author_id, author_name, created_at)
VALUES
(gen_random_uuid(), (SELECT id FROM posts_ids LIMIT 1), 'Excelente dica!', auth.uid(), 'User Test', now()),
(gen_random_uuid(), (SELECT id FROM posts_ids LIMIT 1), 'Muito útil!', auth.uid(), 'User Test', now());

-- Verificar posts criados
SELECT
  p.title,
  p.created_at,
  (SELECT COUNT(*) FROM public.likes l WHERE l.post_id = p.id) as likes,
  (SELECT COUNT(*) FROM public.comments c WHERE c.post_id = p.id) as comments
FROM public.posts p
WHERE p.author_id = auth.uid()
ORDER BY p.created_at DESC
LIMIT 10;
