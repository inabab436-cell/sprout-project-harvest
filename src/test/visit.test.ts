import { describe, expect, it } from "vitest";
import { nobodyOnline } from "@/lib/search-wait";
import { cleanCity, cleanCountry, stayParts, visitInput } from "@/lib/visit";

describe("a search that finds nobody", () => {
  it("says so between 20 and 30 seconds, not before", () => {
    expect(nobodyOnline(19)).toBe(false);
    expect(nobodyOnline(30)).toBe(true);
  });
});

describe("visits", () => {
  it("keeps a real country and drops the unknown and Tor marks", () => {
    expect(cleanCountry("eg")).toBe("EG");
    expect(cleanCountry("XX")).toBeNull();
    expect(cleanCountry("T1")).toBeNull();
    expect(cleanCountry(undefined)).toBeNull();
  });

  it("treats an empty city as unknown", () => {
    expect(cleanCity(" Cairo ")).toBe("Cairo");
    expect(cleanCity(" ")).toBeNull();
  });

  it("splits a stay into hours, minutes and seconds", () => {
    expect(stayParts(45)).toEqual({ hours: 0, minutes: 0, seconds: 45 });
    expect(stayParts(200)).toEqual({ hours: 0, minutes: 3, seconds: 20 });
    expect(stayParts(3900)).toEqual({ hours: 1, minutes: 5, seconds: 0 });
  });

  it("refuses a visitor number that is not one and ignores an odd time zone", () => {
    expect(visitInput.safeParse({ visitorId: "me", timeZone: null }).success).toBe(false);
    const visitorId = "3b241101-e2bb-4255-8caf-4136c566a962";
    expect(visitInput.parse({ visitorId, timeZone: "<b>" })).toEqual({ visitorId, timeZone: null });
  });
});
