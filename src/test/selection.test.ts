import { describe, expect, it } from "vitest";
import {
  EMPTY_SELECTION,
  canStart,
  chosenCount,
  clampSelection,
  toggleArtist,
} from "@/lib/selection";

function pick(ids: string[]) {
  return ids.reduce(toggleArtist, EMPTY_SELECTION);
}

describe("artist selection", () => {
  it("requires one artist before starting", () => {
    expect(canStart(EMPTY_SELECTION)).toBe(false);
    expect(canStart(pick(["elissa"]))).toBe(true);
  });

  it("allows choosing up to 3 artists", () => {
    const sel = pick(["elissa", "angham", "sherine", "nancy"]);
    expect(sel).toEqual({ favorite: "elissa", extras: ["angham", "sherine"] });
    expect(chosenCount(sel)).toBe(3);
  });

  it("drops an artist when she is tapped again", () => {
    expect(pick(["elissa", "angham", "angham"])).toEqual({ favorite: "elissa", extras: [] });
    expect(pick(["elissa", "angham", "elissa"])).toEqual({ favorite: "angham", extras: [] });
    expect(pick(["elissa", "elissa"])).toEqual(EMPTY_SELECTION);
  });

  it("cuts an older saved choice down to 3 artists", () => {
    const old = { favorite: "elissa", extras: ["angham", "sherine", "nancy"] };
    expect(clampSelection(old).extras).toEqual(["angham", "sherine"]);
  });
});
