import ABCSong from "../src/js/song";

// Build a song from ABC lines; `extra` is merged into the ABCSong constructor argument.
const song = (lines, extra = {}) => new ABCSong({ abc: lines.join("\n"), ...extra });
const linesOf = (s) => s.abc.split("\n");
const startingWith = (s, prefix) => linesOf(s).filter((l) => l.startsWith(prefix));
const noRepeats = { playerInstance: { isEnabled: { disableRepeatingSegments: true } } };

describe("header parsing", () => {
  test("joins repeated T: lines into the name", () => {
    expect(song(["X:1", "T:First", "T:Second", "K:C", "|C|"]).name).toBe("First Second");
  });

  test("reads the media field (F:)", () => {
    expect(song(["X:1", "T:t", "F:https://youtu.be/abcdefghijk", "K:C", "|C|"]).media)
      .toBe("https://youtu.be/abcdefghijk");
  });

  test("reads the BPM convenience directive from Q:", () => {
    const s = song(["X:1", "T:t", 'Q:"BPM=90"', "K:C", "|C|"]);
    expect(s.tempo).toBe(90);
    expect(s.original.tempo).toBe(90);
  });

  test("reads fgp, sgp and tuning from the K: line", () => {
    const s = song(["X:1", "T:t", "K:Am fgp=1 sgp=0 tuning=2", "|C|"]);
    expect(s.fgp).toBe(1);
    expect(s.sgp).toBe(0);
    expect(s.tuning).toBe(2);
    expect(s._tuning).toBe("C/F");
  });

  test.each([0, 1, 5, 9, -1, -9])("reads transposition=%i from the K: line", (n) => {
    expect(song(["X:1", "T:t", `K:Am transposition=${n}`, "|C|"]).transposition).toBe(n);
  });
});

describe("disableRepeatingSegments", () => {
  test("strips repeat bars from music lines", () => {
    const s = song(["X:1", "T:t", "K:C", "|: A B c d :|"], noRepeats);
    expect(s.abc).toContain("| A B c d |");
    expect(s.abc).not.toContain("|:");
    expect(s.abc).not.toContain(":|");
  });

  test("leaves the ABC untouched when repeats are enabled", () => {
    const lines = ["X:1", "T:t", "K:C", "|: A B c d :|"];
    expect(song(lines).abc).toBe(lines.join("\n"));
  });
});

describe("setTempo", () => {
  test("replaces an existing Q: line", () => {
    const s = song(["X:1", "T:t", 'Q:"BPM=90"', "K:C", "|C|"]);
    s.setTempo(120);
    expect(s.tempo).toBe(120);
    expect(linesOf(s)).toContain("Q: 120");
    expect(s.abc).not.toContain("BPM=90");
  });

  test("inserts a Q: line ahead of the music when there is none", () => {
    const s = song(["X:1", "T:t", "K:C", "|C|"]);
    s.setTempo(100);
    const lines = linesOf(s);
    expect(lines).toContain("Q: 100");
    expect(lines.indexOf("Q: 100")).toBeLessThan(lines.indexOf("|C|"));
  });
});

describe("setTransposition", () => {
  test("appends transpose= to a K: line that has none", () => {
    const s = song(["X:1", "T:t", "K:Am", "|C|"]);
    s.setTransposition(5);
    expect(startingWith(s, "K:")).toEqual(["K:Am transpose=5"]);
  });

  test("replaces a transpose= value at the end of the K: line", () => {
    const s = song(["X:1", "T:t", "K:Am transpose=2", "|C|"]);
    s.setTransposition(-3);
    expect(startingWith(s, "K:")).toEqual(["K:Am transpose=-3"]);
  });

  test("inserts a K: line when the tune has none", () => {
    const s = song(["X:1", "T:t", "|C|"]);
    s.setTransposition(4);
    expect(linesOf(s)).toContain("K: transpose=4");
  });

  test("calls back with isSet and the new abc", () => {
    const s = song(["X:1", "T:t", "K:Am", "|C|"]);
    const cb = jest.fn();
    s.setTransposition(2, cb);
    expect(cb).toHaveBeenCalledWith({ isSet: true, abc: s.abc });
  });
});

// Known bugs, from the code review. Each is marked `test.failing`: the suite stays green
// now, and the PR that fixes the bug changes it to a plain `test`.
describe("known bugs", () => {
  // PR 2: `return` inside the K / Q cases skips `_tmpAbc[key] = line`, so the line is lost.
  test.failing("keeps a later K: line when repeats are disabled", () => {
    const s = song(
      ["X:1", "T:t", "M:4/4", "K:Am transposition=3", "|: A B :|", "K:G", "|: e f :|"],
      noRepeats
    );
    expect(startingWith(s, "K:")).toEqual(["K:Am transposition=3", "K:G"]);
  });

  test.failing("keeps a later Q: line when repeats are disabled", () => {
    const s = song(
      ["X:1", "T:t", 'Q:"BPM=90"', "K:C", "|: A :|", 'Q:"BPM=120"', "|: B :|"],
      noRepeats
    );
    expect(startingWith(s, "Q:")).toEqual(['Q:"BPM=90"', 'Q:"BPM=120"']);
  });

  // PR 2: the regex is /transposition=(0|-?[1-9])/, so 10..12 parse as 1.
  test.failing.each([10, 11, 12, -10, -12])("reads transposition=%i from the K: line", (n) => {
    expect(song(["X:1", "T:t", `K:Am transposition=${n}`, "|C|"]).transposition).toBe(n);
  });

  // PR 2: the transpose= regex is anchored to the end of the line, so a value in the
  // middle (the editor's default template) is not replaced and a second one is appended.
  test.failing("replaces transpose= in the middle of the K: line", () => {
    const s = song(["X:1", "T:t", "K:Am fgp=1 transpose=0 tuning=0", "|C|"]);
    s.setTransposition(5);
    expect(startingWith(s, "K:")).toEqual(["K:Am fgp=1 transpose=5 tuning=0"]);
  });

  // PR 2: insertInformationField never finds a music line, so infoFields is undefined.
  test.failing("setTempo works on a tune with a header and no music lines", () => {
    const s = song(["X:1", "T:t", "K:C"]);
    s.setTempo(100);
    expect(linesOf(s)).toContain("Q: 100");
  });

  // PR 2: the constructor seeds original.transposition with 0, so the later
  // `original.transposition ??= ...` in load() never assigns. The player compares against
  // this value to decide whether to show the "unset transposition" button.
  test.failing("records the K: line transposition as the original", () => {
    expect(song(["X:1", "T:t", "K:Am transposition=3", "|C|"]).original.transposition).toBe(3);
  });
});
