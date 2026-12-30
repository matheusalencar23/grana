// Predicates used to filter entries

import type { YearMonth } from "./dates.ts";
import type { Entry, EntryType } from "./entries.ts";

export type Filter = (entry: Entry) => boolean;

export function byCategory(category: string): Filter {
  const wanted = category.trim().toLowerCase();
  return (entry) => entry.category.toLowerCase() === wanted;
}

export function byMonth({ month, year }: YearMonth): Filter {
  return (entry) => {
    const date = new Date(entry.createdAt);
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  };
}

export function byEntryType(entryType: EntryType): Filter {
  return (entry) => entry.type === entryType;
}

// Combines several predicates into one. An empty list accepts everything
export function matchesAll(filters: Filter[]): Filter {
  return (entry) => filters.every((matches) => matches(entry));
}
