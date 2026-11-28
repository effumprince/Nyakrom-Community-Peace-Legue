import { format, parseISO } from 'date-fns';
import type { FixtureStatus } from '@/types/database';

export function formatMatchDate(date: string) {
  try {
    return format(parseISO(date), 'EEE d MMM yyyy');
  } catch {
    return date;
  }
}

export function formatKickoff(time: string | null) {
  if (!time) return 'TBC';
  return time.slice(0, 5);
}

export function formatDateTime(value: string) {
  try {
    return format(parseISO(value), 'd MMM yyyy, HH:mm');
  } catch {
    return value;
  }
}

export function teamLabel(name: string, shortName?: string | null) {
  return shortName?.trim() || name;
}

export function statusLabel(status: FixtureStatus) {
  switch (status) {
    case 'LIVE':
      return 'Live';
    case 'HALF_TIME':
      return 'HT';
    case 'PAUSED':
      return 'Paused';
    case 'COMPLETED':
      return 'FT';
    case 'SCHEDULED':
      return 'Scheduled';
    case 'POSTPONED':
      return 'Postponed';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return status;
  }
}

export function actionLabel(action: string) {
  return action
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
