import { describe, expect, it } from "vitest";
import { ZIP_LIMITS, ZipError, readZip, writeZip } from "@/lib/xlsx/zip";

const entry = (name: string, text: string) => ({ name, data: Buffer.from(text, "utf8") });
const END = 0x06054b50;

function centralAt(file: Buffer): number {
  for (let at = file.length - 22; at >= 0; at -= 1) {
    if (file.readUInt32LE(at) === END) return file.readUInt32LE(at + 16);
  }
  throw new Error("no end record");
}

describe("zip", () => {
  it("writes and reads back every entry", () => {
    const file = writeZip([entry("a.txt", "hello"), entry("dir/ü.xml", "<x/>"), entry("empty", "")]);
    const out = readZip(file);
    expect(out.get("a.txt")?.toString()).toBe("hello");
    expect(out.get("dir/ü.xml")?.toString()).toBe("<x/>");
    expect(out.get("empty")?.length).toBe(0);
  });

  it("reads only the entries asked for", () => {
    const file = writeZip([entry("a", "1"), entry("b", "2")]);
    expect([...readZip(file, (name) => name === "b").keys()]).toEqual(["b"]);
  });

  it("refuses files that are not zips", () => {
    expect(() => readZip(Buffer.from("not a zip at all, just text"))).toThrow(ZipError);
    expect(() => readZip(Buffer.alloc(5))).toThrow(ZipError);
  });

  it("refuses a file whose content was changed", () => {
    const file = writeZip([entry("a.txt", "hello world hello world")]);
    file[40] = (file[40]! + 1) & 0xff;
    expect(() => readZip(file)).toThrow(ZipError);
  });

  it("refuses a cut-off file", () => {
    const file = writeZip([entry("a.txt", "hello world")]);
    expect(() => readZip(file.subarray(0, file.length - 10))).toThrow(ZipError);
  });

  it("refuses an entry larger than the cap, before unpacking it", () => {
    const big = { name: "big", data: Buffer.alloc(ZIP_LIMITS.entryBytes + 1) };
    expect(() => readZip(writeZip([big]))).toThrow(ZipError);
  });

  it("refuses password protected entries", () => {
    const file = writeZip([entry("a.txt", "hello")]);
    const central = centralAt(file);
    file.writeUInt16LE(file.readUInt16LE(central + 8) | 1, central + 8);
    expect(() => readZip(file)).toThrow(ZipError);
  });
});
