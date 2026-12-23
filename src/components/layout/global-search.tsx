"use client";

import { Search } from "lucide-react";
import { shownName } from "@/lib/format/handle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Portrait } from "@/components/characters/portrait";
import { TierBadge } from "@/components/characters/tier-badge";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import { ProfileAvatar } from "@/components/profile/banner";
import { PlusTag } from "@/components/profile/plus-tag";
import { useCharacterSearch } from "@/hooks/use-character-search";
import { useIdolSearch } from "@/hooks/use-idol-search";
import { usePeopleSearch } from "@/hooks/use-people-search";
import type { IdolHit } from "@/lib/belief/search";
import { peopleTerm } from "@/lib/people/term";
import { firstMatching, type MatchVia } from "@/lib/search/match";
import { OPEN_SEARCH } from "@/lib/ui/events";
import { entityKey, sharedEntities, versionLabel } from "@/lib/versions/rules";
import { cn } from "@/lib/utils";
import type { CharacterSummary } from "@/types/character";

const ROW = "flex items-center gap-3 p-3";

interface RowProps {
  position: number;
  active: number;
  onHover: (position: number) => void;
  onDone: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t first:border-t-0">
      <p className="eyebrow border-b px-4 py-2">{title}</p>
      <ul className="divide-y">{children}</ul>
    </section>
  );
}

function Note({ text }: { text: string | null }) {
  return text ? (
    <span className="text-muted-foreground block truncate text-xs">{text}</span>
  ) : null;
}

function CharacterItem({
  c,
  labelled,
  note,
  position,
  active,
  onHover,
  onDone,
}: RowProps & { c: CharacterSummary; labelled: boolean; note: string | null }) {
  return (
    <li>
      <Link
        href={`/characters/${c.id}`}
        onClick={onDone}
        onMouseEnter={() => onHover(position)}
        className={cn(ROW, position === active && "bg-muted")}
      >
        <Portrait
          name={c.name}
          src={c.imageUrl}
          sizes="40px"
          className="aspect-2/3 w-9 shrink-0"
        />
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-base font-semibold">{c.name}</span>
          <span className="eyebrow block truncate">
            {c.verse}
            {labelled ? `, ${versionLabel(c.media, c.continuity)}` : ""}
          </span>
          <Note text={note} />
        </span>
        <TierBadge tier={c.tier} />
      </Link>
    </li>
  );
}

function IdolItem({
  idol,
  position,
  active,
  onHover,
  onDone,
}: RowProps & { idol: IdolHit }) {
  return (
    <li>
      <Link
        href={`/idols/${idol.id}`}
        onClick={onDone}
        onMouseEnter={() => onHover(position)}
        className={cn(ROW, position === active && "bg-muted")}
      >
        <Portrait
          name={idol.name}
          src={idol.imageUrl}
          sizes="40px"
          className="aspect-2/3 w-9 shrink-0"
        />
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-base font-semibold">
            {idol.name}
          </span>
          <span className="eyebrow block truncate">{idol.categoryName} / Idols</span>
          <Note text={idol.alias ? `Also known as ${idol.alias}` : null} />
        </span>
        <IdolTierBadge tier={idol.tier} index={idol.tierIndex} />
      </Link>
    </li>
  );
}

function SearchPanel({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const { change, results, list, via, failed } = useCharacterSearch();
  const { people, search } = usePeopleSearch();
  const { idols, find } = useIdolSearch();
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(0);

  const mention = typed.trim().startsWith("@");
  const characters = mention ? [] : list;
  const shared = sharedEntities(characters);
  const kind = (id: string): MatchVia => (results ? via.get(id) : undefined) ?? "name";

  /** Names first, then people, then aliases, then tags */
  const byName = characters.filter((c) => kind(c.id) === "name");
  const byAlias = characters.filter((c) => kind(c.id) === "alias");
  const byTag = characters.filter((c) => kind(c.id) === "tag");
  const idolNames = idols.filter((idol) => idol.alias === undefined);
  const idolAliases = idols.filter((idol) => idol.alias !== undefined);

  const idolsAt = byName.length;
  const peopleAt = idolsAt + idolNames.length;
  const aliasAt = peopleAt + people.length;
  const idolAliasAt = aliasAt + byAlias.length;
  const tagsAt = idolAliasAt + idolAliases.length;

  const targets = [
    ...byName.map((c) => `/characters/${c.id}`),
    ...idolNames.map((i) => `/idols/${i.id}`),
    ...people.map((p) => `/u/${p.handle}`),
    ...byAlias.map((c) => `/characters/${c.id}`),
    ...idolAliases.map((i) => `/idols/${i.id}`),
    ...byTag.map((c) => `/characters/${c.id}`),
  ];

  const noCharacters = !mention && results !== null && results.length === 0;
  const empty =
    people.length === 0 &&
    idols.length === 0 &&
    (mention ? peopleTerm(typed) !== null : noCharacters);

  const labelled = (c: CharacterSummary) =>
    c.entity !== undefined || shared.has(entityKey(c));
  const row = (position: number): RowProps => ({
    position,
    active,
    onHover: setActive,
    onDone,
  });

  function onChange(value: string) {
    setActive(0);
    setTyped(value);
    change(value.trim().startsWith("@") ? "" : value);
    search(value);
    find(mention ? "" : value);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, targets.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      const href = targets[active];
      if (href) {
        event.preventDefault();
        onDone();
        router.push(href);
      }
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="text-muted-foreground size-4 shrink-0" aria-hidden />
        <input
          autoFocus
          value={typed}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={60}
          placeholder="Search characters, idols or @people"
          aria-label="Search characters, idols or people"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          className="placeholder:text-muted-foreground h-14 min-w-0 flex-1 bg-transparent text-base outline-none"
        />
        <button
          type="button"
          onClick={onDone}
          className="eyebrow hover:bg-muted border px-2 py-1"
        >
          Esc
        </button>
      </div>

      {empty ? (
        <p className="text-muted-foreground p-4 text-sm">
          {failed ? "Search is unavailable right now." : "Nothing matches that."}
        </p>
      ) : (
        <div className="max-h-[55svh] overflow-y-auto">
          {byName.length > 0 ? (
            <Section title={results ? "Results" : "Top ranked"}>
              {byName.map((c, index) => (
                <CharacterItem
                  key={c.id}
                  c={c}
                  labelled={labelled(c)}
                  note={null}
                  {...row(index)}
                />
              ))}
            </Section>
          ) : null}

          {idolNames.length > 0 ? (
            <Section title="Idols">
              {idolNames.map((idol, index) => (
                <IdolItem key={idol.id} idol={idol} {...row(idolsAt + index)} />
              ))}
            </Section>
          ) : null}

          {people.length > 0 ? (
            <Section title="People">
              {people.map((person, index) => {
                const position = peopleAt + index;
                return (
                  <li key={person.handle}>
                    <Link
                      href={`/u/${person.handle}`}
                      onClick={onDone}
                      onMouseEnter={() => setActive(position)}
                      className={cn(ROW, position === active && "bg-muted")}
                    >
                      <ProfileAvatar
                        look={person.look}
                        handle={person.handle}
                        className="size-9 p-0.5"
                      />
                      <span className="min-w-0 flex-1 truncate text-base font-medium">
                        {shownName(person.handle)}
                        <PlusTag look={person.look} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </Section>
          ) : null}

          {byAlias.length + idolAliases.length > 0 ? (
            <Section title="Also known as">
              {byAlias.map((c, index) => {
                const alias = firstMatching(c.aliases, typed);
                return (
                  <CharacterItem
                    key={c.id}
                    c={c}
                    labelled={labelled(c)}
                    note={alias ? `Also known as ${alias}` : null}
                    {...row(aliasAt + index)}
                  />
                );
              })}
              {idolAliases.map((idol, index) => (
                <IdolItem key={idol.id} idol={idol} {...row(idolAliasAt + index)} />
              ))}
            </Section>
          ) : null}

          {byTag.length > 0 ? (
            <Section title="Tags">
              {byTag.map((c, index) => {
                const tag = firstMatching(c.tags, typed);
                return (
                  <CharacterItem
                    key={c.id}
                    c={c}
                    labelled={labelled(c)}
                    note={tag ? `Tag: ${tag}` : null}
                    {...row(tagsAt + index)}
                  />
                );
              })}
            </Section>
          ) : null}
        </div>
      )}

      {!results && !mention && typed.trim().length > 0 ? (
        <p className="text-muted-foreground border-t p-3 text-xs">
          Type at least 2 letters to search.
        </p>
      ) : null}
    </div>
  );
}

export function GlobalSearch() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      const shortcut =
        (event.key === "/" && !typing) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
      if (shortcut) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(OPEN_SEARCH, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="text-muted-foreground hover:border-foreground hover:text-foreground hidden h-8 w-48 items-center gap-3 border px-3 text-sm transition-colors sm:flex lg:w-64"
      >
        <Search className="size-4" aria-hidden />
        <span>Search</span>
        <kbd className="eyebrow ml-auto border px-1.5">/</kbd>
      </button>

      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        aria-label="Search"
        className="bg-background text-foreground mx-auto mt-[12svh] mb-auto w-[calc(100%-2rem)] max-w-xl border p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        {open ? <SearchPanel onDone={() => ref.current?.close()} /> : null}
      </dialog>
    </>
  );
}
