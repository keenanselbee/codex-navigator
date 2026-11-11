'use strict';
const fs = require('node:fs'), path = require('node:path');

const states = [...Array.from({ length: 101 }, (_, value) => [String(value), 'neutral' + value]).flat(), 'credits', 'unknown'];
function contributions() {
  return states.map(state => ({ command: 'codexNavigator.usage.' + state,
    title: 'Toggle usage details',
    category: 'Codex Navigator', icon: { light: `dist/usage-icons/light-${state}.svg`, dark: `dist/usage-icons/dark-${state}.svg` } }));
}
function buildUsageIcons(root) {
  const folder = path.join(root, 'dist', 'usage-icons');
  fs.mkdirSync(folder, { recursive: true });
  const credit = fs.readFileSync(path.join(root, 'media', 'usage-credits.svg'), 'utf8');
  for (const theme of ['light', 'dark']) for (const state of states) {
    const neutral = theme === 'light' ? '#424242' : '#c5c5c5';
    const value = Number(state.replace('neutral', '')), colour = state.startsWith('neutral') ? (theme === 'light' ? '#424242' : '#a0a0a0')
      : value > 25 ? (theme === 'light' ? '#16813d' : '#73c991')
      : value > 10 ? (theme === 'light' ? '#996500' : '#e2b75d') : (theme === 'light' ? '#c52b2b' : '#f48771');
    let svg;
    if (state === 'credits') svg = credit.replace('viewBox="0 0 16 16"', 'viewBox="1.9453 1.9453 12.1094 12.1094"').replaceAll('currentColor', theme === 'light' ? neutral : '#a0a0a0');
    else if (state === 'unknown') svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.4" fill="none" stroke="${neutral}" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="8" cy="8" r="1" fill="${neutral}"/></svg>`;
    else svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.375" fill="none" stroke="${colour}" stroke-opacity="${value ? '.22' : '1'}" stroke-width="1.25"/><circle cx="8" cy="8" r="7.375" fill="none" stroke="${colour}" stroke-width="1.25" stroke-linecap="round" stroke-dasharray="${(value / 100 * 46.338492).toFixed(4)} 46.338492" transform="rotate(-90 8 8)" opacity="${value ? 1 : 0}"/><path d="M8 4.5 11.5 8 8 11.5 4.5 8Z" fill="${colour}"/></svg>`;
    fs.writeFileSync(path.join(folder, `${theme}-${state}.svg`), svg + '\n');
  }
}
module.exports = { states, contributions, buildUsageIcons };
