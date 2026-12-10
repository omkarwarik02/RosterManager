import type { Conflict, ConflictType } from "../types/types";

export const CONFLICT_GROUPS: { type: ConflictType; title: string; short: string; severity: "HARD" | "SOFT" }[] = [
  { type: "COVERAGE_GAP", title: "Coverage gaps", short: "Coverage gaps", severity: "HARD" },
  { type: "NO_SAFE_OFF", title: "No safe day off", short: "No safe off", severity: "HARD" },
  { type: "PREFERENCE_BROKEN", title: "Preference broken", short: "Preferences", severity: "SOFT" },
];

export function shortMessage(c: Conflict): string {
  switch (c.type) {
    case "COVERAGE_GAP": {
      const m = c.message.match(/has (\d+) of (\d+)/);
      return m ? `${m[1]} of ${m[2]} working` : c.message;
    }
    case "NO_SAFE_OFF":
      return "No safe day off this week; a backup is needed";
    case "PREFERENCE_BROKEN":
      return "Didn't get preferred day off";
  }
}
