import { PROJECT_TIME_ZONE } from '../constants/progress.constants';

const DAY_MS = 24 * 60 * 60 * 1000;

const wallClock = new Intl.DateTimeFormat('en-US', {
  timeZone: PROJECT_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

// Diferencia entre la hora de la obra y UTC en ese instante (negativa al oeste de Greenwich).
function zoneOffsetMs(at: Date): number {
  const parts = Object.fromEntries(wallClock.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  const wallTimeAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wallTimeAsUtc - at.getTime();
}

// Instante en que empieza la fecha de calendario (AAAA-MM-DD) en la zona horaria de la obra.
export function startOfProjectDay(date: string): Date {
  const utcMidnight = new Date(`${date}T00:00:00.000Z`);
  return new Date(utcMidnight.getTime() - zoneOffsetMs(utcMidnight));
}

// Instante en que empieza el día siguiente: límite exclusivo para incluir todo el día.
export function startOfNextProjectDay(date: string): Date {
  const nextDate = new Date(new Date(`${date}T00:00:00.000Z`).getTime() + DAY_MS).toISOString().slice(0, 10);
  return startOfProjectDay(nextDate);
}
