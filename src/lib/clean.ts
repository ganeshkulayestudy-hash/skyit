/**
 * Cleans text typed by website visitors before it is stored.
 * - removes control characters and invisible / right-to-left override characters (used to disguise text)
 * - normalises Unicode and trims blank-line floods
 * Output stays plain text; the portal shows it as text only (never as HTML or clickable links).
 */
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤⁦-⁯﻿]/g;

export function cleanText(s: string): string {
  return s.normalize("NFC").replace(/\r\n?/g, "\n").replace(INVISIBLE, "").replace(/\n{3,}/g, "\n\n").trim();
}

export const countLinks = (s: string) => (s.match(/(?:https?:\/\/|www\.)\S+/gi) ?? []).length;
