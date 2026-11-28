import { describe } from "./messages";

// The backend's error shape (WireProblem): field errors keyed by path ("lines.2.product", 1-based line numbers),
// page-level errors in generalErrors. Codes only: the wording is ours (messages.ts).

type Parameter = string | number | boolean;

type WireEntry = {
  code: string;
  parameters?: Record<string, Parameter>;
};

type WireBody = {
  errors?: Record<string, WireEntry[]>;
  generalErrors?: WireEntry[];
};

class Problem {
  readonly status: number;
  readonly fields: Record<string, WireEntry[]>;
  readonly general: WireEntry[];
  // The server's clock when it answered (the Date header), for "your clock is off" hints.
  readonly serverTime: Date | null;

  constructor(status: number, body: WireBody, serverTime: Date | null) {
    this.status = status;
    this.fields = body.errors ?? {};
    this.general = body.generalErrors ?? [];
    this.serverTime = serverTime;
  }

  static network(): Problem {
    return new Problem(0, { generalErrors: [{ code: "client.unreachable" }] }, null);
  }

  // The messages for exactly this path.
  at(path: string): string[] {
    return (this.fields[path] ?? []).map((e) => describe(e, this));
  }

  // The messages at this path or under it, keyed by the rest of the path ("" for the path itself).
  under(prefix: string): Record<string, string[]> {
    const found: Record<string, string[]> = {};
    for (const [path, entries] of Object.entries(this.fields)) {
      if (path === prefix || path.startsWith(prefix + ".")) {
        found[path.slice(prefix.length + 1)] = entries.map((e) => describe(e, this));
      }
    }
    return found;
  }

  // Page-level messages, plus any field error the form doesn't show next to a field (so nothing is lost).
  generalMessages(shownPaths: (path: string) => boolean = () => false): string[] {
    const general = this.general.map((e) => describe(e, this));
    const orphans = Object.entries(this.fields)
      .filter(([path]) => !shownPaths(path))
      .flatMap(([path, entries]) => entries.map((e) => `${path}: ${describe(e, this)}`));
    return [...general, ...orphans];
  }

  hasGeneral(code: string): boolean {
    return this.general.some((e) => e.code === code);
  }
}

export { Problem };
export type { WireBody, WireEntry, Parameter };
