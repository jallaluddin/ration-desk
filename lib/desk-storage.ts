import { createRationDesk, type Item, type RationDesk } from "./ration-desk";

/**
 * Keeps one desk in the browser so every page (families, stock, distribution)
 * works on the same families, stock and slip numbers.
 */

/** Where the shared desk data is kept in the browser. */
const STORAGE_KEY = "ration-desk-data";

/** One saved ration, including the details the desk screen adds (R21). */
export type SavedDistribution = {
  slip: string;
  cnic: string;
  package: Record<Item, number>;
  date: string;
  time?: string;
  volunteer?: string;
};

/** The saved desk data this module reads and writes. */
export type SavedDeskData = {
  families?: Record<string, unknown>;
  stock?: Record<Item, number>;
  distributions?: SavedDistribution[];
  slipCounters?: Record<string, number>;
};

/** Reads the saved desk data, or undefined when there is none or it is broken. */
function readSavedData(): SavedDeskData | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as SavedDeskData) : undefined;
  } catch {
    // Broken saved data must not stop the desk from opening.
    return undefined;
  }
}

/** Loads the shared desk from the browser, or a new empty desk. */
export function loadDesk(): RationDesk {
  return createRationDesk(readSavedData());
}

/**
 * Saves the desk so the other pages and the next visit continue from it.
 * `latest` adds the time and volunteer to the newest ration, because the
 * protected distribute(cnic, date) has no inputs for them (plan section 5).
 */
export function saveDesk(desk: RationDesk, latest?: { time: string; volunteer: string }): void {
  if (typeof window === "undefined") {
    return;
  }

  const data = desk.getData() as SavedDeskData;
  const earlier = new Map(
    (readSavedData()?.distributions ?? []).map((record) => [record.slip, record])
  );

  // Keep the time and volunteer already saved for earlier slips.
  const distributions = (data.distributions ?? []).map((record) => {
    const savedRecord = earlier.get(record.slip);
    return savedRecord?.time || savedRecord?.volunteer
      ? { ...record, time: savedRecord.time, volunteer: savedRecord.volunteer }
      : record;
  });

  if (latest && distributions.length > 0) {
    const last = distributions.length - 1;
    distributions[last] = { ...distributions[last], ...latest };
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, distributions }));
}
