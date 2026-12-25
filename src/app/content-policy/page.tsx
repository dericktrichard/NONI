import type { Metadata } from "next";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Content policy",
  description:
    "What may be posted on NONI, how to report content, and how to send a copyright takedown request.",
};

const mail = <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>;

const SECTIONS: DocSection[] = [
  {
    id: "hosted",
    title: "What NONI hosts",
    body: (
      <p>
        Short text from our users (feats, arguments, lists, bios and custom titles), avatars and banners
        that users upload, links to proof, and character images with credits, including
        images readers suggest, which are reviewed before they appear. We link to
        original works rather than copying them.
      </p>
    ),
  },
  {
    id: "feats",
    title: "Standards for feats",
    body: (
      <ul>
        <li>Each feat needs a primary proof: the original medium.</li>
        <li>Secondary references are allowed, up to three, and cannot stand alone.</li>
        <li>
          Describe the scene in your own words. Do not paste long passages from a work.
        </li>
        <li>
          Claims must be accurate. Reports about wrong or misleading feats are reviewed.
        </li>
      </ul>
    ),
  },
  {
    id: "banned",
    title: "What is not allowed",
    body: (
      <ul>
        <li>Harassment, hate or threats aimed at people.</li>
        <li>Sexual content involving minors, or any sexually explicit material.</li>
        <li>Sharing private information about anyone.</li>
        <li>Spam, scams, malware or misleading links.</li>
        <li>Impersonating a person or organisation.</li>
        <li>Anything illegal in Kenya.</li>
      </ul>
    ),
  },
  {
    id: "real",
    title: "Real people",
    body: (
      <ul>
        <li>
          Real-world characters and idols are public figures, such as athletes, singers and creators. They
          must be adults, and we do not add private individuals.
        </li>
        <li>
          Their ranking is an entertainment estimate from public, sourced feats or public audience numbers. It is
          not a statement of fact about the person.
        </li>
        <li>
          Nothing about a person&apos;s private life, health or conduct, and no feat that
          accuses someone of wrongdoing.
        </li>
        <li>
          Photos of real people must be your own or openly licensed, such as CC BY or CC
          BY-SA, with the licence named in the credit and a link to the source. Other
          photos are removed.
        </li>
        <li>
          Doubt on an idol is a count only. There are no comments about the person, and it
          can lower a score by at most 20%.
        </li>
        <li>
          If you are the person, or act for them, and want a page corrected or removed,
          write to {mail}.
        </li>
      </ul>
    ),
  },
  {
    id: "images",
    title: "Profile images",
    body: (
      <>
        <p>
          You can upload an avatar and a banner. Upload only images you have the right to
          use, and keep to the list above: nothing sexual, nothing that harasses or
          targets someone, and no private photos of other people. You choose the crop on
          your own device before the image is saved.
        </p>
        <p>
          Images are not reviewed before they appear, so reports matter. A moderator can
          remove an image and, if needed, stop that account from uploading again. The
          removal is logged like any other moderation action.
        </p>
      </>
    ),
  },
  {
    id: "titles",
    title: "Custom titles",
    body: (
      <>
        <p>
          A custom title is a short line of your own words that shows beside your handle. It
          follows the same rules as everything else here: nothing hateful, sexual or abusive,
          no links, no private information and no pretending to be someone else. A word
          filter blocks obvious cases, and a title can be reported like any other content.
        </p>
        <p>
          A moderator can remove a title and, if needed, stop that account from setting
          another one. The removal is logged. Glaze spent on a removed title is not
          refunded.
        </p>
      </>
    ),
  },
  {
    id: "reporting",
    title: "Reporting and moderation",
    body: (
      <>
        <p>
          Every feat, argument, list, character image, profile image and custom title has a report
          button. Moderators
          review reports and can hide or restore content. Every moderator action is
          logged.
        </p>
        <p>
          If your content is hidden you can reply to the notice or write to {mail}, and a
          different moderator will look again. Deleting your account does not erase
          feats and arguments you posted. They stay, with no link to you, so that
          rankings stay consistent. Write to {mail} if you want one reviewed for removal.
        </p>
      </>
    ),
  },
  {
    id: "takedown",
    title: "Copyright and takedown",
    body: (
      <>
        <p>
          If you own rights in something on NONI and want it removed, send a notice to{" "}
          {mail} with: what the work is, the page address where it appears, your name and
          contact details, a statement that you are the rights holder or act for them, and
          a statement that you believe in good faith that the use is not authorised.
        </p>
        <p>
          We act on valid notices promptly, usually by disabling the content first. We may
          tell the person who posted it, and they can send a response if they believe the
          notice is mistaken. We handle notices in line with Kenyan copyright law.
        </p>
      </>
    ),
  },
  {
    id: "repeat",
    title: "Repeat problems",
    body: (
      <p>
        Accounts that repeatedly post removed content, or that infringe rights after
        notice, may be suspended or closed.
      </p>
    ),
  },
];

export default function ContentPolicyPage() {
  return (
    <DocPage
      eyebrow="Policy"
      title="Content policy"
      intro="What belongs on NONI, how to report something, and how rights holders reach us."
      sections={SECTIONS}
    />
  );
}
