import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImageUploader } from "@/components/admin/image-uploader";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const metadata: Metadata = {
  title: "Images | NONI",
  robots: { index: false, follow: false },
};

export default async function AdminImagesPage() {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  return (
    <div className="mt-8 space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold">Images</h1>
        <p className="text-muted-foreground mt-2 max-w-prose text-sm">
          Name each file after the character&apos;s code, like CA0001.jpg or CA0001V01.png.
          The code is in the Excel export. Every image needs its credit and a source link.
        </p>
      </header>
      <ImageUploader />
    </div>
  );
}
