import { describe, expect, it } from "vitest";
import { nextClaims, roleChangeIssue, staffRole } from "@/lib/team/rules";
import { teamSchema } from "@/lib/validation/team";

const base = { actorUid: "a", targetUid: "b", current: "user" as const, on: true, emailVerified: true };

describe("roleChangeIssue", () => {
  it("allows making a verified user a moderator, and removing one", () => {
    expect(roleChangeIssue(base)).toBeNull();
    expect(roleChangeIssue({ ...base, current: "moderator", on: false })).toBeNull();
  });
  it("refuses your own account, admins, and unverified emails", () => {
    expect(roleChangeIssue({ ...base, targetUid: "a" })).toMatch(/own role/);
    expect(roleChangeIssue({ ...base, current: "admin" })).toMatch(/Admins/);
    expect(roleChangeIssue({ ...base, current: "admin", on: false })).toMatch(/Admins/);
    expect(roleChangeIssue({ ...base, emailVerified: false })).toMatch(/verified/);
  });
  it("lets an unverified moderator be removed", () => {
    expect(roleChangeIssue({ ...base, current: "moderator", on: false, emailVerified: false })).toBeNull();
  });
});

describe("nextClaims", () => {
  it("changes only the role and keeps other claims", () => {
    expect(nextClaims({ role: "user", plan: "x" }, "moderator")).toEqual({ role: "moderator", plan: "x" });
    expect(nextClaims({ role: "moderator", plan: "x" }, "user")).toEqual({ plan: "x" });
    expect(nextClaims(undefined, "user")).toEqual({});
  });
});

describe("staffRole", () => {
  it("shows a tag only for the two staff roles", () => {
    expect(staffRole("moderator")).toBe("moderator");
    expect(staffRole("admin")).toBe("admin");
    expect(staffRole("user")).toBeNull();
    expect(staffRole(undefined)).toBeNull();
    expect(staffRole({ role: "admin" })).toBeNull();
  });
});

describe("teamSchema", () => {
  it("accepts add by handle and remove by id, and nothing else", () => {
    expect(teamSchema.safeParse({ action: "add", handle: "@aprel" }).success).toBe(true);
    expect(teamSchema.safeParse({ action: "remove", uid: "abc_123-X" }).success).toBe(true);
    expect(teamSchema.safeParse({ action: "add", uid: "abc" }).success).toBe(false);
    expect(teamSchema.safeParse({ action: "promote", handle: "x" }).success).toBe(false);
    expect(teamSchema.safeParse({ action: "remove", uid: "a b" }).success).toBe(false);
  });
});
