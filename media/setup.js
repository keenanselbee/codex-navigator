'use strict';
const api = acquireVsCodeApi();
const el = id => document.getElementById(id);
let state, busy = false, desktopReview = false;
function scopeText() {
  const custom = el('scope-mode').value === 'custom';
  el('custom-scopes').hidden = !custom;
  el('scope-title').textContent = custom ? 'Use custom project folders' : 'Automatically follow this workspace';
  el('scope-detail').textContent = custom
    ? 'Only the custom folders below and projects inside them use these routing rules. The workspace preview is shown for reference.'
    : 'Uses the folders in this VS Code workspace and their project instructions. This updates as you add or remove workspace folders.';
}
function list(repositories) {
  el('repo-count').textContent = `Repositories currently found (${repositories.length})`;
  el('repositories').replaceChildren();
  for (const repo of repositories) {
    const item = document.createElement('li'); item.textContent = repo.name; item.title = repo.path;
    el('repositories').append(item);
  }
  if (!repositories.length) {
    const item = document.createElement('li'); item.textContent = 'No Git repositories found yet. Workspace folders still use their project instructions.';
    el('repositories').append(item);
  }
}
function controls() {
  document.querySelectorAll('button, input, textarea, select').forEach(node => { node.disabled = busy; });
  el('install-hooks').disabled = busy || !state?.activity?.nodeAvailable;
  el('repair-hooks').disabled = busy || !state?.activity?.nodeAvailable;
  el('desktop-hooks').disabled = el('install-hooks').disabled;
  el('recommended').hidden = !state?.activity?.nodeAvailable || !!state.activity.enabled || !!state.activity.installed
    || !!state.activity.detail || !!state.labels?.error || !!state.labels?.enabled;
  if (state) showSuggestions(state.suggestions);
  const reservations = state?.reservations;
  el('enable-reservations').disabled = busy || !reservations || !!reservations.error || !state.activity?.nodeAvailable;
  el('disable-reservations').disabled = busy || !reservations?.present;
  el('enable-labels').disabled = busy || !state || !!state.labels?.error;
  el('disable-labels').disabled = busy || !state || (!state.labels?.enabled && !!state.labels?.error);
  el('review-hooks').disabled = busy || !state?.activity?.installed;
  el('save-routing').disabled = busy || !state || !!state.routingError;
  document.body.setAttribute('aria-busy', String(busy));
}
function showAccounts(accounts) {
  accounts ||= { enabled: false, label: 'Off', detail: 'Optional. Remember Codex sign-ins securely on this device.' };
  el('accounts-status').textContent = accounts.label;
  el('accounts-detail').textContent = accounts.detail + (accounts.count ? ' Saved accounts: ' + accounts.count + '.' : '');
  el('enable-accounts').hidden = !!accounts.enabled;
  el('disable-accounts').hidden = !accounts.enabled;
}
function showLabels(labels) {
  labels ||= {};
  const remaining = !labels.enabled && labels.present;
  let status = 'Off', detail = 'Optional. Custom labels are always available.';
  if (labels.error) {
    status = labels.enabled ? 'Needs repair' : 'Off - check guidance';
    detail = labels.error;
  } else if (remaining) {
    status = 'Off - guidance remains';
    detail = 'Reports are off. New chats can still load reporting instructions from ' + labels.instructions + '.';
  } else if (labels.enabled && labels.installed) {
    status = 'Ready';
    detail = 'Start a new chat to load the reporting guidance.';
  } else if (labels.enabled) {
    status = labels.present ? 'Needs repair' : 'Needs setup';
    detail = 'Choose Repair Automatic Labels to install the current guidance and helpers.';
  }
  el('labels-status').textContent = status;
  el('labels-detail').textContent = detail;
  el('labels-file').textContent = labels.instructions || '';
  el('enable-labels').textContent = labels.enabled ? 'Repair Automatic Labels' : 'Enable Automatic Labels';
  el('enable-labels').hidden = !!(labels.enabled && labels.installed);
  el('disable-labels').textContent = remaining ? 'Remove Reporting Guidance' : 'Turn Off';
  el('disable-labels').hidden = !labels.enabled && !remaining;
}
function showSuggestions(enabled) {
  el('enable-suggestions').hidden = !!enabled;
  el('disable-suggestions').hidden = !enabled;
  const activity = state?.activity;
  el('parallel-status').textContent = !enabled ? 'Off' : !activity?.enabled ? 'Waiting for live activity'
    : !activity.installed || !activity.nodeAvailable || activity.detail ? 'Check live activity'
    : activity.trusted === true ? 'On' : activity.trusted === false ? 'Waiting for approval' : 'Approval unverified';
  el('parallel-detail').textContent = state?.activity?.enabled
    ? 'Warnings about shared folders and overlapping files stay on even when suggestions are off.'
    : 'Suggestions use live activity. You can always open Work folders from the dashboard.';
}
function showActivity(activity) {
  if (!activity) return;
  const installed = activity.installed && activity.enabled;
  const ready = installed && activity.nodeAvailable && activity.trusted === true && !activity.detail;
  el('node-help').hidden = !!activity.nodeAvailable;
  el('download-node').hidden = !!activity.nodeAvailable;
  el('install-hooks').hidden = !!installed || !activity.nodeAvailable;
  el('review-hooks').hidden = !installed || !activity.nodeAvailable || activity.trusted === true;
  el('reload-hooks').hidden = !installed || !activity.nodeAvailable;
  el('repair-hooks').hidden = !installed;
  el('remove-hooks').hidden = !activity.enabled && !activity.installed;
  const update = activity.collectorOutdated && activity.nodeAvailable && !activity.detail;
  el('desktop-hooks').hidden = !!installed || !activity.nodeAvailable || activity.trusted === true;
  el('verify-hooks').hidden = !installed && !!activity.nodeAvailable && !activity.detail;
  const terminal = 'In the Codex terminal, type /hooks and review the four Navigator hooks.';
  const desktop = 'In Codex desktop, check Settings > Hooks if it uses the same Codex home. If the hooks are missing there, use the review terminal.';
  el('activity-next').textContent = !activity.nodeAvailable || activity.detail ? activity.nextStep
    : ready ? activity.deliveryDetail || (activity.observed ? 'Activity updates received.' : 'Approved. Activity will appear when a chat runs.')
    : activity.collectorOutdated ? activity.nextStep : !installed ? activity.trusted === true ? 'You can reuse the approved hooks on this device.' : 'Review the hooks once in Codex. Navigator checks for approval automatically for two minutes.'
    : (desktopReview ? desktop : terminal) + ' If the status has not updated, choose Check Status.';
  el('activity-status').textContent = !installed && activity.nodeAvailable && !activity.detail
    ? update ? 'Update needed' : activity.enabled ? 'Repair needed' : 'Off' : activity.label;
  el('activity-status').classList.toggle('ready', ready && !activity.deliveryDetail);
  el('activity-detail').textContent = [activity.detail, activity.deliveryDetail,
    ...(activity.warnings || []).map(warning => typeof warning === 'string' ? warning : JSON.stringify(warning))].filter(Boolean).join('\n');
  el('activity-checked').textContent = 'Last checked: ' + new Date(activity.checkedAt).toLocaleTimeString();
  el('install-detail').textContent = !activity.nodeAvailable || update ? activity.nextStep : 'Node.js is available. ' + (activity.installed && activity.enabled ? 'Navigator hooks and collector are installed.' : 'Install four small hooks for activity updates.');
  el('install-hooks').textContent = update ? 'Update collector and check approval' : activity.trusted === true ? 'Use approved hooks'
    : activity.enabled ? 'Repair and open review terminal' : 'Enable and open review terminal';
  el('trust-detail').textContent = activity.trusted === true ? 'Codex reports all four hooks trusted and enabled for this workspace.' : activity.trusted === false ? 'One or more hooks need review or are disabled. Open /hooks in Codex.' : 'Trust has not been verified. Open /hooks in Codex and check the entries.';
  el('event-detail').textContent = activity.observed ? 'A real hook event was received at ' + new Date(activity.observed).toLocaleString() + '. This verifies event delivery, not the outcome of a task.' : activity.nextStep;
  el('hook-home').textContent = 'Codex home: ' + activity.home;
}
function notice(text, error = false) {
  el('message').textContent = text; el('message').classList.toggle('error', error);
}
function lines(id) { return el(id).value.split(/\r?\n/).map(value => value.trim()).filter(Boolean); }
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
  const type = button.dataset.action;
  if (busy) return;
  if (['installHooks','reviewHooks','enableRecommended','installDesktop','repairHooks'].includes(type)) desktopReview = type === 'installDesktop';
  const message = { type, revision: state?.revision };
  if (type === 'saveRouting') message.choices = { main: el('main').value.trim(), scopes: el('scope-mode').value === 'workspace' ? [] : lines('scopes'), fallbackNames: lines('fallback') };
  if (type === 'saveRouting' && el('scope-mode').value === 'custom' && !message.choices.scopes.length) {
    notice('Add a custom folder, or choose to follow this workspace.', true); el('scopes').focus(); return;
  }
  if (type !== 'done') { busy = true; controls(); notice(type.startsWith('browse') ? 'Choose a file or folder in the picker.' : 'Working...'); }
  api.postMessage(message);
}));
el('clear-main').addEventListener('click', () => { el('main').value = ''; el('main').focus(); });
el('scope-mode').addEventListener('change', scopeText);
window.addEventListener('message', event => {
  const message = event.data;
  if (message.type === 'state') {
    state = message;
    if (message.replaceChoices) {
      el('main').value = message.choices.main;
      el('scopes').value = message.choices.scopes.join('\n');
      el('scope-mode').value = message.choices.scopes.length ? 'custom' : 'workspace';
      el('fallback').value = message.choices.fallbackNames.join('\n');
      el('advanced').open = !!(message.choices.scopes.length || message.choices.fallbackNames.length);
      el('stale').hidden = true;
    }
    showAccounts(message.accounts);
    showLabels(message.labels);
    const r = message.reservations || {};
    el('reservation-status').textContent = r.error ? 'Check guidance' : r.installed ? 'Installed' : r.present ? 'Needs repair' : 'Off';
    el('reservation-file').textContent = r.error || r.instructions || '';
    el('enable-reservations').hidden = !!r.installed;
    el('enable-reservations').textContent = r.present ? 'Repair reservations' : 'Enable reservations';
    el('disable-reservations').hidden = !r.present;
    el('global-file').textContent = message.globalFile;
    showActivity(message.activity);
    el('routing-status').textContent = message.routing.label;
    el('routing-detail').textContent = message.routing.detail;
    el('save-routing').textContent = message.choices.enabled ? 'Save Project Instructions' : 'Enable Project Instructions';
    el('disable-routing').hidden = !message.choices.enabled;
    list(message.repositories); scopeText(); controls(); notice(message.routingError || '', !!message.routingError);
  } else if (message.type === 'suggestions') {
    if (state) state.suggestions = message.enabled;
    showSuggestions(message.enabled);
  } else if (message.type === 'accounts') {
    if (state) state.accounts = message.accounts;
    showAccounts(message.accounts); controls();
  } else if (message.type === 'labels') {
    if (state) state.labels = message.labels;
    showLabels(message.labels); controls();
  } else if (message.type === 'activity') {
    if (state) { state.activity = message.activity; }
    showActivity(message.activity); controls();
  } else if (message.type === 'repositories') { list(message.repositories); }
  else if (message.type === 'stale') { el('stale').hidden = false; }
  else if (message.type === 'main') { el('main').value = message.path; }
  else if (message.type === 'scope') { el('scopes').value = [...new Set([...lines('scopes'), message.path])].join('\n'); scopeText(); }
  else if (message.type === 'error' || message.type === 'notice') { notice(message.text, message.type === 'error'); }
  else if (message.type === 'busy') {
    busy = message.busy; controls();
    if (!busy && ['Choose a file or folder in the picker.', 'Working...'].includes(el('message').textContent)) notice('');
  }
});
api.postMessage({ type: 'ready' });
