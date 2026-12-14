import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, type DocSection } from "@/components/legal/doc-page";

export const metadata: Metadata = {
  title: "What is powerscaling?",
  description:
    "Powerscaling explained: how fictional characters are compared, what vs battles and who would win debates rely on, and how NONI ranks them with cited feats.",
  alternates: { canonical: "/powerscaling" },
};

const SECTIONS: DocSection[] = [
  {
    id: "meaning",
    title: "What powerscaling means",
    body: (
      <p>
        Powerscaling is comparing how strong fictional characters are by looking at what they
        have done on the page or on screen. A feat, such as surviving an explosion or crossing
        a distance, is turned into a level, and levels are compared across stories so that
        characters from different series can sit on one scale.
      </p>
    ),
  },
  {
    id: "debates",
    title: "Vs battles and who would win",
    body: (
      <p>
        A vs battle asks who would win if two characters from different works met. The answer
        depends on evidence, so the same question gets different answers when people use
        different feats, or read the same scene differently. That is why a ranking is only as
        good as the proof behind it.
      </p>
    ),
  },
  {
    id: "noni",
    title: "How NONI does it",
    body: (
      <p>
        NONI keeps the evidence in the open. Every character is described by feats, each with a
        primary proof. The community verifies them, and fixed rules turn the verified feats
        into a tier, a score and a place. A matchup compares two power profiles the same way
        every time. Read the details in <Link href="/about">how it works</Link>.
      </p>
    ),
  },
  {
    id: "start",
    title: "Where to start",
    body: (
      <ul>
        <li>
          Browse the <Link href="/">rankings</Link> across anime, comics, games and more.
        </li>
        <li>
          Settle a head to head in <Link href="/matchups">matchups</Link>.
        </li>
        <li>
          Try a battle or a quick guessing round in <Link href="/play">play</Link>.
        </li>
        <li>Open a character and add a feat with proof to improve its profile.</li>
      </ul>
    ),
  },
];

export default function PowerscalingPage() {
  return (
    <DocPage
      eyebrow="Guide"
      title="What is powerscaling?"
      intro="How fictional characters are compared, and how NONI settles the argument with evidence."
      sections={SECTIONS}
      dated={false}
    />
  );
}
