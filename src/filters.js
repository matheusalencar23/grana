// Predicates used to filter entries

export function byCategory(category) {
  const wanted = category.trim().toLowerCase();
  return (entry) => entry.category.toLowerCase() === wanted;
}

export function byMonth({ month, year }) {
  return (entry) => {
    const date = new Date(entry.createdAt);
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  }
}

export function byEntryType(entryType) {
  const wanted = entryType.trim().toLowerCase();
  return (entry) => entry.type.toLowerCase() === wanted;
}

// Combines several predicates into one. An empty list accepts everything
export function matchesAll(filters) {
  return (entry) => filters.every((matches) => matches(entry));
}