import ahlam from "@/assets/artists/ahlam.webp";
import angham from "@/assets/artists/angham.webp";
import nancy from "@/assets/artists/nancy.webp";
import nadine from "@/assets/artists/nadine.webp";
import carole from "@/assets/artists/carole.webp";
import najwa from "@/assets/artists/najwa.webp";
import sherine from "@/assets/artists/sherine.webp";
import cyrine from "@/assets/artists/cyrine.webp";
import haifa from "@/assets/artists/haifa.webp";
import elissa from "@/assets/artists/elissa.webp";
import nawal from "@/assets/artists/nawal.webp";
import assala from "@/assets/artists/assala.webp";

/**
 * Portraits by artist id; an artist without one falls back to her letter monogram.
 * Each is a square image file kept in the code under src/assets/artists/, by the owner's choice.
 */
const PHOTOS: Readonly<Record<string, string>> = {
  ahlam,
  angham,
  nancy,
  nadine,
  carole,
  najwa,
  sherine,
  cyrine,
  haifa,
  elissa,
  nawal,
  assala,
};

export function artistPhoto(id: string): string | undefined {
  return PHOTOS[id];
}
