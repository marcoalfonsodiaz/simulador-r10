/**
 * iOS Data Detectors turn some of these words into map links.
 * "Sol" is the Madrid metro station; "Calle" starts a street address.
 * A zero-width space keeps the word readable and stops the match.
 */
const DETECTED = /\b(Sol|Calle)\b/g;

export function shield(text: string): string {
  return text.replace(DETECTED, (word) => `${word[0]}\u200b${word.slice(1)}`);
}
