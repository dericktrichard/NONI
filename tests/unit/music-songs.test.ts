import { describe, expect, it } from "vitest";
import { SONG, checkSong, titleFromName } from "@/lib/music/songs";

const file = (name: string, type = "audio/mpeg", size = 1000) => ({ name, type, size });

describe("device songs", () => {
  it("accepts the four audio formats", () => {
    for (const name of ["a.mp3", "a.OGG", "a.opus", "a.m4a"])
      expect(checkSong(file(name))).toBeNull();
  });

  it("accepts a file whose type the system left empty", () => {
    expect(checkSong(file("a.mp3", ""))).toBeNull();
  });

  it("refuses other files, empty files and large files", () => {
    expect(checkSong(file("a.txt"))).not.toBeNull();
    expect(checkSong(file("a.mp3", "text/html"))).not.toBeNull();
    expect(checkSong(file("a.mp3", "audio/mpeg", 0))).not.toBeNull();
    expect(checkSong(file("a.mp3", "audio/mpeg", SONG.maxBytes + 1))).not.toBeNull();
  });

  it("makes a title from the file name", () => {
    expect(titleFromName("my_cool__song.mp3")).toBe("my cool song");
    expect(titleFromName(".mp3")).toBe("Untitled");
    expect(titleFromName(`${"x".repeat(200)}.mp3`)).toHaveLength(SONG.titleMax);
  });
});
