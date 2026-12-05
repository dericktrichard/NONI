import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";

/** An .xlsx file is a zip. This reads and writes the small subset of zip that spreadsheets use, with no dependencies. */
export class ZipError extends Error {}

export interface ZipEntry {
  name: string;
  data: Buffer;
}

/** Caps that stop a hostile file from using up memory */
export const ZIP_LIMITS = { entries: 100, entryBytes: 20_000_000, totalBytes: 50_000_000 } as const;

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
/** A fixed date keeps the output the same every time */
const DOS_DATE = ((2024 - 1980) << 9) | (1 << 5) | 1;
const UTF8_NAMES = 0x0800;

export function writeZip(entries: readonly ZipEntry[]): Buffer {
  const body: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const packed = deflateRawSync(data);
    const sum = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(LOCAL, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(UTF8_NAMES, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    body.push(local, nameBytes, packed);

    const head = Buffer.alloc(46);
    head.writeUInt32LE(CENTRAL, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(UTF8_NAMES, 8);
    head.writeUInt16LE(8, 10);
    head.writeUInt16LE(DOS_DATE, 14);
    head.writeUInt32LE(sum, 16);
    head.writeUInt32LE(packed.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(nameBytes.length, 28);
    head.writeUInt32LE(offset, 42);
    directory.push(head, nameBytes);

    offset += local.length + nameBytes.length + packed.length;
  }

  const dir = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(END, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...body, dir, end]);
}

function findEnd(file: Buffer): number {
  const lowest = Math.max(0, file.length - 22 - 0xffff);
  for (let at = file.length - 22; at >= lowest; at -= 1) {
    if (file.readUInt32LE(at) === END) return at;
  }
  throw new ZipError("This is not a spreadsheet file.");
}

/** Reads the entries accepted by `wanted`. Sizes, checksums and the total are all checked. */
export function readZip(
  file: Buffer,
  wanted: (name: string) => boolean = () => true,
): Map<string, Buffer> {
  if (file.length < 22) throw new ZipError("This is not a spreadsheet file.");
  const end = findEnd(file);
  const count = file.readUInt16LE(end + 10);
  const dirSize = file.readUInt32LE(end + 12);
  const dirOffset = file.readUInt32LE(end + 16);
  if (count > ZIP_LIMITS.entries || dirOffset + dirSize > end)
    throw new ZipError("The file is too large or damaged.");

  const out = new Map<string, Buffer>();
  let total = 0;
  let at = dirOffset;

  for (let i = 0; i < count; i += 1) {
    if (at + 46 > end || file.readUInt32LE(at) !== CENTRAL)
      throw new ZipError("The file is damaged.");
    const flags = file.readUInt16LE(at + 8);
    const method = file.readUInt16LE(at + 10);
    const sum = file.readUInt32LE(at + 16);
    const packedSize = file.readUInt32LE(at + 20);
    const size = file.readUInt32LE(at + 24);
    const nameLength = file.readUInt16LE(at + 28);
    const skip = file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
    const local = file.readUInt32LE(at + 42);
    const name = file.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + skip;

    if (!wanted(name)) continue;
    if (flags & 1) throw new ZipError("Password protected files cannot be read.");
    if (method !== 0 && method !== 8) throw new ZipError("The file is damaged.");
    total += size;
    if (size > ZIP_LIMITS.entryBytes || total > ZIP_LIMITS.totalBytes)
      throw new ZipError("The file is too large.");
    if (local + 30 > file.length || file.readUInt32LE(local) !== LOCAL)
      throw new ZipError("The file is damaged.");

    const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
    if (start + packedSize > file.length) throw new ZipError("The file is damaged.");
    const packed = file.subarray(start, start + packedSize);

    let data: Buffer;
    try {
      data =
        method === 0 ? packed : inflateRawSync(packed, { maxOutputLength: Math.max(size, 1) });
    } catch {
      throw new ZipError("The file is damaged.");
    }
    if (data.length !== size || crc32(data) !== sum) throw new ZipError("The file is damaged.");
    out.set(name, data);
  }
  return out;
}
