// ==========================================
// rank-levels.ts
// Definição centralizada dos níveis de ranking.
// FONTE ÚNICA DE VERDADE para toda a plataforma.
// ==========================================

export interface RankLevel {
  id: number;
  min_pts: number;
  label: string;
  color: string;
  bg: string;
  border: string;
}

/**
 * Definição dos Tiers de Autoridade da plataforma.
 * Usado na Home, Ranking, Sidebar, e qualquer outro local que precise
 * calcular ou exibir o nível do usuário.
 * 
 * REGRA: Qualquer mudança aqui propaga automaticamente para toda a UI.
 */
export const RANK_LEVELS: RankLevel[] = [
  { id: 1, min_pts: 0,     label: "Novato Bronze",       color: "text-slate-500",  bg: "bg-slate-500/10",  border: "border-slate-500/20" },
  { id: 2, min_pts: 50,    label: "Afiliado Bronze II",  color: "text-slate-600",  bg: "bg-slate-600/10",  border: "border-slate-600/20" },
  { id: 3, min_pts: 150,   label: "Parceiro Silver",     color: "text-blue-500",   bg: "bg-blue-500/10",   border: "border-blue-500/20" },
  { id: 4, min_pts: 300,   label: "Parceiro Silver II",  color: "text-blue-600",   bg: "bg-blue-600/10",   border: "border-blue-600/20" },
  { id: 5, min_pts: 600,   label: "Expert Gold",         color: "text-amber-500",  bg: "bg-amber-500/10",  border: "border-amber-500/20" },
  { id: 6, min_pts: 1200,  label: "Expert Gold II",      color: "text-amber-600",  bg: "bg-amber-600/10",  border: "border-amber-600/20" },
  { id: 7, min_pts: 2400,  label: "Mestre Platinum",     color: "text-success",    bg: "bg-success/10",    border: "border-success/20" },
  { id: 8, min_pts: 4800,  label: "Elite Diamond",       color: "text-violet-500", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  { id: 9, min_pts: 10000, label: "Lenda Promo",         color: "text-primary",    bg: "bg-primary/10",    border: "border-primary/20" },
];

/**
 * Calcula o nível atual do usuário baseado nos pontos.
 */
export function getUserLevel(totalPoints: number): RankLevel {
  return [...RANK_LEVELS].reverse().find(l => totalPoints >= l.min_pts) || RANK_LEVELS[0];
}

/**
 * Retorna o próximo nível (ou null se já estiver no máximo).
 */
export function getNextLevel(totalPoints: number): RankLevel | null {
  return RANK_LEVELS.find(l => l.min_pts > totalPoints) || null;
}

/**
 * Pontos restantes para o próximo nível.
 */
export function getPointsToNextLevel(totalPoints: number): number {
  const next = getNextLevel(totalPoints);
  return next ? next.min_pts - totalPoints : 0;
}

/**
 * Percentual de progresso dentro do nível atual.
 */
export function getLevelProgress(totalPoints: number): number {
  const current = getUserLevel(totalPoints);
  const next = getNextLevel(totalPoints);
  if (!next) return 100;
  return Math.round(((totalPoints - current.min_pts) / (next.min_pts - current.min_pts)) * 100);
}
