"use client";

import { useEffect, useState } from "react";
import { createRationDesk, type RationDesk } from "@/lib/ration-desk";
import { loadDesk, saveDesk } from "@/lib/desk-storage";

/**
 * The desk shared by every page through localStorage.
 *
 * It starts as an empty desk so the server render and the first client render
 * match, then loads the saved desk after mount.
 */
export function useDesk(): {
  desk: RationDesk;
  ready: boolean;
  save: (latest?: { time: string; volunteer: string }) => void;
} {
  const [desk, setDesk] = useState<RationDesk>(() => createRationDesk());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDesk(loadDesk());
    setReady(true);
  }, []);

  function save(latest?: { time: string; volunteer: string }): void {
    saveDesk(desk, latest);
  }

  return { desk, ready, save };
}
