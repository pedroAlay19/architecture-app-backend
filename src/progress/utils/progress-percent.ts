import { round2 } from '../../budget/utils/money';

const FULL_PROGRESS_PERCENT = 100;

export function itemProgressPercent(plannedQuantity: number, executedQuantity: number): number {
  return plannedQuantity > 0 ? round2((executedQuantity / plannedQuantity) * 100) : 0;
}

// Promedio simple por rubro: el residente no ve precios para ponderar.
// Un rubro excedido cuenta como 100 % para no inflar el avance del grupo.
export function averageCappedPercent(percents: number[]): number {
  if (percents.length === 0) return 0;

  const sum = percents.reduce((total, percent) => total + Math.min(percent, FULL_PROGRESS_PERCENT), 0);
  return round2(sum / percents.length);
}
