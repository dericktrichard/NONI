"use client";

import { FavouriteGrid } from "@/components/profile/favourite-grid";
import { MusicLibrary } from "@/components/profile/music-library";
import { OwnFeats } from "@/components/profile/own-feats";
import { ProfileLists } from "@/components/profile/profile-lists";
import { Badges } from "@/components/standing/badges";
import { TRACKS } from "@/config/music";
import { usePlus } from "@/hooks/use-plus";
import { useStoredTab } from "@/hooks/use-stored-tab";
import type { OwnFeat } from "@/lib/data/activity";
import type { FavouriteCard } from "@/lib/data/favourites";
import type { UserList } from "@/lib/data/lists";
import { pickTab } from "@/lib/profile/tabs";
import type { Badge } from "@/lib/standing/types";
import { cn } from "@/lib/utils";

interface ProfileTabsProps {
  handle: string;
  isOwner: boolean;
  onBoards: boolean;
  favourites: FavouriteCard[];
  favouriteTotal: number;
  lists: UserList[];
  badges: Badge[];
  /** Only the owner's own feats, empty for everyone else */
  feats: OwnFeat[];
  /** The "make a list" button, shown in the empty state for the owner */
  newList: React.ReactNode;
}

const EMPTY = "text-muted-foreground border p-4 text-sm";

/** Everything a profile holds, one tab at a time. The last tab opened is remembered. */
export function ProfileTabs({
  handle,
  isOwner,
  onBoards,
  favourites,
  favouriteTotal,
  lists,
  badges,
  feats,
  newList,
}: ProfileTabsProps) {
  const [stored, store] = useStoredTab();
  const plus = usePlus();

  const tabs = [
    { id: "favourites", label: "Favourites", count: favouriteTotal },
    { id: "lists", label: "Lists", count: lists.length },
    ...(isOwner || badges.length > 0
      ? [{ id: "badges", label: "Badges", count: badges.length }]
      : []),
    ...(isOwner ? [{ id: "feats", label: "Feats", count: feats.length }] : []),
    ...(isOwner && plus ? [{ id: "music", label: "Music", count: TRACKS.length }] : []),
  ];
  const tab = pickTab(
    stored,
    tabs.map((item) => item.id),
    "favourites",
  );

  function move(event: React.KeyboardEvent, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length]!;
    store(next.id);
    document.getElementById(`profile-tab-${next.id}`)?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Profile"
        className="no-scrollbar flex overflow-x-auto border-b"
      >
        {tabs.map((item, index) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              id={`profile-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="profile-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => store(item.id)}
              onKeyDown={(event) => move(event, index)}
              className={cn(
                "eyebrow relative flex shrink-0 items-center gap-1.5 px-4 py-3 transition-colors",
                active ? "text-foreground" : "hover:text-foreground",
              )}
            >
              {item.label}
              <span className="tabular opacity-70">{item.count}</span>
              {active ? (
                <span className="bg-accent absolute inset-x-3 bottom-0 h-0.5" aria-hidden />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id="profile-panel"
        role="tabpanel"
        aria-labelledby={`profile-tab-${tab}`}
        className="pt-5"
      >
        {tab === "favourites" ? (
          favourites.length === 0 ? (
            <p className={EMPTY}>
              {isOwner ? "No favourites yet. Tap Favourite on any character." : "No favourites yet."}
            </p>
          ) : (
            <FavouriteGrid items={favourites} total={favouriteTotal} handle={handle} />
          )
        ) : null}

        {tab === "lists" ? (
          lists.length === 0 ? (
            <div className={EMPTY}>
              {isOwner ? (
                <>
                  <p>No lists yet.</p>
                  <div className="mt-3">{newList}</div>
                </>
              ) : (
                "No public lists yet."
              )}
            </div>
          ) : (
            <ProfileLists lists={lists} isOwner={isOwner} />
          )
        ) : null}

        {tab === "badges" ? (
          <Badges badges={badges} isOwner={isOwner} onBoards={onBoards} />
        ) : null}

        {tab === "feats" && isOwner ? <OwnFeats feats={feats} /> : null}

        {tab === "music" && isOwner && plus ? <MusicLibrary /> : null}
      </div>
    </div>
  );
}
