import { GroupsScreen } from "@/components/GroupsScreen";

// Screens render client-side behind the login gate (AuthGate), so the server prerender
// never includes them. Opt out of instant-navigation validation to avoid false insights.
export const instant = false;

export default function Page() {
  return <GroupsScreen />;
}
