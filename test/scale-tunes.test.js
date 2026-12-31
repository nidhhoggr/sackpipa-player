import fs from "fs";
import path from "path";
import withScaleTunes, { SCALE_TUNE_FILES } from "../src/js/scale-tunes";
import Sackpipa, { possibleTunings } from "folktabs-core/src/js/instruments/sackpipa";
import { instrument as instrumentConfig } from "../src/js/config/base";

const pitchToNoteName = require("folktabs-core/src/js/abcjs/src/synth/pitch-to-note-name");

const Instrument = withScaleTunes(Sackpipa);
const make = (overrides = {}) => new Instrument({ ...instrumentConfig, pitchToNoteName, ...overrides });
const dir = path.join(__dirname, "../src/abc/Tuning_Scales");

describe("the scale of each tuning", () => {
  test("every tuning has a scale tune, and each is its own", () => {
    expect(Object.keys(SCALE_TUNE_FILES)).toEqual(possibleTunings);
    expect(new Set(Object.values(SCALE_TUNE_FILES)).size).toBe(possibleTunings.length);
  });

  test("the instrument names the scale of the tuning it is in, or of the one it is asked for", () => {
    const instrument = make();
    expect(instrument.getScaleTuneFile()).toBe(SCALE_TUNE_FILES["E/A"]);
    expect(instrument.getScaleTuneFile({ tuningKey: "C/F" })).toBe(SCALE_TUNE_FILES["C/F"]);
    expect(instrument.getScaleTuneFile({ tuningKey: "nonsense" })).toBeUndefined();
    instrument.setTuningKey("D/G");
    expect(instrument.getScaleTuneFile()).toBe(SCALE_TUNE_FILES["D/G"]);
  });

  test("the scale tunes are in a folder of their own, and nothing else is", () => {
    expect(fs.readdirSync(dir).sort()).toEqual(Object.values(SCALE_TUNE_FILES).sort());
  });

  test.each(possibleTunings.map((key, index) => [key, index]))("%s: its scale tune is for that tuning", (key, index) => {
    const abc = fs.readFileSync(path.join(dir, SCALE_TUNE_FILES[key]), "utf8");
    //a tune without tuning=N is for the first tuning
    expect(Number((/tuning=(\d+)/.exec(abc) || [0, 0])[1])).toBe(index);
  });

  test("a mixin keeps what the instrument had", () => {
    const instrument = make();
    expect(instrument.tuningKey).toBe("E/A");
    expect(instrument.capabilities.drones).toBe(true);
  });
});
