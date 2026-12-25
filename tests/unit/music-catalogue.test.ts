import { describe, expect, it } from "vitest";
import { TRACKS, type Track } from "@/config/music";
import { trackProblems } from "@/lib/music/catalogue";
import { mediaUrl } from "@/lib/music/url";

const good: Track = {
  id: "morning-light",
  title: "Morning Light",
  artist: "Someone",
  file: "music/morning-light.mp3",
  licence: "CC0",
  source: "https://example.com/track",
  licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  credit: "",
};

describe("the catalogue", () => {
  it("has only complete, correctly licensed tracks", () => {
    for (const track of TRACKS) expect(trackProblems(track), track.id).toEqual([]);
  });

  it("has no repeated ids", () => {
    const ids = TRACKS.map((track) => track.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("trackProblems", () => {
  it("accepts a complete track", () => {
    expect(trackProblems(good)).toEqual([]);
  });

  it("needs a credit for attribution licences only", () => {
    expect(trackProblems({ ...good, licence: "CC BY" })).toHaveLength(1);
    expect(trackProblems({ ...good, licence: "CC BY", credit: "Morning Light by Someone (CC BY 4.0)" })).toEqual([]);
    expect(trackProblems({ ...good, licence: "Public domain" })).toEqual([]);
  });

  it("refuses links that are not https and files named differently from the id", () => {
    expect(trackProblems({ ...good, source: "http://example.com" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, licenceUrl: "" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, artistUrl: "http://example.com" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, file: "music/other.mp3" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, file: "audio/morning-light.mp3" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, file: "music/morning-light.exe" }).length).toBeGreaterThan(0);
  });

  it("refuses a licence that is not on the list", () => {
    expect(trackProblems({ ...good, licence: "All rights reserved" as never }).length).toBeGreaterThan(0);
  });

  it("refuses empty or odd ids, titles and artists", () => {
    expect(trackProblems({ ...good, id: "Bad Id" }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, title: " " }).length).toBeGreaterThan(0);
    expect(trackProblems({ ...good, artist: "" }).length).toBeGreaterThan(0);
  });
});

describe("mediaUrl", () => {
  it("joins the media address and the file", () => {
    expect(mediaUrl("music/a.mp3", "https://media.example.com")).toBe("https://media.example.com/music/a.mp3");
    expect(mediaUrl("/music/a.mp3", "https://media.example.com/")).toBe("https://media.example.com/music/a.mp3");
  });

  it("is null while no usable address is set", () => {
    expect(mediaUrl("music/a.mp3", "")).toBeNull();
    expect(mediaUrl("music/a.mp3", "media.example.com")).toBeNull();
    expect(mediaUrl("music/a.mp3", "javascript:alert(1)")).toBeNull();
  });
});
