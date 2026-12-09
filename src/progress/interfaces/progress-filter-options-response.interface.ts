// authors solo llega al arquitecto: el residente no filtra por quién registró.
export interface ProgressFilterOptionsResponse {
  categories: { id: string; name: string }[];
  budgetItems: { id: string; categoryId: string; description: string }[];
  authors?: { id: string; fullName: string }[];
}
