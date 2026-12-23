import type { Metadata } from "next";
import { CreateGroupView } from "@/components/groups/create-group-view";

export const metadata: Metadata = { title: "Create a group" };

export default function CreateGroupPage() {
  return <CreateGroupView />;
}
