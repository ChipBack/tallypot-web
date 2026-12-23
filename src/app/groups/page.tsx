import type { Metadata } from "next";
import { MyGroupsView } from "@/components/groups/my-groups-view";

export const metadata: Metadata = { title: "My groups" };

export default function MyGroupsPage() {
  return <MyGroupsView />;
}
