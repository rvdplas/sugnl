import { getDutchDate } from "./eventDate.ts";

/**
 * December 7 through 26 in the Netherlands: it starts once Sinterklaas (December 5 and 6) is over, and
 * stays up through Boxing Day (tweede kerstdag).
 */
export function isChristmasSeason(now: Date = new Date()): boolean {
  const monthDay = getDutchDate(now).slice(5);
  return monthDay >= "12-07" && monthDay <= "12-26";
}
