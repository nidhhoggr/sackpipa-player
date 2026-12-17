import utils from "../src/js/utils";

const { isSafeFilename, parseYTVideoId } = utils({ from: "test" });

describe("isSafeFilename", () => {
  test.each(["good-tune", "Tune_01", "a", "ABC-123_def"])("accepts %p", (name) => {
    expect(isSafeFilename(name)).toBe(true);
  });

  test.each([
    "",
    "../x",
    "../../../evil-bucket/x",
    "a/b",
    "a\\b",
    "a.b",
    "a b",
    'a"b',
    "a?b",
    "a#b",
    "a%2e%2e",
    "a\n",
    "tune.abc",
  ])("rejects %p", (name) => {
    expect(isSafeFilename(name)).toBe(false);
  });

  test.each([undefined, null, 5, ["a"], { a: 1 }])("rejects non-string %p", (value) => {
    expect(isSafeFilename(value)).toBe(false);
  });
});

describe("parseYTVideoId", () => {
  const id = "dQw4w9WgXcQ";

  test.each([
    `https://www.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/watch?v=${id}&t=5`,
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?t=5`,
    `https://www.youtube.com/embed/${id}`,
  ])("extracts the id from %s", (url) => {
    expect(parseYTVideoId(url)).toBe(id);
  });

  test.each([
    "https://example.com/video",
    "https://youtu.be/tooshort",
    "https://youtu.be/waytoolongtobeanid",
    "",
  ])("returns false for %p", (url) => {
    expect(parseYTVideoId(url)).toBe(false);
  });

  test.each([undefined, null, 5])("returns false for non-string %p", (value) => {
    expect(parseYTVideoId(value)).toBe(false);
  });

  // An 11-character "id" containing quote or angle-bracket characters used to be accepted,
  // which allowed attribute injection when it was interpolated into HTML.
  test.each(['https://youtu.be/ab"cdefghij', "https://youtu.be/ab<cdefghij", "https://youtu.be/ab cdefghij"])(
    "rejects ids with unsafe characters: %p",
    (url) => {
      expect(parseYTVideoId(url)).toBe(false);
    }
  );
});
