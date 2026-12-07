// Volumes of the Collected Works. Volume 9 has two parts, written 9i and 9ii.

export type VolumeParse =
  | { kind: "covered"; volume: string }
  | { kind: "not_covered"; volume: string }
  | { kind: "ambiguous" }
  | { kind: "invalid" };

const LAST_VOLUME = 20;

function part(s: string | undefined): string | null {
  if (s === undefined || s === "") return "";
  if (s === "1" || s === "i") return "i";
  if (s === "2" || s === "ii") return "ii";
  return null;
}

/** Reads "14", "CW 9ii", "9.1", "9 part 2" and the like against the volumes the data covers. */
export function parseVolume(input: string, covered: readonly string[]): VolumeParse {
  const s = input
    .toLowerCase()
    .replace(/collected works|volume|vol\.?|cw/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  const m =
    /^(\d{1,2}) ?(i{1,2})?$/.exec(s) ??
    /^(\d{1,2}) ?[./,-] ?(1|2|i{1,2})$/.exec(s) ??
    /^(\d{1,2}) ?(?:part|pt\.?) ?(1|2|i{1,2})$/.exec(s);
  if (!m) return { kind: "invalid" };
  const n = Number(m[1]);
  const p = part(m[2]);
  if (p === null || n < 1 || n > LAST_VOLUME) return { kind: "invalid" };
  if (n === 9 && p === "") return { kind: "ambiguous" };
  if (n !== 9 && p !== "") return { kind: "invalid" };
  const volume = `${n}${p}`;
  return covered.includes(volume) ? { kind: "covered", volume } : { kind: "not_covered", volume };
}

/** Orders volumes as the edition does: 5, 8, 9i, 9ii, 11. */
export function compareVolumes(a: string, b: string): number {
  const na = parseInt(a, 10);
  const nb = parseInt(b, 10);
  return na - nb || a.localeCompare(b);
}
