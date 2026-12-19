export interface HookReadiness { ready: boolean; message: string; transient?: boolean }

// Optional activity diagnostics never decide which chats can be opened.
export class HookNotice {
  private unavailableSince?: number;

  update(status: HookReadiness, now = Date.now()): string {
    if (!status.transient || status.ready) {
      this.unavailableSince = undefined;
      return status.ready ? '' : status.message;
    }
    this.unavailableSince ??= now;
    return now - this.unavailableSince >= 30000 ? 'Activity status unavailable. Navigator will retry automatically.' : '';
  }
}
