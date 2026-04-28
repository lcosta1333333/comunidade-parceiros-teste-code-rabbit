-- 20_create_announcements_table.sql
-- Tabela para o sistema de avisos dinâmicos (Mini CMS)

CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    content TEXT, -- Markdown opcional
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error', 'campaign')),
    variant TEXT NOT NULL DEFAULT 'premium' CHECK (variant IN ('minimal', 'premium')), -- Novo campo
    icon TEXT, -- Ex: 'rocket', 'bell', 'alert-triangle'
    cta_label TEXT,
    cta_link TEXT,
    is_dismissible BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 1,
    target_role TEXT DEFAULT 'all' CHECK (target_role IN ('all', 'admin', 'user')),
    start_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ativar RLS
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
-- Qualquer usuário autenticado pode ler avisos ativos
CREATE POLICY "Users can read active announcements" 
ON announcements FOR SELECT 
TO authenticated 
USING (
    start_at <= NOW() AND 
    (end_at IS NULL OR end_at > NOW()) AND
    (
        target_role = 'all' OR 
        (target_role = 'admin' AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)) OR
        (target_role = 'user' AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = false))
    )
);

-- Apenas Admins podem gerenciar avisos
CREATE POLICY "Admins can manage announcements" 
ON announcements FOR ALL 
TO authenticated 
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);
