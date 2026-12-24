export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDate(date: string, offset: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return localDate(new Date(year, month - 1, day + offset));
}

export function weekRange(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const selected = new Date(year, month - 1, day);
  const mondayOffset = (selected.getDay() + 6) % 7;
  const start = localDate(new Date(year, month - 1, day - mondayOffset));
  return { start, end: shiftDate(start, 6) };
}

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Primeiro e último dia do mês de `date`, por aritmética de texto (vale para qualquer ano de quatro dígitos). */
export function monthRange(date: string) {
  const [year, month] = date.split('-').map(Number);
  return { start: `${pad(year, 4)}-${pad(month)}-01`, end: `${pad(year, 4)}-${pad(month)}-${pad(daysInMonth(year, month))}` };
}

/** Primeiro dia do mês deslocado em `offset` meses. */
export function shiftMonth(date: string, offset: number): string {
  const [year, month] = date.split('-').map(Number);
  const index = year * 12 + (month - 1) + offset;
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}-01`;
}

/** Dia da semana (0 = domingo) de uma data ISO, inclusive anos anteriores a 100. */
export function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(2000, 0, 1);
  value.setFullYear(year, month - 1, day);
  return value.getDay();
}

export const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function formatPlannedDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

/** Data curta do atraso, como no desenho: "ter, 22/12"; o ano só entra quando não é o corrente. */
export function formatOverdueDate(date: string, today = new Date()): string {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  const short = `${weekday}, ${date.slice(8, 10)}/${date.slice(5, 7)}`;
  return year === today.getFullYear() ? short : `${short}/${date.slice(0, 4)}`;
}
