import type { Metadata } from "next";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Quick answers about NONI: how rankings work, Glaze, Plus, accounts, reports and contact.",
};

const ITEMS: Array<{ id: string; q: string; a: string }> = [
  {
    id: "what",
    q: "What is NONI?",
    a: "NONI ranks fictional characters, and a few real public figures, using cited evidence. The community verifies feats and fixed rules turn them into a tier, a rank and matchup verdicts.",
  },
  {
    id: "free",
    q: "Is it free?",
    a: "Yes. Browsing, voting, matchups, playing and battles are free. NONI Plus is an optional paid pass.",
  },
  {
    id: "age",
    q: "Is there an age limit?",
    a: "You must be 18 or older to use NONI.",
  },
  {
    id: "who",
    q: "Who decides the rankings?",
    a: "Nobody by hand. Verified feats set each character's power profile and fixed rules turn it into a rank. Moderators check evidence and every action is logged, but they do not move characters up or down.",
  },
  {
    id: "low",
    q: "Why is my favourite character ranked low?",
    a: "Only verified feats count. Add a feat with a primary proof and ask others to vote on it. A character with no verified feats starts from a baseline.",
  },
  {
    id: "pending",
    q: "Why is my feat still pending?",
    a: "A feat is verified once the community upvotes it enough. A pending feat does not affect any ranking. Clear scenes with a primary proof get verified faster.",
  },
  {
    id: "verdict",
    q: "Can votes change a matchup verdict?",
    a: "No. The verdict comes from the two power profiles. Community votes and arguments sit beside it.",
  },
  {
    id: "glaze",
    q: "What is Glaze? Can I cash it out?",
    a: "Glaze is a game score. It has no cash value and cannot be exchanged for money or sent to another account.",
  },
  {
    id: "stake",
    q: "Can I lose Glaze?",
    a: "Only if you stake it before a battle. Free battles cost nothing to lose. A balance of zero can always be rebuilt with the daily claim and free wins.",
  },
  {
    id: "plus",
    q: "What does NONI Plus give me?",
    a: "Higher daily limits, a welcome bonus of spend-only Glaze, four pinned home rails and up to 100 favourites, a profile accent colour, a small Plus mark beside your name (you can hide it), a mark beside the NONI name and your own banner on your home page. It is a one-off pass for a fixed number of days and does not renew by itself.",
  },
  {
    id: "pay",
    q: "Is paying safe?",
    a: "Payments are handled by Paystack by card or M-PESA. NONI never sees or stores your card or M-PESA details.",
  },
  {
    id: "random",
    q: "Are battles fair?",
    a: "Each fight is a weighted dice roll rolled on our server. The stronger fighter is favoured but upsets happen. Opponents are random.",
  },
  {
    id: "busy",
    q: "I see \"Try again shortly\". What now?",
    a: "The site is busy for a moment. Wait a minute and try again. Nothing you did is lost.",
  },
  {
    id: "report",
    q: "How do I report something?",
    a: "Use the report button on a feat, argument, list or image. Moderators review reports. Copyright owners can write to us; see the content policy.",
  },
  {
    id: "delete",
    q: "How do I delete my account or get my data?",
    a: "Open your profile, press Settings and use the account section. You can download your data first. Deleting removes your Glaze and cannot be undone.",
  },
  {
    id: "install",
    q: "Can I install NONI as an app?",
    a: "Yes. Use the Install button in the footer or your browser's install option.",
  },
  {
    id: "affiliation",
    q: "Is NONI affiliated with the creators of these characters?",
    a: "No. NONI is an independent fan project. Characters, names and art belong to their rights holders.",
  },
  {
    id: "contact",
    q: "How do I contact the NONI team?",
    a: `Write to ${LEGAL.contact}.`,
  },
];

const SECTIONS: DocSection[] = ITEMS.map(({ id, q, a }) => ({
  id,
  title: q,
  body: <p>{a}</p>,
}));

const data = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ITEMS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
      <DocPage
        eyebrow="FAQ"
        title="Quick answers"
        intro="Short answers to what people ask most."
        sections={SECTIONS}
        dated={false}
      />
    </>
  );
}
