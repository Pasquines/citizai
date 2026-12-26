import { locationJurisdiction } from "./legislation";

// Orders the news sources for a reader's place: Pasquines first, then the
// newsrooms from their place, then national ones, then everywhere else
// grouped by place. Places come from the Sources sheet's jurisdiction column.

export const PINNED_SOURCE_ID = "pasquines";

type Source = { id: string; name: string; jurisdiction?: string };

export type SourceGroups<T extends Source> = {
  pinned: T[];
  local: T[];
  national: T[];
  /** Everywhere else, one entry per place in sheet order. */
  elsewhere: Array<{ place: string; sources: T[] }>;
  /** The reader's place as the sheet names it, when any source matches it. */
  place: string | null;
};

export function groupSourcesForPlace<T extends Source>(sources: T[], location: string | null | undefined): SourceGroups<T> {
  const home = locationJurisdiction(location ?? "");
  const groups: SourceGroups<T> = { pinned: [], local: [], national: [], elsewhere: [], place: null };
  const byPlace = new Map<string, T[]>();
  for (const source of sources) {
    if (source.id === PINNED_SOURCE_ID) { groups.pinned.push(source); continue; }
    const code = locationJurisdiction(source.jurisdiction ?? "");
    if (!code) { groups.national.push(source); continue; }
    if (code === home) { groups.local.push(source); groups.place ??= source.jurisdiction!.trim(); continue; }
    const place = source.jurisdiction!.trim();
    byPlace.set(place, [...(byPlace.get(place) ?? []), source]);
  }
  groups.elsewhere = [...byPlace].map(([place, list]) => ({ place, sources: list }));
  return groups;
}
