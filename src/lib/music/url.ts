/** The address of a file in the media bucket, or null while no media address is set */
export function mediaUrl(file: string, base: string = process.env.NEXT_PUBLIC_MEDIA_URL ?? ""): string | null {
  const root = base.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//.test(root)) return null;
  return `${root}/${file.replace(/^\/+/, "")}`;
}
