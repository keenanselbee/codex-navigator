import { spawn, ChildProcess } from 'node:child_process';
import * as path from 'node:path';
import { ChatActivity } from './chat-activity';
import { threadIdPattern } from './history';

type Mode = 'off' | 'pluggedIn' | 'always';
type Target = 'computerOnly' | 'computerAndScreen';

export function keepAwakeMode(value: unknown, platform: string, remote?: string): Mode {
  return platform === 'win32' && !remote && (value === 'pluggedIn' || value === 'always') ? value : 'off';
}

// Windows holds execution state on the calling thread. Keep that thread alive
// only while the extension renews the request. EOF and missed renewals both
// release it, even if the extension host crashes or stops responding.
const windowsRequest = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Diagnostics;
using System.Runtime.InteropServices;
public static class NavigatorPower {
    [StructLayout(LayoutKind.Sequential)]
    struct PowerStatus {
        public byte ACLineStatus, BatteryFlag, BatteryLifePercent, SystemStatusFlag;
        public uint BatteryLifeTime, BatteryFullLifeTime;
    }
    [DllImport("kernel32.dll")]
    static extern bool GetSystemPowerStatus(out PowerStatus status);
    [DllImport("kernel32.dll")]
    static extern uint SetThreadExecutionState(uint flags);

    public static void Run() {
        const uint continuous = 0x80000000, system = 1, display = 2;
        var input = new StreamReader(Console.OpenStandardInput());
        var next = input.ReadLineAsync();
        var elapsed = Stopwatch.StartNew();
        uint held = continuous, requested = continuous;
        string mode = null;
        try {
            while (elapsed.ElapsedMilliseconds < 20000) {
                if (next.Wait(2000)) {
                    var fields = next.Result == null ? null : next.Result.Split(':');
                    if (fields == null || fields.Length != 2) return;
                    mode = fields[0];
                    if (mode != "always" && mode != "pluggedIn") return;
                    if (fields[1] == "computerOnly") requested = continuous | system;
                    else if (fields[1] == "computerAndScreen") requested = continuous | system | display;
                    else return;
                    elapsed.Restart();
                    next = input.ReadLineAsync();
                }
                PowerStatus power;
                bool needed = mode == "always" || (mode == "pluggedIn" &&
                    GetSystemPowerStatus(out power) && power.ACLineStatus == 1);
                uint flags = needed ? requested : continuous;
                if (held == flags) continue;
                if (SetThreadExecutionState(flags) == 0)
                    throw new InvalidOperationException();
                held = flags;
            }
        } finally {
            if (held != continuous) SetThreadExecutionState(continuous);
        }
    }
}
'@
[NavigatorPower]::Run()
`;

export class WindowsPowerRequest {
  private child?: ChildProcess;
  private retryAt = 0;
  constructor(private report: (message: string) => void) {}

  update(mode: Mode, target: Target = 'computerAndScreen') {
    if (mode === 'off') {
      this.child?.stdin?.end();
      this.child = undefined;
      return;
    }
    if (Date.now() < this.retryAt) return;
    if (!this.child) {
      const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const child = this.child = spawn(executable, ['-NoProfile', '-NonInteractive', '-Command', windowsRequest],
        { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] });
      const failed = () => {
        if (this.child !== child) return;
        this.child = undefined;
        this.retryAt = Date.now() + 60000;
        this.report('Keep Awake is unavailable. Check that Windows PowerShell can run local power requests.');
      };
      child.on('error', failed);
      child.once('exit', failed);
      child.stdin.on('error', failed);
    }
    this.child.stdin!.write(mode + ':' + target + '\n');
  }
}

// File watchers add new activity even with the sidebar closed. Recheck only
// active/waiting chats and changes since the previous sample, without UI work.
export class KeepAwake {
  private mode: Mode = 'off';
  private target: Target = 'computerAndScreen';
  private timer?: ReturnType<typeof setInterval>;
  private epoch = 0;
  private reading = false;
  private candidates = new Set<string>();

  constructor(private enabled: () => boolean,
    private recent: () => Promise<{ id: string }[]>,
    private read: (ids: Set<string>) => Promise<Map<string, ChatActivity>>,
    private power: Pick<WindowsPowerRequest, 'update'>) {}

  track(id: string) {
    if (this.mode === 'off' || !threadIdPattern.test(id)) return;
    this.candidates.add(id);
    if (this.candidates.size > 200) this.candidates.delete(this.candidates.values().next().value!);
  }

  configure(mode: Mode, target?: unknown) {
    const previous = this.target;
    this.target = target === 'computerOnly' ? target : 'computerAndScreen';
    if (this.mode === mode) {
      if (this.target !== previous) void this.refresh();
      return;
    }
    this.dispose();
    if (mode === 'off') return;
    this.mode = mode;
    const epoch = this.epoch;
    this.timer = setInterval(() => void this.refresh(), 5000);
    if (this.enabled()) void this.recent().then(rows => {
      if (epoch !== this.epoch) return;
      for (const row of rows) this.track(row.id);
      void this.refresh();
    }).catch(() => { /* A new chat may precede the session index. */ });
  }

  async refresh() {
    if (this.mode === 'off' || this.reading) return;
    if (!this.enabled()) {
      this.candidates.clear();
      this.power.update('off');
      return;
    }
    if (!this.candidates.size) return;
    const epoch = this.epoch, ids = this.candidates;
    this.candidates = new Set();
    this.reading = true;
    try {
      const statuses = await this.read(ids);
      if (epoch !== this.epoch) return;
      let working = false;
      for (const [id, status] of statuses) {
        if (status === 'working' || status === 'waiting') this.track(id);
        if (status === 'working') working = true;
      }
      this.power.update(working && this.enabled() ? this.mode : 'off', this.target);
    } catch {
      if (epoch === this.epoch) {
        this.power.update('off');
        for (const id of ids) this.track(id);
      }
    } finally { this.reading = false; }
  }

  dispose() {
    this.epoch++;
    clearInterval(this.timer);
    this.mode = 'off';
    this.candidates.clear();
    this.power.update('off');
  }
}
