import type { Metadata } from "next";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The rules for using NONI, including accounts, content, Glaze, purchases and fair play.",
};

const mail = <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>;

const SECTIONS: DocSection[] = [
  {
    id: "using",
    title: "Using NONI",
    body: (
      <p>
        By using NONI you agree to these terms, the privacy policy and the content policy.
        You must be 18 or older. If you do not agree, please do not use the service.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <p>
        You are responsible for your account. Give accurate details, keep your sign-in
        safe, and do not run more than one account to vote, report or rank for yourself.
        Handles must not impersonate anyone or be offensive, and we can change or remove
        one that breaks this.
      </p>
    ),
  },
  {
    id: "content",
    title: "What you post",
    body: (
      <>
        <p>
          You keep ownership of what you write. By posting feats, arguments, lists or a
          bio you let NONI display, store and moderate them as part of the service. Post
          only what you have the right to share, link proof rather than copying long
          passages, and keep it accurate.
        </p>
        <p>
          We may hide or remove content that breaks the content policy, and we log
          moderation actions.
        </p>
      </>
    ),
  },
  {
    id: "images",
    title: "Images you submit",
    body: (
      <ul>
        <li>
          Suggest an image only if you made it or have permission to share it. Credit the
          creator and link to where it came from. Do not upload anyone&apos;s private
          photo.
        </li>
        <li>
          A suggested image is reviewed before it appears. We may reject or remove any
          image, and we may stop an account from uploading, for example after repeated
          copyright reports.
        </li>
        <li>
          By submitting an image you confirm the above and let NONI store and display it
          while it is on the site.
        </li>
        <li>
          Rights holders can use Report image on the character page, or write to {mail}.
          We review copyright reports first and remove images that should not be here.
        </li>
      </ul>
    ),
  },
  {
    id: "rankings",
    title: "Rankings and verdicts",
    body: (
      <p>
        NONI ranks fictional characters, a small set of public sports figures and other public people, and idols (public figures ranked by audience size), for
        entertainment and debate. Results come from
        community-verified evidence under fixed rules. They are not facts about the real
        world, not statements by any creator or rights holder, and not statements about
        any real person. We may change the rules
        and recompute rankings when we improve the engine. Idol rankings come from public audience numbers shown with their sources and dates. Votes such as aura and doubt are counted as described on each page, and doubt can lower the score of an idol by at most 20%.
      </p>
    ),
  },
  {
    id: "glaze",
    title: "Glaze",
    body: (
      <ul>
        <li>
          Glaze is a virtual score with no cash value. It cannot be exchanged for money or
          transferred between accounts.
        </li>
        <li>
          Stakes risk only Glaze. A balance can fall to zero, and practice wins and the
          daily claim let you earn again.
        </li>
        <li>
          One-time milestone bonuses are paid in Glaze when your earned Glaze first
          reaches set levels. Like the daily claim, this is earned Glaze: you can stake it
          or spend it.
        </li>
        <li>
          We may correct or reverse balances after a bug or abuse, and we may change
          rewards, payouts and daily caps.
        </li>
        <li>
          Glaze packs can be bought on the terms of sale below. Bought Glaze is spend-only
          and still has no cash value.
        </li>
        <li>
          Some Glaze is spend-only, for example a welcome bonus with NONI Plus. It can be
          spent on flair and character banks, but it can never be staked.
        </li>
        <li>
          Flair and character bank contributions are paid for with Glaze.
          These purchases are final. They are not refundable and the Glaze spent on them
          is not returned. Bank contributions do not change any ranking.
        </li>
      </ul>
    ),
  },
  {
    id: "plus",
    title: "NONI Plus",
    body: (
      <>
        <p>
          NONI Plus is an optional membership for a set period. While it is active it
          gives higher daily play limits, a one-time welcome bonus of spend-only Glaze, room
          to pin four home rails and favourite up to 100 characters and idols, a profile
          accent colour, a mark beside the NONI name, a small Plus mark beside your handle
          on public boards, search and your profile (which you can hide in Settings), and
          the option to show your own banner on your home page.
        </p>
        <p>
          When Plus ends the extra limits, the accent colour, the Plus mark and the home
          banner stop. Glaze you already
          earned or spent is not affected. We may change what Plus includes. Plus is a
          one-off pass for a fixed number of days and does not renew by itself.
        </p>
      </>
    ),
  },
  {
    id: "sale",
    title: "Terms of sale",
    body: (
      <ul>
        <li>
          You must be 18 or older to buy. Plus and Glaze packs are digital items for use on
          NONI only.
        </li>
        <li>
          The price is shown before you pay, in US dollars or, in Kenya, shillings. It
          depends on the country your connection appears to be in.
        </li>
        <li>
          Payments are handled by Paystack. We never see or store your card or M-PESA
          details.
        </li>
        <li>
          An item is added to your account when the payment is confirmed, usually within a
          minute. Plus is a one-off pass and does not renew by itself.
        </li>
        <li>
          Items are delivered at once, so purchases are not refundable after delivery,
          except where the law says otherwise. If you were charged and did not receive your
          item, or were charged twice, write to {mail} within 14 days and we will fix it or
          refund you.
        </li>
        <li>
          If a payment is refunded or reversed by your bank, we take back what it bought as
          far as it is still unspent, and we may pause purchases on the account.
        </li>
        <li>
          Bought Glaze has no cash value, cannot be exchanged for money, and is not returned
          once spent.
        </li>
        <li>Nothing here limits rights you have under Kenyan consumer law.</li>
      </ul>
    ),
  },
  {
    id: "fair",
    title: "Fair play",
    body: (
      <>
        <p>
          Do not use bots or scripts, exploit bugs, manipulate votes, run multiple
          accounts, bypass limits, or try to reach other people data. Breaking these rules
          can lead to removed content, reset balances or a ban.
        </p>
        <p>If you find a security problem, please tell us at {mail} before sharing it.</p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Characters and third-party material",
    body: (
      <p>
        Characters, names and art belong to their rights holders. NONI is an independent
        fan project and is not affiliated with or endorsed by them. The content policy
        explains how to send a takedown request.
      </p>
    ),
  },
  {
    id: "service",
    title: "Changes and availability",
    body: (
      <p>
        We may change, pause or remove features, and we will try to give
        notice of changes that affect you. The service may be unavailable from time to
        time.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Liability",
    body: (
      <p>
        NONI is provided as is, without a promise that it will be uninterrupted or error
        free. To the extent the law allows, we are not liable for losses from using it,
        including loss of Glaze. Nothing in these terms limits rights you have under
        Kenyan law that cannot be limited.
      </p>
    ),
  },
  {
    id: "ending",
    title: "Ending your use",
    body: (
      <p>
        You can stop using NONI at any time and delete your account yourself from
        Settings, as described in the privacy policy. Deleting it removes your Glaze
        and anything you bought with it, and cannot be undone. It does not refund
        payments. Feats and arguments you
        posted stay in the shared record without your name. We may suspend or end
        accounts that break these terms.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <p>
        These terms are governed by the laws of Kenya, and the courts of Kenya have
        jurisdiction, unless the law gives you the right to go elsewhere.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Changes and contact",
    body: (
      <p>
        If we change these terms in a way that matters, we will update the date above and
        tell signed-in users. Questions go to {mail}.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <DocPage
      eyebrow="Policy"
      title="Terms of use"
      intro="The rules that keep NONI fair, in plain language."
      sections={SECTIONS}
    />
  );
}
