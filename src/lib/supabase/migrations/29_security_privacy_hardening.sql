-- 29_security_privacy_hardening.sql

-- 1. Restringir acesso à tabela de EVENTOS (Ranking)
-- Atualmente está globalmente legível. Vamos restringir para:
-- - O próprio usuário ver seus eventos.
-- - Admins verem todos os eventos.

DROP POLICY IF EXISTS "Allow public read access" ON public.events;

CREATE POLICY "Users can only read their own events"
ON public.events
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  )
);

-- 2. Restringir acesso à tabela de LOGS de auditoria (se existir/quando existir)
-- (Já coberto por RLS em outras migrations se seguir o padrão admin)

-- 3. Proteção adicional para Profiles
-- Garantir que ninguém possa alterar o campo is_admin de OUTRO usuário (nem do seu próprio sem ser admin ja)
-- Nota: A política de UPDATE de profiles já usa (auth.uid() = id).
-- Mas precisamos garantir que 'is_admin' não seja alterado por usuários comuns.

-- No Supabase, se o usuário pode dar UPDATE num registro, ele pode mudar qualquer coluna 
-- QUE NÃO SEJA bloqueada por triggers ou restrições.
-- Vamos criar um trigger para proteger a coluna is_admin.

CREATE OR REPLACE FUNCTION public.protect_admin_column()
RETURNS TRIGGER AS $$
BEGIN
  -- Se o usuário não for admin, ele não pode mudar ois_admin
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    ) THEN
       NEW.is_admin = OLD.is_admin; -- Reverte a mudança se não for admin
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_protect_admin_status ON public.profiles;
CREATE TRIGGER tr_protect_admin_status
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_admin_column();
