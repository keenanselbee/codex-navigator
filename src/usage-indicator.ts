import type { AccountMenuState } from './accounts';
import type { AccountUsageWindow } from './account-usage';

export const usageIndicatorStates = [...Array.from({ length: 101 }, (_, value) => [String(value), 'neutral' + value]).flat(), 'credits', 'unknown'];

/** Native title actions use fixed icons/labels; context selects one at a time. */
export function usageIndicator(state?: AccountMenuState, now = Date.now(), useColours = true): { key: string; summary: string } {
  const account = state?.enabled && state.supported ? state.accounts.find(item => item.selected) : undefined;
  if (!account) return { key: '', summary: '' };
  const usage = account.usage;
  const valid = (window?: AccountUsageWindow) => window && Number.isFinite(window.usedPercent)
    && window.usedPercent >= 0 && window.usedPercent <= 100;
  const windows = [usage?.primary, usage?.secondary].filter(valid) as AccountUsageWindow[];
  const fiveHour = windows.find(window => window.windowDurationMins === 300);
  const weekly = windows.find(window => window.windowDurationMins === 10080);
  const fresh = (window: AccountUsageWindow) => window.resetsAt === undefined || window.resetsAt * 1000 > now;
  const parts = [fiveHour && `5h ${fresh(fiveHour) ? Math.ceil(100 - fiveHour.usedPercent) + '%' : 'unavailable'}`,
    weekly && `Week ${fresh(weekly) ? Math.ceil(100 - weekly.usedPercent) + '%' : 'unavailable'}`].filter(Boolean) as string[];
  if (!parts.length) parts.push('Usage unavailable');
  const credits = usage?.credits;
  const hasCredits = !!credits && (credits.unlimited || credits.hasCredits
    && (credits.balance === undefined || Number.isFinite(credits.balance) && credits.balance > 0));
  parts.push(credits?.unlimited ? 'Unlimited credits' : credits?.balance !== undefined
    ? `${Math.floor(credits.balance).toLocaleString()} credits` : credits?.hasCredits ? 'Credits available'
      : credits ? '0 credits' : 'Credits unavailable');
  const summary = parts.join(' · ');
  const chosen = fiveHour ?? weekly;
  if (!chosen || [fiveHour, weekly].some(window => window && !fresh(window))) {
    return { key: 'unknown', summary };
  }
  // A weekly hard stop overrides a healthy five-hour allowance. Do not switch
  // to credits merely because a positive fractional allowance rounds to zero.
  const exhausted = chosen.usedPercent === 100 || weekly?.usedPercent === 100;
  const key = exhausted ? hasCredits ? 'credits' : '0' : String(Math.max(1, Math.ceil(100 - chosen.usedPercent)));
  return { key: !useColours && /^\d+$/.test(key) ? 'neutral' + key : key, summary };
}
