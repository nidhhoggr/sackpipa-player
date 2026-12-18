import makePlayer from "./support/makePlayer";

// _updateTuning does the real work (re-renders the tune); stand in for it with what matters
// here: it switches the instrument to the tuning at that index.
function playerWithFakeTuning() {
  const player = makePlayer();
  player._updateTuning = jest.fn((index) => {
    player.instrument.setTuningKey(player.instrument.possibleTunings[index]);
  });
  return player;
}

describe("tuning buttons", () => {
  test("tuningDown steps through the tunings and wraps to the first", () => {
    const player = playerWithFakeTuning();
    const seen = [];
    for (let i = 0; i < 4; i++) {
      player.tuningDown();
      seen.push(player.instrument.tuningKey);
    }
    expect(seen).toEqual(["D/G", "C/F", "E/A", "D/G"]);
    expect(player._updateTuning.mock.calls.map(([index]) => index)).toEqual([1, 2, 0, 1]);
  });

  test("tuningUp steps back through the tunings and wraps to the last", () => {
    const player = playerWithFakeTuning();
    const seen = [];
    for (let i = 0; i < 4; i++) {
      player.tuningUp();
      seen.push(player.instrument.tuningKey);
    }
    expect(seen).toEqual(["C/F", "D/G", "E/A", "C/F"]);
    expect(player._updateTuning.mock.calls.map(([index]) => index)).toEqual([2, 1, 0, 2]);
  });

  test("passes the tuning it came from", () => {
    const player = playerWithFakeTuning();
    player.tuningDown();
    expect(player._updateTuning).toHaveBeenCalledWith(1, { from: 0 });
  });

  test("after wrapping, the instrument's index and pitch range match the tuning", () => {
    const player = playerWithFakeTuning();
    const first = { ...player.instrument.pitchRange };
    player.tuningDown();
    player.tuningDown();
    player.tuningDown();
    expect(player.instrument.tuningKey).toBe("E/A");
    expect(player.instrument.tuningKeyIndex).toBe(0);
    expect(player.instrument.pitchRange).toEqual(first);
  });
});

describe("plug groups from the URL", () => {
  const restore = (clientParams) => {
    const player = makePlayer({ clientParams });
    player.instrumentReload = jest.fn();
    player.setCurrentSongFromClientParam = jest.fn();
    player.processClientParams(player.evaluateClientParams());
    return player;
  };

  test("fgp=0 unplugs the first group (it defaults to plugged)", () => {
    expect(makePlayer().instrumentOptions.isFirstGroupPlugged).toBe(true);
    expect(restore({ fgp: "0" }).instrumentOptions.isFirstGroupPlugged).toBe(false);
  });

  test("fgp=1 plugs the first group", () => {
    expect(restore({ fgp: "1" }).instrumentOptions.isFirstGroupPlugged).toBe(true);
  });

  test("sgp=1 plugs the second group, and sgp=0 leaves it unplugged", () => {
    expect(restore({ sgp: "1" }).instrumentOptions.isSecondGroupPlugged).toBe(true);
    expect(restore({ sgp: "0" }).instrumentOptions.isSecondGroupPlugged).toBe(false);
  });

  test("sgp=0 turns off a second group that was on", () => {
    const player = makePlayer({ clientParams: { sgp: "0" } });
    player.instrumentOptions.isSecondGroupPlugged = true;
    player.instrumentReload = jest.fn();
    player.setCurrentSongFromClientParam = jest.fn();
    player.processClientParams(player.evaluateClientParams());
    expect(player.instrumentOptions.isSecondGroupPlugged).toBe(false);
  });

  test("leaves both alone when the URL has neither", () => {
    const player = restore({});
    expect(player.instrumentOptions.isFirstGroupPlugged).toBe(true);
    expect(player.instrumentOptions.isSecondGroupPlugged).toBe(false);
  });
});

describe("durational margins from the URL", () => {
  const withButtons = (clientParams) => {
    const player = makePlayer({ clientParams });
    const button = () => ({ hide: jest.fn(), show: jest.fn() });
    player.domBinding = { disableDurationalMargins: button(), enableDurationalMargins: button() };
    return player;
  };

  test("ddm=1 disables them", () => {
    const player = withButtons({ ddm: "1" });
    player.disableDurationalMarginsFromClientParam();
    expect(player.isEnabled.disableDurationalMargins).toBe(true);
    expect(player.domBinding.enableDurationalMargins.show).toHaveBeenCalled();
  });

  test("drs=1 alone does not disable them", () => {
    const player = withButtons({ drs: "1" });
    player.disableDurationalMarginsFromClientParam();
    expect(player.isEnabled.disableDurationalMargins).toBe(false);
    expect(player.domBinding.enableDurationalMargins.show).not.toHaveBeenCalled();
  });

  test("ddm=0 leaves them enabled", () => {
    const player = withButtons({ ddm: "0" });
    player.disableDurationalMarginsFromClientParam();
    expect(player.isEnabled.disableDurationalMargins).toBe(false);
  });
});
