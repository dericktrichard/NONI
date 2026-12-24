"use client";

import { useState } from "react";
import { ListCard } from "@/components/lists/list-card";
import type { UserList } from "@/lib/data/lists";
import { SHELF, shelf } from "@/lib/profile/shelf";

/** Lists on a profile: the first few lists, and the first few entries of each, with the rest one press away */
export function ProfileLists({ lists, isOwner }: { lists: UserList[]; isOwner: boolean }) {
  const [all, setAll] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const { shown } = shelf(lists, SHELF.lists, all);

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      {shown.map((list) => {
        const full = expanded.has(list.id);
        const cut = shelf(list.items, SHELF.listItems, full);
        return (
          <ListCard
            key={list.id}
            list={{ ...list, items: cut.shown }}
            isOwner={isOwner}
            footer={
              list.items.length > SHELF.listItems ? (
                <div className="border-t p-2">
                  <button
                    type="button"
                    className="btn btn-line btn-sm w-full"
                    aria-expanded={full}
                    onClick={() => toggle(list.id)}
                  >
                    {full ? "Show fewer" : `Show all ${list.items.length}`}
                  </button>
                </div>
              ) : null
            }
          />
        );
      })}
      {lists.length > SHELF.lists ? (
        <button
          type="button"
          className="btn btn-line btn-sm w-full"
          aria-expanded={all}
          onClick={() => setAll((value) => !value)}
        >
          {all ? "Show fewer lists" : `Show all ${lists.length} lists`}
        </button>
      ) : null}
    </div>
  );
}
