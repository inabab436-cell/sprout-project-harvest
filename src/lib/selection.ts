/** Rules for choosing artists: at least one, at most MAX_ARTISTS. The first one chosen is the favorite. */
export const MAX_ARTISTS = 3;
export const MAX_EXTRAS = MAX_ARTISTS - 1;

export type Selection = {
  favorite: string | null;
  extras: string[];
};

export const EMPTY_SELECTION: Selection = { favorite: null, extras: [] };

/** Tapping an artist picks her, tapping again drops her; the next one in line becomes the favorite. */
export function toggleArtist(sel: Selection, id: string): Selection {
  if (sel.favorite === null) return { favorite: id, extras: [] };
  if (sel.favorite === id) {
    const [next, ...rest] = sel.extras;
    return { favorite: next ?? null, extras: rest };
  }
  if (sel.extras.includes(id)) {
    return { ...sel, extras: sel.extras.filter((e) => e !== id) };
  }
  if (sel.extras.length >= MAX_EXTRAS) return sel;
  return { ...sel, extras: [...sel.extras, id] };
}

/** A choice saved under older rules is cut down to the current limit. */
export function clampSelection(sel: Selection): Selection {
  const extras = sel.extras.filter((e) => e !== sel.favorite).slice(0, MAX_EXTRAS);
  return sel.favorite === null ? EMPTY_SELECTION : { favorite: sel.favorite, extras };
}

export function chosenCount(sel: Selection): number {
  return sel.favorite === null ? 0 : 1 + sel.extras.length;
}

export function canStart(sel: Selection): boolean {
  return sel.favorite !== null;
}
