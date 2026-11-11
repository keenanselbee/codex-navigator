import type { AccountMenuState } from './accounts';
import type { AccountUsageWindow } from './account-usage';

export const usageIndicatorStates = [...Array.from({ length: 101 }, (_, value) => String(value)), 'credits', 'unknown'];

/** Native title actions use fixed icons/labels; context selects one at a time. */
export function usageIndicator(state?: AccountMenuState, now = Date.now()): { key: string; detail: string } {
  const account = state?.enabled && state.supported ? state.accounts.find(item => item.selected) : undefined;
  if (!account) return { key: '', detail: 'Select an account to see usage.' };
  const usage = account.usage;
  const valid = (window?: AccountUsageWindow) => window && Number.isFinite(window.usedPercent)
    && window.usedPercent >= 0 && window.usedPercent <= 100;
  const windows = [usage?.primary, usage?.secondary].filter(valid) as AccountUsageWindow[];
  const fiveHour = windows.find(window => window.windowDurationMins === 300);
  const weekly = windows.find(window => window.windowDurationMins === 10080);
  const fresh = (window: AccountUsageWindow) => window.resetsAt === undefined || window.resetsAt * 1000 > now;
  const lines = [fiveHour && `5-hour: ${Math.ceil(100 - fiveHour.usedPercent)}% left`,
    weekly && `Weekly: ${Math.ceil(100 - weekly.usedPercent)}% left`].filter(Boolean) as string[];
  const credits = usage?.credits;
  const hasCredits = !!credits && (credits.unlimited || credits.hasCredits
    && (credits.balance === undefined || Number.isFinite(credits.balance) && credits.balance > 0));
  if (credits) lines.push(credits.unlimited ? 'Credits: unlimited' : credits.balance !== undefined
    ? `Credits: ${Math.floor(credits.balance).toLocaleString()}` : credits.hasCredits ? 'Credits available' : 'Credits: none available');
  if (usage?.checkedAt) lines.push(`Last checked: ${new Date(usage.checkedAt).toLocaleString()}`);
  const chosen = fiveHour ?? weekly;
  if (!chosen || [fiveHour, weekly].some(window => window && !fresh(window))) {
    return { key: 'unknown', detail: ['Current usage unavailable. Open Accounts to refresh.', ...lines].join('\n') };
  }
  // A weekly hard stop overrides a healthy five-hour allowance. Do not switch
  // to credits merely because a positive fractional allowance rounds to zero.
  const exhausted = chosen.usedPercent === 100 || weekly?.usedPercent === 100;
  const key = exhausted ? hasCredits ? 'credits' : '0' : String(Math.max(1, Math.ceil(100 - chosen.usedPercent)));
  return { key, detail: [exhausted ? hasCredits ? 'Included allowance exhausted; credits available.' : 'Included allowance exhausted.'
    : `${fiveHour ? '5-hour' : 'Weekly'} allowance shown in the ring.`, ...lines].join('\n') };
}
