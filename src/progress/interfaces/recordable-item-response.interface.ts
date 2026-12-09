// Rubro elegible para registrar avance; remainingQuantity negativo indica que ya se excedió.
export interface RecordableItemResponse {
  id: string;
  code: string | null;
  description: string;
  unit: string;
  remainingQuantity: number;
}
