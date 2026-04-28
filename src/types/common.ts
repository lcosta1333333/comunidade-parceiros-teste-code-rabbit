/**
 * common.ts
 * 
 * Tipos utilitários e enums globais da aplicação.
 */

// === Utility Types ===
export type ApiResponse<T> = {
  data: T | null;
  error: string | null;
};

export type PaginatedResponse<T> = {
  data: T[];
  count: number;
  nextPageCursor: string | null;
};

export type Nullable<T> = T | null;
