import type { Metadata } from "next";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { TRACKS } from "@/config/music";

export const metadata: Metadata = {
  title: "Credits",
  description: "Music, icons and other work used on NONI, with their licences and sources.",
};

const SECTIONS: DocSection[] = [
  {
    id: "music",
    title: "Music",
    body:
      TRACKS.length === 0 ? (
        <p>
          NONI Music has no tracks yet. Every track that is added is listed here with its
          licence and a link to where it came from.
        </p>
      ) : (
        <ul>
          {TRACKS.map((track) => (
            <li key={track.id}>
              <strong>{track.title}</strong> by{" "}
              {track.artistUrl ? (
                <a href={track.artistUrl} target="_blank" rel="noopener noreferrer">
                  {track.artist}
                </a>
              ) : (
                track.artist
              )}
              .{" "}
              <a href={track.licenceUrl} target="_blank" rel="noopener noreferrer nofollow">
                {track.licence}
              </a>
              .{" "}
              <a href={track.source} target="_blank" rel="noopener noreferrer nofollow">
                Source
              </a>
              .{track.credit ? ` ${track.credit}` : ""}
            </li>
          ))}
        </ul>
      ),
  },
  {
    id: "icons",
    title: "Icons",
    body: (
      <p>
        The social media logos in the footer come from{" "}
        <a href="https://simpleicons.org" target="_blank" rel="noopener noreferrer">
          Simple Icons
        </a>
        , released under CC0, and belong to their owners. Interface icons come from{" "}
        <a href="https://lucide.dev" target="_blank" rel="noopener noreferrer">
          Lucide
        </a>
        , under the ISC licence.
      </p>
    ),
  },
];

export default function CreditsPage() {
  return (
    <DocPage
      eyebrow="Credits"
      title="Credits"
      intro="Work from other people that NONI uses, and where it came from."
      sections={SECTIONS}
      dated={false}
    />
  );
}
