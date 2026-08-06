import { customAlphabet } from "nanoid";

// Unambiguous alphabet (no 0/O/1/I/l) — session slugs get read aloud and typed by hand.
const slugAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const generateSlug = customAlphabet(slugAlphabet, 6);
const generateToken = customAlphabet(
  "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ",
  32
);

/** Short, shareable session code, e.g. "7K4QXM". */
export function createSlug() {
  return generateSlug();
}

/** Opaque secret for organizer-only actions or editing a submitted order. */
export function createToken() {
  return generateToken();
}
