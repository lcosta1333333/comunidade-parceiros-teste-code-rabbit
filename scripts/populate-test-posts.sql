-- Script para popular posts de teste
-- ⚠️ APENAS PARA DESENVOLVIMENTO - NÃO USE EM PRODUÇÃO

-- Primeiro, vamos pegar o ID do usuário logado
-- Substitua 'seu-user-id-aqui' pelo seu ID real do Supabase Auth
-- Você pode encontrar em: Supabase Dashboard > Authentication > Users

-- Para encontrar seu user_id:
-- 1. Vá para https://supabase.com/dashboard
-- 2. Selecione seu projeto
-- 3. Clique em "Authentication" > "Users"
-- 4. Copie o ID do seu usuário

-- Certifique-se de que o perfil existe
INSERT INTO public.profiles (id, name, avatar_url, created_at, updated_at)
SELECT
  auth.uid(),
  'User Test',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=test',
  now(),
  now()
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid()
);

-- Inserir 5 posts de teste (últimos 7 dias)
INSERT INTO public.posts (
  id,
  title,
  author_id,
  author_name,
  content,
  is_published,
  deleted_at,
  archived_at,
  created_at,
  updated_at
) VALUES
-- Post 1: 3 dias atrás - Alta engagement (será destaque)
(
  'post-001-' || gen_random_uuid()::text,
  '🎯 Dica: Como Aumentar Engagement no Feed',
  auth.uid(),
  'User Test',
  '# Como Aumentar Engagement

Compartilho 3 dicas que funcionaram para mim:

1. **Postar em horários certos** - Madrugada e fim de dia têm mais engagement
2. **Usar chamadas para ação** - "O que você acha?" gera mais comentários
3. **Responder rápido** - Comentários nos primeiros 30 min são cruciais

Qual é a sua melhor dica?',
  true,
  null,
  null,
  now() - interval '3 days',
  now() - interval '3 days'
),

-- Post 2: 2 dias atrás - Média engagement (será destaque)
(
  'post-002-' || gen_random_uuid()::text,
  'Case de Sucesso: Meu Primeiro Produto Digital',
  auth.uid(),
  'User Test',
  '# Case de Sucesso 🚀

**Contexto:** Criei um produto digital em 2 semanas

**O que eu fiz:**
- Identifiquei um problema comum na comunidade
- Criei um guide prático em Notion
- Vendi através de link no bio

**Resultado:**
- 15 vendas no primeiro mês
- $450 em receita
- Feedback positivo da comunidade

**Dica principal:** Comece pequeno, valide rápido

Algum de vocês quer começar um projeto digital também?',
  true,
  null,
  null,
  now() - interval '2 days',
  now() - interval '2 days'
),

-- Post 3: 1 dia atrás - Muito nova com boost (será destaque)
(
  'post-003-' || gen_random_uuid()::text,
  '⚡ Ferramenta Nova: ChatGPT Plugin para Marketing',
  auth.uid(),
  'User Test',
  '# Descobri uma Ferramenta Incrível 🔥

**O que é:** Um plugin que usa ChatGPT para gerar conteúdo de marketing

**Para que serve:**
- Copywriting automático
- Ideias de posts em segundos
- Ajuda na estratégia de conteúdo

**O que eu amei nela:**
- Integração com Google Docs
- Templates personalizáveis
- Preço justo ($29/mês)

**Link:** www.exemplo.com/ferramentas

Alguém mais usa ferramentas de IA para marketing?',
  true,
  null,
  null,
  now() - interval '1 day',
  now() - interval '1 day'
),

-- Post 4: 5 dias atrás - Baixa engagement (pode ser destaque ou não)
(
  'post-004-' || gen_random_uuid()::text,
  '❓ Dúvida: Como Estruturar Conteúdo Para YouTube?',
  auth.uid(),
  'User Test',
  '# Preciso de Ajuda com YouTube 🎬

Estou começando um canal e tenho dúvidas sobre estrutura:

1. Quanto tempo cada vídeo deve ter?
2. Qual é a melhor frequência de publicação?
3. Como ganhar os primeiros 1000 inscritos?
4. Vale a pena fazer shorts antes de conteúdo longo?

Quem trabalha com YouTube pode me dar uma luz?

Agradeço qualquer dica! 🙏',
  true,
  null,
  null,
  now() - interval '5 days',
  now() - interval '5 days'
),

-- Post 5: 6 dias atrás - Sem engagement ainda (pode ser destaque)
(
  'post-005-' || gen_random_uuid()::text,
  'Reflexão: Por Que Falhei no Meu Primeiro Negócio',
  auth.uid(),
  'User Test',
  '# Aprendizados de um Fracasso

Meu primeiro negócio falhou depois de 8 meses. Aqui está o porquê:

**Erros que cometi:**
- Não validei a demanda antes
- Criei algo que EU achava legal (não o cliente)
- Não investir em marketing desde o dia 1
- Desisti muito rápido

**O que aprendi:**
- Talk to your customers (de verdade!)
- Validação é tudo
- Marketing é tão importante quanto o produto
- Consistência vence tudo

**Resultado:** Meu segundo negócio está dando certo porque apliquei essas lições

Qual foi seu maior aprendizado de um fracasso?',
  true,
  null,
  null,
  now() - interval '6 days',
  now() - interval '6 days'
);

-- Agora vamos adicionar alguns likes e comments aos posts para criar engagement
-- Precisamos primeiro encontrar os IDs dos posts que acabamos de criar

-- Adicionar 5 likes ao post 1
INSERT INTO public.likes (id, post_id, user_id, created_at)
SELECT gen_random_uuid(), p.id, auth.uid(), now()
FROM public.posts p
WHERE p.author_id = auth.uid()
  AND p.title LIKE '%Aumentar Engagement%'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Adicionar 3 likes ao post 2
INSERT INTO public.likes (id, post_id, user_id, created_at)
SELECT gen_random_uuid(), p.id, auth.uid(), now()
FROM public.posts p
WHERE p.author_id = auth.uid()
  AND p.title LIKE '%Case de Sucesso%'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Adicionar 2 likes ao post 3
INSERT INTO public.likes (id, post_id, user_id, created_at)
SELECT gen_random_uuid(), p.id, auth.uid(), now()
FROM public.posts p
WHERE p.author_id = auth.uid()
  AND p.title LIKE '%ChatGPT Plugin%'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Adicionar 1 comentário ao post 1
INSERT INTO public.comments (id, post_id, body, author_id, author_name, created_at)
SELECT
  gen_random_uuid(),
  p.id,
  'Excelente dica! Vou testar essas estratégias no meu feed.',
  auth.uid(),
  'User Test',
  now()
FROM public.posts p
WHERE p.author_id = auth.uid()
  AND p.title LIKE '%Aumentar Engagement%'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Adicionar 2 comentários ao post 2
INSERT INTO public.comments (id, post_id, body, author_id, author_name, created_at)
VALUES
(
  gen_random_uuid(),
  (SELECT id FROM public.posts WHERE author_id = auth.uid() AND title LIKE '%Case de Sucesso%' LIMIT 1),
  'Que inspirador! Quantos seguidores você tinha quando lançou?',
  auth.uid(),
  'User Test',
  now() - interval '2 hours'
),
(
  gen_random_uuid(),
  (SELECT id FROM public.posts WHERE author_id = auth.uid() AND title LIKE '%Case de Sucesso%' LIMIT 1),
  'Parabéns! Vou tentar fazer um produto digital também.',
  auth.uid(),
  'User Test',
  now() - interval '1 hour'
)
ON CONFLICT DO NOTHING;

-- Verificar os posts criados
SELECT
  id,
  title,
  author_name,
  created_at,
  is_published,
  deleted_at,
  archived_at
FROM public.posts
WHERE author_id = auth.uid()
ORDER BY created_at DESC
LIMIT 10;

-- Mostrar engagement dos posts
SELECT
  p.id,
  p.title,
  p.created_at,
  COALESCE((SELECT COUNT(*) FROM public.likes WHERE post_id = p.id), 0) as likes_count,
  COALESCE((SELECT COUNT(*) FROM public.comments WHERE post_id = p.id), 0) as comments_count,
  COALESCE((SELECT COUNT(*) FROM public.shares WHERE post_id = p.id), 0) as shares_count,
  COALESCE((SELECT COUNT(*) FROM public.likes WHERE post_id = p.id), 0) +
  (COALESCE((SELECT COUNT(*) FROM public.comments WHERE post_id = p.id), 0) * 1.5) +
  (COALESCE((SELECT COUNT(*) FROM public.shares WHERE post_id = p.id), 0) * 2) as engagement_score
FROM public.posts p
WHERE p.author_id = auth.uid()
ORDER BY engagement_score DESC, p.created_at DESC;
