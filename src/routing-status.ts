import { readFileSync, accessSync, statSync, constants } from 'node:fs';
import * as path from 'node:path';
import { prepareAgentHelper } from './agent-helper';
import { RoutingConflict, RoutingProfile, readProfiles, selectProfile, containsPath } from './routing-config';
import { sameRoot } from './model';
import { readRoutingSnapshots } from './routing';

// These are file/configuration checks, independent of chat display and activity hooks.
export async function routingStatus(plan: ReturnType<typeof prepareAgentHelper> | undefined,
  choices: { enabled: boolean; main: string; scopes: string[]; fallbackNames: string[] },
  workspace: string, scopes: string[], targets: string[]) {
  const independent = 'Project instruction routing does not require the chat integration.';
  if (!choices.enabled) { return { label: 'Off', detail: 'Turn on project instructions to use routing. ' + independent }; }
  if (!plan) { return { label: 'Needs repair', detail: 'Check your global instructions before saving.' }; }
  if (!plan.present) {
    return { label: 'Needs setup', detail: 'Save project instructions to install routing. ' + independent };
  }
  try {
    if (plan.before !== plan.after) throw new Error('Navigator routing guidance needs updating.');
    for (const source of plan.sources) {
      if (!readFileSync(path.join(plan.destination, source.name)).equals(source.bytes)) {
        throw new Error('Navigator routing helper needs updating: ' + source.name);
      }
    }
    const sharedFiles = new Set([choices.main]);
    const live: RoutingProfile[] = [];
    for await (const record of readRoutingSnapshots(plan.home)) {
      if (record.profile) { live.push(record.profile); }
    }
    const saved = await readProfiles(plan.home, [...scopes, ...targets], live);
    const own = saved.find(profile => sameRoot(profile.workspace, workspace));
    if (!own || !own.enabled || !sameRoot(own.main, choices.main)
      || JSON.stringify(own.scopes) !== JSON.stringify(scopes)
      || JSON.stringify(own.fallbackNames) !== JSON.stringify(choices.fallbackNames)) {
      throw new Error('Saved routing settings need to be refreshed.');
    }
    for (const target of targets.length ? targets : scopes) {
      // Custom scope choices can intentionally exclude repositories in this window.
      if (own.scopes.some(scope => containsPath(scope, target))) {
        const selected = selectProfile(target, saved, live);
        if (!selected?.enabled) { throw new RoutingConflict('Routing is off for one of the selected projects.'); }
        sharedFiles.add(selected.main);
      }
    }
    for (const file of sharedFiles) {
      if (!file) { continue; }
      accessSync(file, constants.R_OK);
      const info = statSync(file);
      if (!info.isFile() || !info.size) { throw new Error('The shared instructions file is empty or unavailable: ' + file); }
    }
    return { label: 'Ready', detail: 'Routing files and saved settings are ready. ' + independent };
  } catch (error) {
    if (error instanceof RoutingConflict) { return { label: 'Configuration conflict', detail: error.message }; }
    return { label: 'Needs repair', detail: 'Check your shared file and save project instructions, then refresh. ' + (error instanceof Error ? error.message : String(error)) };
  }
}
