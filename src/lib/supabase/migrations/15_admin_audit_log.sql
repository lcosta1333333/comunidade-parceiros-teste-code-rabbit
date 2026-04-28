-- ==========================================
-- 15_admin_audit_log.sql
-- Trilha de auditoria para ações administrativas
-- ==========================================

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action      TEXT NOT NULL,           -- ex: 'toggle_admin', 'delete_post', 'resolve_report'
  target_type TEXT NOT NULL,           -- ex: 'user', 'post', 'comment', 'report'
  target_id   TEXT NOT NULL,           -- ID do objeto afetado
  performed_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  meta        JSONB DEFAULT '{}',      -- dados extras (ex: {from: false, to: true})
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_performed_by_idx ON admin_audit_log(performed_by);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx   ON admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_log_action_idx       ON admin_audit_log(action);

-- RLS: apenas admins podem ver e inserir
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read audit log"
  ON admin_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

CREATE POLICY "Admins can insert audit log"
  ON admin_audit_log FOR INSERT
  WITH CHECK (
    performed_by = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );
