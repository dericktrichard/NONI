import { describe, expect, it } from "vitest";
import {
  MAX_SEQUENCE,
  baseCode,
  codeFromFilename,
  parseCode,
  variantCode,
} from "@/lib/codes/format";

describe("baseCode", () => {
  it("counts up and rolls the letter after 9999", () => {
    expect(baseCode(1)).toBe("CA0001");
    expect(baseCode(50)).toBe("CA0050");
    expect(baseCode(9999)).toBe("CA9999");
    expect(baseCode(10000)).toBe("CB0001");
    expect(baseCode(MAX_SEQUENCE)).toBe("CZ9999");
  });
  it("refuses numbers outside the range", () => {
    expect(() => baseCode(0)).toThrow();
    expect(() => baseCode(MAX_SEQUENCE + 1)).toThrow();
    expect(() => baseCode(1.5)).toThrow();
  });
});

describe("variantCode", () => {
  it("adds V and two digits", () => {
    expect(variantCode("CA0001", 1)).toBe("CA0001V01");
    expect(variantCode("CB0042", 99)).toBe("CB0042V99");
  });
  it("refuses 0 and 100", () => {
    expect(() => variantCode("CA0001", 0)).toThrow();
    expect(() => variantCode("CA0001", 100)).toThrow();
  });
});

describe("parseCode", () => {
  it("reads codes in any case, with spaces around", () => {
    expect(parseCode(" ca0001 ")).toEqual({ code: "CA0001", base: "CA0001", variant: 0 });
    expect(parseCode("cb0042v07")).toEqual({ code: "CB0042V07", base: "CB0042", variant: 7 });
  });
  it("rejects anything else", () => {
    for (const bad of ["", "CA000", "CA00001", "C10001", "XA0001", "CA0000", "CA0001V00", "CA0001V1", "CA0001A01", "CA0001 V01"])
      expect(parseCode(bad)).toBeNull();
  });
});

describe("codeFromFilename", () => {
  it("matches picture files by code, ignoring case and folders", () => {
    expect(codeFromFilename("CA0001.jpg")).toBe("CA0001");
    expect(codeFromFilename("ca0001v01.WEBP")).toBe("CA0001V01");
    expect(codeFromFilename("C:\\pics\\CB0007.png")).toBe("CB0007");
    expect(codeFromFilename("batch/CA0002.jpeg")).toBe("CA0002");
  });
  it("ignores other files and wrong names", () => {
    expect(codeFromFilename("CA0001.gif")).toBeNull();
    expect(codeFromFilename("CA0001.jpg.exe")).toBeNull();
    expect(codeFromFilename("CA0001 (1).jpg")).toBeNull();
    expect(codeFromFilename("notes.txt")).toBeNull();
    expect(codeFromFilename("")).toBeNull();
  });
});
