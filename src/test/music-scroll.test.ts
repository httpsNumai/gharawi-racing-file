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

describe("Music-synced page travel with reading stops", () => {
  const stops = [
    { top: 2000, weight: 1 },
    { top: 5000, weight: 2 },
    { top: 8000, weight: 1 },
  ];
  const trace = (anchor = { top: 0, time: 0 }, list = stops) => {
    const samples: number[] = [];
    for (let t = 0; t <= 60.0001; t += 0.05)
      samples.push(musicScrollTarget({ ...frame, anchor, stops: list, time: t })!);
    return samples;
  };
  /** How long, in seconds, the page stands at a position. */
  const held = (samples: number[], top: number) =>
    samples.filter((y) => Math.abs(y - top) < 0.5).length * 0.05;

  it("still reaches the bottom exactly when the song ends", () => {
    expect(musicScrollTarget({ ...frame, stops, time: 60 })).toBeCloseTo(10000);
  });
  it("stands still at every stop, longer where there is more to read", () => {
    // A short song, so no pause reaches the cap and the weights show.
    const samples: number[] = [];
    for (let t = 0; t <= 20.0001; t += 0.05)
      samples.push(musicScrollTarget({ ...frame, duration: 20, stops, time: t })!);
    const short = held(samples, 2000);
    expect(short).toBeGreaterThan(2.5);
    expect(held(samples, 8000)).toBeCloseTo(short, 0);
    expect(held(samples, 5000)).toBeGreaterThan(short * 1.5);
  });
  it("only ever moves forward, without jumps", () => {
    const samples = trace();
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]!).toBeGreaterThanOrEqual(samples[i - 1]! - 1e-6);
      expect(samples[i]! - samples[i - 1]!).toBeLessThan(60);
    }
  });
  it("eases into and out of each stop", () => {
    const samples = trace();
    const arrive = samples.findIndex((y) => Math.abs(y - 2000) < 0.5);
    expect(samples[arrive]! - samples[arrive - 1]!).toBeLessThan(1);
    const leave = samples.length - 1 - [...samples].reverse().findIndex((y) => Math.abs(y - 2000) < 0.5);
    expect(samples[leave + 1]! - samples[leave]!).toBeLessThan(1);
  });
  it("skips stops already behind where play was pressed", () => {
    const samples = trace({ top: 6000, time: 0 });
    expect(held(samples, 5000)).toBe(0);
    expect(held(samples, 8000)).toBeGreaterThan(5);
  });
  it("caps each pause, so a single stop never eats the song", () => {
    const samples = trace(undefined, [{ top: 5000, weight: 1 }]);
    expect(held(samples, 5000)).toBeLessThanOrEqual(6.2); // 6 s, plus one sample
  });
});
