import { describe, expect, it } from "vitest";
import { matchKey, nameKeys, similarity } from "../src/text";
import { parseVolume } from "../src/volumes";

describe("matchKey", () => {
  it("lowercases, strips accents and punctuation, and drops a leading article", () => {
    expect(matchKey("The Shadow")).toBe("shadow");
    expect(matchKey("the-shadow")).toBe("shadow");
    expect(matchKey("  Coincidentia   Oppositorum ")).toBe("coincidentia oppositorum");
    expect(matchKey("Élan vital")).toBe("elan vital");
    expect(matchKey("An image")).toBe("image");
    expect(matchKey("the")).toBe("the");
  });
});

describe("nameKeys", () => {
  it("gives the whole label, the label without its bracket, and each side of a slash", () => {
    expect(nameKeys("Lantern (lucerna)")).toEqual(["lantern lucerna", "lantern"]);
    expect(nameKeys("The Keeper / Warden")).toEqual(["keeper warden", "keeper", "warden"]);
    expect(nameKeys("Harbour")).toEqual(["harbour"]);
  });
});

describe("similarity", () => {
  it("scores a typo close to its target and unrelated words far", () => {
    expect(similarity("shaddow", "shadow")).toBeGreaterThan(0.5);
    expect(similarity("lantern", "harbour")).toBeLessThan(0.2);
    expect(similarity("tide", "tide")).toBe(1);
  });
});

describe("parseVolume", () => {
  const covered = ["5", "9i", "9ii", "14"];
  it("reads the common ways of writing a volume", () => {
    expect(parseVolume("14", covered)).toEqual({ kind: "covered", volume: "14" });
    expect(parseVolume("CW 14", covered)).toEqual({ kind: "covered", volume: "14" });
    expect(parseVolume("cw9ii", covered)).toEqual({ kind: "covered", volume: "9ii" });
    expect(parseVolume("9.1", covered)).toEqual({ kind: "covered", volume: "9i" });
    expect(parseVolume("9/2", covered)).toEqual({ kind: "covered", volume: "9ii" });
    expect(parseVolume("9 part 1", covered)).toEqual({ kind: "covered", volume: "9i" });
    expect(parseVolume("Volume 5", covered)).toEqual({ kind: "covered", volume: "5" });
    expect(parseVolume(" 9II ", covered)).toEqual({ kind: "covered", volume: "9ii" });
  });
  it("tells a volume of the Collected Works that the data lacks from no volume at all", () => {
    expect(parseVolume("7", covered)).toEqual({ kind: "not_covered", volume: "7" });
    expect(parseVolume("20", covered)).toEqual({ kind: "not_covered", volume: "20" });
    expect(parseVolume("9", covered).kind).toBe("ambiguous");
    expect(parseVolume("42", covered).kind).toBe("invalid");
    expect(parseVolume("0", covered).kind).toBe("invalid");
    expect(parseVolume("abc", covered).kind).toBe("invalid");
    expect(parseVolume("", covered).kind).toBe("invalid");
  });
});
