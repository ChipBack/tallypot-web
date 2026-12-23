import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionView } from "@/components/collection-view";
import { parseCollectionId } from "@/lib/collections";

export const metadata: Metadata = { title: "Collection" };

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = parseCollectionId((await params).id);
  if (id === undefined) notFound();
  return <CollectionView id={id} />;
}
