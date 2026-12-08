import { PROJECT_TIME_ZONE } from '../constants/progress.constants';

const calendarDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: PROJECT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Fecha de calendario (YYYY-MM-DD) en la zona horaria de la obra.
export function toProjectDate(date: Date): string {
  return calendarDate.format(date);
}
