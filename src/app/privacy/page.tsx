import type { Metadata } from "next";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What NONI collects, why, who can see it, and how to use your rights under the Kenya Data Protection Act.",
};

const mail = <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>;

const SECTIONS: DocSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <p>
        {LEGAL.operator} runs NONI and decides how your personal data is used, which makes
        it the data controller under the Kenya Data Protection Act, 2019. For anything in
        this policy, contact {mail}.
      </p>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <ul>
        <li>
          Account: your email address and how you sign in (Google, or email and password).
          Sign-in is handled by Google Firebase Authentication.
        </li>
        <li>
          Profile: the handle and short bio you choose, your avatar and banner, your
          favourites and lists, your custom title if you buy one, and, with NONI Plus, your
          accent colour and whether the Plus mark is shown.
        </li>
        <li>
          Contributions: feats and the proof links you submit, votes, arguments, reports
          and images you suggest, with the credit and source link you give, and the aura points and idol doubts you give.
        </li>
        <li>
          Play: your Glaze balance and history, battle results, fan points, titles, and
          whether you appear on leaderboards.
        </li>
        <li>
          Music and alerts: with NONI Plus, how many music slots you unlocked. The songs you
          add to My songs stay on your device and are never uploaded to NONI. If you turn on
          alerts, the push address and keys your browser gives for that device (up to 5
          devices), used only to send you alerts.
        </li>
        <li>
          Technical: your IP address, used briefly to limit abuse, a session cookie that
          keeps you signed in, and, while you sign in with Google, a short-lived marker in
          your browser tab so the sign-in can finish.
        </li>
      </ul>
    ),
  },
  {
    id: "why",
    title: "Why we use it",
    body: (
      <ul>
        <li>
          To run your account and the features you use. This is needed to provide the
          service.
        </li>
        <li>
          To keep NONI safe and fair, for example to stop spam, vote manipulation and
          abuse. This is our legitimate interest.
        </li>
        <li>
          To show you on leaderboards and fan lists. Public profiles are on them by
          default, and you can switch this off at any time. Private profiles are never
          shown.
        </li>
      </ul>
    ),
  },
  {
    id: "public",
    title: "What other people can see",
    body: (
      <>
        <p>
          Public: your handle, bio, avatar and banner, custom title, favourites, public lists, and the
          feats and arguments you post. Leaderboard rows and fan badges are public for public
          profiles that have not switched them off. While NONI Plus is active, a small mark
          beside your handle shows it, and your accent colour shows on your profile. You
          can hide the mark in Settings.
        </p>
        <p>Never public: your email address, your account identifier, and which aura points or doubts you gave. Only totals are shown.</p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p>
          We do not sell your data and we do not run advertising. We use a small set of
          providers who process data for us:
        </p>
        <ul>
          <li>
            Google (Firebase Authentication and Firestore) to sign you in and store the
            data above.
          </li>
          <li>
            Cloudflare to run our domain name and to store and deliver images and music
            files.
          </li>
          <li>
            Paystack to take payments. Card and M-PESA details go to Paystack and not to us.
            We keep a record of each order, with the item, amount and reference, as an
            accounting record.
          </li>
          <li>
            If you turn on alerts, the push service of your browser (Google, Mozilla, Apple or
            Microsoft) delivers them. The messages are encrypted.
          </li>
          <li>Our hosting provider to serve the site.</li>
        </ul>
        <p>
          We may also disclose data when the law requires it. At the time of writing we
          use no third-party analytics.
        </p>
      </>
    ),
  },
  {
    id: "figures",
    title: "Public figures",
    body: (
      <p>
        NONI shows information about public figures, such as athletes, singers and creators,
        taken from public sources, with the source and date shown. If you are one of them and
        want a page corrected or removed, write to {mail}.
      </p>
    ),
  },
  {
    id: "transfers",
    title: "Data outside Kenya",
    body: (
      <p>
        Our providers may process data on servers outside Kenya. When that happens we rely
        on the safeguards the Data Protection Act requires for transfers out of the
        country.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and storage",
    body: (
      <p>
        We use one essential session cookie that keeps you signed in, and your browser
        stores your light or dark theme choice. While you sign in with Google, your
        browser tab also keeps a short-lived marker so the sign-in can finish, and it is
        removed straight after. We also keep a small copy of your handle and avatar in
        your browser so your account shows quickly, and it is cleared when you sign out.
        Your browser also remembers the profile tab you opened last and your music
        settings, and keeps any songs you add to My songs on your device. We do not use
        advertising or tracking cookies.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <>
        <p>
          We keep your data while your account exists. You can delete your account
          yourself from Settings on your profile: type DELETE to confirm, after signing
          in within the last 30 minutes. We then remove your profile, handle, lists,
          favourites, Glaze history, fan points, bank contributions, aura votes, doubts, image suggestions and
          reports, alert devices, title reports, and sign-in, and your aura points and doubts are taken back out of the totals. You can
          also ask us by email.
        </p>
        <p>
          Feats, arguments and votes you added to the shared record stay, but they are
          no longer linked to any profile: they show only a pseudonym, because rankings
          depend on them. We keep a moderation log entry that
          records an account was deleted, without identifying it. Moderation records of
          decisions about images may keep an internal account identifier, which no longer
          points to anyone. We may also keep limited records where the law requires or to
          protect against abuse.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>
          You can ask to see the data we hold about you, correct it, delete it, restrict
          or object to how we use it, receive a copy, and withdraw consent you gave. You
          can download a copy of your data and delete your account yourself in Settings.
          For anything else, email{" "}
          {mail} and we will respond promptly and within the time the law requires.
        </p>
        <p>
          You can also complain to the Office of the Data Protection Commissioner in
          Kenya.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect accounts with server-side session cookies, we restrict who can write to
        our database, and we use encrypted connections. No system is perfectly secure. If
        a breach affects you we will tell you and the Data Protection Commissioner as the
        law requires.
      </p>
    ),
  },
  {
    id: "children",
    title: "Age",
    body: (
      <p>
        NONI is for people aged 18 and over. We do not knowingly collect data from anyone
        younger, and we will delete it if we learn we have.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        If we change this policy in a way that matters, we will update the date above and
        tell signed-in users before it takes effect.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <DocPage
      eyebrow="Policy"
      title="Privacy"
      intro="What we collect, why, who can see it, and how you stay in control."
      sections={SECTIONS}
    />
  );
}
