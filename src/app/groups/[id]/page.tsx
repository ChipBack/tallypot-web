import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupView } from "@/components/groups/group-view";
import { parseGroupId } from "@/lib/groups/read";

export const metadata: Metadata = { title: "Group" };

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = parseGroupId((await params).id);
  if (id === undefined) notFound();
  return <GroupView id={id} />;
}
