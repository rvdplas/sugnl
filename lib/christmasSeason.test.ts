import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isChristmasSeason } from "./christmasSeason.ts";

describe("isChristmasSeason", () => {
  test("starts on December 7 in Amsterdam, while UTC is still on December 6", () => {
    assert.equal(isChristmasSeason(new Date("2026-12-06T22:59:00Z")), false);
    assert.equal(isChristmasSeason(new Date("2026-12-06T23:00:00Z")), true);
  });

  test("leaves Sinterklaas alone", () => {
    assert.equal(isChristmasSeason(new Date("2026-12-05T18:00:00Z")), false);
  });

  test("lasts through December 26 and ends when the 27th starts in Amsterdam", () => {
    assert.equal(isChristmasSeason(new Date("2026-12-26T22:59:00Z")), true);
    assert.equal(isChristmasSeason(new Date("2026-12-26T23:00:00Z")), false);
  });

  test("is off the rest of the year", () => {
    assert.equal(isChristmasSeason(new Date("2026-07-15T12:00:00Z")), false);
  });
});
