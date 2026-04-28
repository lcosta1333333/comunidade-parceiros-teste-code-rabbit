/**
 * domain.ts
 * 
 * Tipos de domínio GLOBAIS compartilhados entre features.
 * 
 * NOTA: Tipos específicos de cada feature ficam em features/<nome>/types/
 *       - Posts → features/posts/types/index.ts
 *       - Courses → features/courses/types.ts
 *       - Profiles → features/profiles/types/index.ts
 * 
 * Este arquivo contém apenas tipos que são genuinamente transversais.
 */

import { Nullable } from './common';

/**
 * Representação mínima de um perfil para embedding em outras entidades.
 * Ex: autor de um post, autor de um comentário, membro do ranking.
 */
export interface ProfileSummary {
  id: string;
  name: string;
  avatarUrl?: Nullable<string>;
}
