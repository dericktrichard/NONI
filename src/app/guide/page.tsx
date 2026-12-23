import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, type DocSection } from "@/components/legal/doc-page";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Guide",
  description:
    "How to use NONI: find characters, add feats, run matchups, play, battle, earn Glaze and manage your profile.",
};

const SECTIONS: DocSection[] = [
  {
    id: "start",
    title: "Getting started",
    body: (
      <>
        <p>
          Browse characters on the home page and open one to see its power profile and
          feats. Search with the bar at the top, or press / on a keyboard. Idols are public
          figures ranked separately.
        </p>
        <p>
          Sign in with email or Google to vote, give aura, favourite and play for Glaze.
          You must be 18 or older. Email sign-ups need a verified email before voting or
          submitting.
        </p>
      </>
    ),
  },
  {
    id: "feats",
    title: "Feats and evidence",
    body: (
      <ul>
        <li>A feat is a claim tied to a scene, such as surviving an attack.</li>
        <li>
          Open a character and add a feat. Describe the scene in your own words and link at
          least one primary proof: the original manga, episode, game or book.
        </li>
        <li>You can add up to three extra references. They cannot carry a feat alone.</li>
        <li>
          New feats are pending. Vote on pending feats; enough upvotes make one verified.
          You cannot vote on your own feat.
        </li>
        <li>Report a wrong or misleading feat with its report button.</li>
      </ul>
    ),
  },
  {
    id: "matchups",
    title: "Matchups",
    body: (
      <ul>
        <li>
          On Matchups press New matchup, pick two characters and Compare, or press
          Surprise me.
        </li>
        <li>
          The verdict comes from fixed rules. Community votes and arguments never change
          it.
        </li>
        <li>
          Vote for who you think wins, or press Make your case to post an argument that
          cites verified feats. You can edit or delete your own.
        </li>
        <li>Swap sides shows the same matchup the other way round.</li>
      </ul>
    ),
  },
  {
    id: "play",
    title: "Higher or lower",
    body: (
      <p>
        Under Play, open Higher or lower. Daily is one puzzle a day that resets at midnight
        UTC, and you can share your result. Endless keeps going until you miss. Tier and
        score show only after you answer.
      </p>
    ),
  },
  {
    id: "battle",
    title: "Battles and tournaments",
    body: (
      <ul>
        <li>
          Tournament: choose Field, Rivals and your fighter, then Begin the climb. Win every
          round to reach No. 1. You get a few rewarded runs a day.
        </li>
        <li>
          Team battle: choose a size and a stake, fill Your team and the Opponent (Random
          fills a team, Counter builds one that counters the other), then start.
        </li>
        <li>Opponents are random and every fight has a real chance of an upset.</li>
        <li>
          Free battles pay a little Glaze up to a daily limit and cost nothing when you
          lose. A stake pays by the odds and is lost if you lose.
        </li>
      </ul>
    ),
  },
  {
    id: "glaze",
    title: "Glaze and NONI Plus",
    body: (
      <>
        <p>
          Glaze is a game score with no cash value. You earn it by winning, from the daily
          claim and from milestone bonuses. You can spend it on flair and character banks.
        </p>
        <p>
          NONI Plus is an optional pass for a set number of days with higher daily limits,
          a welcome bonus, four pinned home rails, up to 100 favourites, a profile accent
          colour, a Plus mark beside your name and your own banner on your home page. Open
          Settings on your
          profile and press Activate. Payment is by card or M-PESA and it never renews by
          itself.
        </p>
      </>
    ),
  },
  {
    id: "profile",
    title: "Your profile",
    body: (
      <ul>
        <li>Open your profile and press Edit to change your handle, bio and visibility.</li>
        <li>
          For an avatar or banner press Upload your own, move and zoom the image, then
          Save. You can also pick a character portrait or a pattern.
        </li>
        <li>Settings holds flair, lists, leaderboards, NONI Plus and your account.</li>
        <li>A private profile is visible only to you and moderators.</li>
      </ul>
    ),
  },
  {
    id: "boards",
    title: "Leaderboards, idols and aura",
    body: (
      <ul>
        <li>
          The leaderboard has tabs for Glaze, weekly winners, tournament champions, fans,
          richest characters, aura, idols and public lists.
        </li>
        <li>You can switch the boards off for your profile in Settings.</li>
        <li>
          Aura is how much presence a character has, voted from 0 to 10. It never changes
          a ranking.
        </li>
        <li>Idols are ranked by audience. You can favourite an idol or doubt it.</li>
      </ul>
    ),
  },
  {
    id: "help",
    title: "Reports, your data and help",
    body: (
      <>
        <p>
          Feats, arguments, lists and images each have a report button. Moderators review
          reports. To remove your account and download your data, open Settings on your
          profile and use the account section.
        </p>
        <p>
          Read the <Link href="/faq">FAQ</Link> for quick answers, or write to{" "}
          <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>.
        </p>
      </>
    ),
  },
];

export default function GuidePage() {
  return (
    <DocPage
      eyebrow="Guide"
      title="How to use NONI"
      intro="Straight answers on where to go and what to press."
      sections={SECTIONS}
      dated={false}
    />
  );
}
