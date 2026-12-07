import { describe, expect, it } from "vitest";
import { parseHint, serializeHint } from "@/lib/auth/hint";

const user = {
  uid: "u1",
  verified: true,
  handle: "ada",
  avatarUrl: "https://img.example/a.webp",
  avatarName: "Ada",
  pins: ["media-anime"],
  plus: true,
};

describe("session hint", () => {
  it("saves and restores what the header needs, never staff powers", () => {
    expect(parseHint(serializeHint({ ...user }))).toEqual({ ...user, role: "user" });
  });

  it("saves nothing for a signed-out person or one without a handle", () => {
    expect(serializeHint(null)).toBeNull();
    expect(serializeHint({ ...user, handle: null })).toBeNull();
  });

  it("trusts nothing it reads back", () => {
    expect(parseHint(null)).toBeNull();
    expect(parseHint("not json")).toBeNull();
    expect(parseHint('{"uid":1,"handle":"x"}')).toBeNull();
    expect(
      parseHint('{"uid":"u","handle":"x","avatarUrl":"javascript:1","pins":["a","b","c"]}'),
    ).toMatchObject({ avatarUrl: null, pins: ["a", "b"], role: "user" });
  });
});
