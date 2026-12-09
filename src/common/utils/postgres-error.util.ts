export const PG_ERROR = {
  UNIQUE_VIOLATION: '23505',
  // ON DELETE RESTRICT reports 23001; NO ACTION reports 23503.
  RESTRICT_VIOLATION: '23001',
  FOREIGN_KEY_VIOLATION: '23503',
} as const;

type PgErrorCode = (typeof PG_ERROR)[keyof typeof PG_ERROR];

export function isPgError(error: unknown, ...codes: PgErrorCode[]): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  return codes.includes(error.code as PgErrorCode);
}
