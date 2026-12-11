import { describe, expect, it } from "vitest";
import { musicScrollTarget } from "@/lib/music-scroll";

const frame = { anchor: { top: 0, time: 0 }, time: 0, duration: 60, bottom: 10000 };
const at = (time: number, extra: Partial<typeof frame> = {}) =>
  musicScrollTarget({ ...frame, ...extra, time })!;

describe("Music-synced page travel", () => {
  it("starts where the visitor pressed play", () => {
    expect(at(20, { anchor: { top: 4000, time: 20 } })).toBe(4000);
  });
  it("reaches the bottom exactly when the song ends", () => {
    expect(at(60)).toBeCloseTo(10000);
    expect(at(60, { anchor: { top: 4000, time: 20 } })).toBeCloseTo(10000);
  });
  it("travels at a steady speed before the ending", () => {
    expect(at(20) - at(10)).toBeCloseTo(at(30) - at(20));
  });
  it("slows smoothly to rest over the last seconds", () => {
    const steady = at(50) - at(49.9);
    expect(at(56.1) - at(56)).toBeCloseTo(steady, 0); // no jolt where the ease begins
    expect(at(59) - at(58.9)).toBeLessThan(steady * 0.3);
    expect(at(60) - at(59.9)).toBeLessThan(steady * 0.03);
  });
  it("never runs past either end", () => {
    expect(at(90)).toBeCloseTo(10000);
    expect(at(-5)).toBe(0);
  });
  it("waits for the song length", () => {
    expect(musicScrollTarget({ ...frame, duration: Number.NaN })).toBeNull();
    expect(musicScrollTarget({ ...frame, duration: Number.POSITIVE_INFINITY })).toBeNull();
  });
  it("goes straight to the bottom when pressed at the last second", () => {
    expect(at(60, { anchor: { top: 100, time: 60 } })).toBe(10000);
  });
});
