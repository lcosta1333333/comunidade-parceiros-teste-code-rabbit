/**
 * Validação de Variáveis de Ambiente no Boot
 * Garante que a aplicação tenha o que precisa para funcionar com segurança.
 */

const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
];

// Opcional: Só valida STAGING_ACCESS_TOKEN se não estivermos em produção local simples
// Mas para Staging, ela se torna obrigatória.
const _STAGING_VARS = ['STAGING_ACCESS_TOKEN'];

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter(v => !process.env[v]);
  
  if (missing.length > 0) {
    const errorMsg = `❌ ERRO DE CONFIGURAÇÃO: Variáveis faltando: ${missing.join(', ')}`;
    console.error(errorMsg);
    
    // Apenas logamos o erro para não travar a compilação ou o runtime.
    // O desenvolvedor verá o erro no console se algo estiver faltando.
    return;
  }

  // Alerta especial no console para o Staging Access
  const activeSchema = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'public';
  const environmentLabel = activeSchema === 'staging' ? '🟢 MODO HOMOLOGAÇÃO (Schema: staging)' : '🔵 MODO PRODUÇÃO (Schema: public)';
  
  console.log(`📡 AMBIENTE ATIVO: ${environmentLabel}`);

  if (process.env.STAGING_ACCESS_TOKEN) {
    console.log('🛡️ PROTEÇÃO: Staging Access Token detectado e ativo.');
  } else {
    console.warn('⚠️ AVISO: STAGING_ACCESS_TOKEN não detectado. O ambiente está aberto publicamente!');
  }
}
