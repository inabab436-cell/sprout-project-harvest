import { describe, expect, it } from "vitest";
import { FAN_HUES, fanHue } from "@/lib/fan-color";

describe("fan colours", () => {
  it("gives the same fan number the same colour every time", () => {
    expect(fanHue("482")).toBe(fanHue("482"));
  });

  it("gives neighbouring numbers different colours", () => {
    expect(fanHue("482")).not.toBe(fanHue("483"));
  });

  it("uses every colour of the palette", () => {
    const used = new Set(Array.from({ length: 900 }, (_, i) => fanHue(String(100 + i))));
    expect(used).toEqual(new Set(FAN_HUES));
  });

  it("still gives a colour when there is no number", () => {
    expect(FAN_HUES).toContain(fanHue(""));
  });
});
