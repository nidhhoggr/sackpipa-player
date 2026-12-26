import withRecordedBagpipe, { DRONE_PROGRAM, RELEASE_SECONDS } from "../src/js/recorded-bagpipe";

class Base {
  addDronesToSequence(options) { return { drones: options }; }
}

describe("the recorded bagpipe", () => {
  test("plays its drones with the drone program, not the program of the player", () => {
    const Instrument = withRecordedBagpipe(Base);
    expect(new Instrument().addDronesToSequence({ sequence: 1, program: 109 })).toEqual({ drones: { sequence: 1, program: DRONE_PROGRAM } });
  });

  test("can have another drone program", () => {
    const Instrument = withRecordedBagpipe(Base, { droneProgram: 112 });
    expect(new Instrument().addDronesToSequence({ program: 109 })).toEqual({ drones: { program: 112 } });
  });

  test("the drone program is not the bagpipe's, whose files are the chanter's", () => {
    expect(DRONE_PROGRAM).not.toBe(109);
  });

  test("releases its notes quickly", () => {
    expect(new (withRecordedBagpipe(Base))().releaseSeconds).toBe(RELEASE_SECONDS);
    expect(new (withRecordedBagpipe(Base, { releaseSeconds: 0.1 }))().releaseSeconds).toBe(0.1);
    expect(RELEASE_SECONDS).toBeLessThan(0.3);
  });
});
