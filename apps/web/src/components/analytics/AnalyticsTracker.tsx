"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useUser } from "../../contexts/UserContext";
import { track } from "../../lib/track";

/**
 * Fires a `page_view` behavior event on every App Router navigation. Renders
 * nothing; mount once inside the UserProvider so events carry the user id.
 */
export function AnalyticsTracker(): null {
  const pathname = usePathname();
  const user = useUser();

  useEffect(() => {
    if (!pathname) return;
    track("page_view", { path: pathname }, user.email);
  }, [pathname, user.email]);

  return null;
}
