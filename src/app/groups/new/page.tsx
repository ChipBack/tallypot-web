import type { Metadata } from "next";
import { CreateGroupView } from "@/components/groups/create-group-view";

export const metadata: Metadata = { title: "New group" };

export default function Page() {
  return <CreateGroupView />;
}
