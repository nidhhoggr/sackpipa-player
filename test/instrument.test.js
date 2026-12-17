import Instrument, { possibleTunings } from "../src/js/instrument";
import { instrument as instrumentConfig } from "../src/js/config/base";

const pitchToNoteName = require("../src/js/abcjs/src/synth/pitch-to-note-name");

// Same options the app passes: the shared instrument config plus abcjs's pitch table.
const make = (overrides = {}) => new Instrument({ ...instrumentConfig, pitchToNoteName, ...overrides });
const sorted = (a) => [...a].sort((x, y) => x - y);
const fakeSong = (pitches) => ({ getDistinctPitches: () => pitches });

describe("E/A chanter (the default)", () => {
  test("offers the three tunings", () => {
    expect(possibleTunings).toEqual(["E/A", "D/G", "C/F"]);
  });

  test("playable pitches with the first group plugged", () => {
    expect(sorted(make().getPlayableNotes({ pitchesOnly: true })))
      .toEqual([62, 64, 66, 67, 68, 69, 71, 72, 74, 76, 77]);
  });

  test("playable pitches with the first group unplugged swap C for Db", () => {
    const inst = make({ isFirstGroupPlugged: false });
    expect(sorted(inst.getPlayableNotes({ pitchesOnly: true })))
      .toEqual([62, 64, 66, 67, 68, 69, 71, 73, 74, 76, 77]);
  });

  test("pitch range spans the lowest to the highest playable pitch", () => {
    expect(make().pitchRange).toEqual({ min: 62, max: 77, total: 15 });
  });

  // Documents the current range-based semantics. PR 6 replaces isPitchInRange with a
  // set-membership isPlayable(pitch), which a fixed-scale chanter needs.
  test("isPitchInRange is true for any pitch between min and max, playable or not", () => {
    const inst = make();
    expect(inst.isPitchInRange({ pitchIndex: 62 })).toBe(true);
    expect(inst.isPitchInRange({ pitchIndex: 63 })).toBe(true); // Eb: in range, not playable
    expect(inst.isPitchInRange({ pitchIndex: 77 })).toBe(true);
    expect(inst.isPitchInRange({ pitchIndex: 61 })).toBe(false);
    expect(inst.isPitchInRange({ pitchIndex: 78 })).toBe(false);
  });

  test("getPeno describes extra notes only", () => {
    const inst = make();
    expect(inst.getPeno({ pitchIndex: 77 }).note_name).toBe("F");
    expect(inst.getPeno({ pitchIndex: 62 })).toBeUndefined();
  });
});

describe("compatibility", () => {
  test("splits a song's pitches into compatible and incompatible", () => {
    const res = make().getCompatiblePitches({ abcSong: fakeSong([62, 63, 64]) });
    expect(res.compatible).toEqual([62, 64]);
    expect(res.incompatible).toEqual([63]);
    expect(sorted(res.unplayable)).toEqual([66, 67, 68, 69, 71, 72, 74, 76, 77]);
  });

  test("getCompatibleNotes maps the same pitches to note names", () => {
    const res = make().getCompatibleNotes({ abcSong: fakeSong([62, 63, 64]) });
    expect(res.compatible).toEqual([pitchToNoteName[62], pitchToNoteName[64]]);
    expect(res.incompatible).toEqual([pitchToNoteName[63]]);
  });
});

describe("tuning", () => {
  test.each([["E/A", "ea"], ["D/G", "dg"], ["C/F", "cf"]])("abbreviates %s as %s", (key, abbr) => {
    const inst = make();
    inst.setTuningKey(key);
    expect(inst.getTuningKeyAbbr()).toBe(abbr);
  });

  test("setTuningKey switches key, index and range", () => {
    const inst = make();
    inst.setTuningKey("D/G");
    expect(inst.tuningKey).toBe("D/G");
    expect(inst.tuningKeyIndex).toBe(1);
    expect(inst.pitchRange.min).toBe(60);
  });

  test("setTuningKey ignores keys it does not know", () => {
    const inst = make();
    inst.setTuningKey("X/Y");
    expect(inst.tuningKey).toBe("E/A");
  });

  test("getTuningKeyByIndex wraps around", () => {
    const inst = make();
    expect(inst.getTuningKeyByIndex(3)).toBe("E/A");
    expect(inst.getTuningKeyByIndex(4)).toBe("D/G");
  });

  test("getTuningKeyByIndex rejects non-numbers", () => {
    expect(() => make().getTuningKeyByIndex(NaN)).toThrow();
  });
});

// Known bugs, from the code review. Each is `test.failing`: the suite stays green now,
// and the PR that fixes the bug changes it to a plain `test`.
describe("known bugs", () => {
  // PR 4: playableExtraNotes is read once at construction (tuning index 0), so E/A's
  // F (77) leaks into every other tuning.
  test.failing("D/G range does not include the E/A-only extra note", () => {
    const inst = make();
    inst.setTuningKey("D/G");
    expect(inst.pitchRange.max).toBe(74);
  });

  // PR 3: tuningDown past the last tuning passes undefined, which resets tuningKey but
  // leaves tuningKeyIndex and pitchRange on the old tuning.
  test.failing("setTuningKey() with no argument resets the index too", () => {
    const inst = make();
    inst.setTuningKey("C/F");
    inst.setTuningKey();
    expect(inst.tuningKey).toBe("E/A");
    expect(inst.tuningKeyIndex).toBe(0);
  });
});
