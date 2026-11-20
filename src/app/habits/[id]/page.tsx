import { Suspense } from "react";
import { HabitDetail } from "@/components/HabitDetail";
import { Spinner } from "@/components/ui";

// Screens render client-side behind the login gate (AuthGate), so the server prerender
// never includes them. Opt out of instant-navigation validation to avoid false insights.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <HabitDetail />
    </Suspense>
  );
}
