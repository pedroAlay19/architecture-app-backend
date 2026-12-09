// Sin cantidades ni precios: lo consumen el arquitecto y el residente.
export interface BudgetItemResponse {
  id: string;
  code: string | null;
  description: string;
  unit: string;
}
