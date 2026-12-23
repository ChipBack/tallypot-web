"use client";

import { useCallback, useState } from "react";
import { MEMBERS_PER_PAGE } from "@/lib/collections";
import { getMembers } from "@/lib/groups/read";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { useLoad } from "../use-load";

export function MembersCard({
  groupId,
  memberCount,
  viewer,
}: {
  groupId: number;
  memberCount: number;
  viewer: string | undefined;
}) {
  const [start, setStart] = useState(0);
  const { data: page, error, reload } = useLoad(
    useCallback(
      async () => ({
        start,
        members: await getMembers(groupId, start, memberCount),
      }),
      [groupId, start, memberCount],
    ),
  );
  const loading = page?.start !== start;

  return (
    <Card aria-labelledby="members" className="space-y-5">
      <h2 id="members" className="text-xl font-bold tracking-tight">
        Members <span className="font-normal text-muted">({memberCount})</span>
      </h2>
      {error && (
        <>
          <Notice tone="error">{error}</Notice>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </>
      )}
      {!page && !error && <Notice tone="info">Loading members…</Notice>}
      {memberCount === 0 && (
        <p className="text-muted">
          Nobody yet. An officer needs to add members before anyone can pay.
        </p>
      )}
      {page && page.members.length > 0 && (
        <ol
          start={page.start + 1}
          aria-busy={loading}
          className={`list-decimal space-y-3 pl-8 text-sm marker:text-muted ${loading ? "opacity-60" : ""}`}
        >
          {page.members.map((member) => (
            <li key={member} className="pl-1">
              <Address address={member} viewer={viewer} />
            </li>
          ))}
        </ol>
      )}
      {memberCount > MEMBERS_PER_PAGE && (
        <nav aria-label="Member pages" className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            disabled={start === 0}
            onClick={() => setStart(start - MEMBERS_PER_PAGE)}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            disabled={start + MEMBERS_PER_PAGE >= memberCount}
            onClick={() => setStart(start + MEMBERS_PER_PAGE)}
          >
            Next
          </Button>
        </nav>
      )}
    </Card>
  );
}
