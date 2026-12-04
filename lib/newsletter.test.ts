import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { normalizeEmail } from "./newsletter.ts";

describe("normalizeEmail", () => {
  test("trims and lowercases a plain address", () => {
    assert.equal(normalizeEmail("  Jan.Jansen@Example.NL "), "jan.jansen@example.nl");
  });

  // Each of these would reach an inbox under a different key and bypass the per-address throttle.
  test("rejects anything but a bare address", () => {
    for (const value of ["x<a@b.nl>", "Jan <a@b.nl>", "a@b.nl, c@d.nl", "a@b.nl (comment)", "a@b", "@b.nl", "a@@b.nl", ""]) {
      assert.equal(normalizeEmail(value), null, value);
    }
  });

  test("rejects addresses longer than 254 characters", () => {
    const local = "a".repeat(64);
    assert.equal(normalizeEmail(`${local}@${"b".repeat(187)}.nl`), null);
    assert.equal(normalizeEmail(`${local}@${"b".repeat(186)}.nl`)?.length, 254);
  });

  test("rejects values that are not strings", () => {
    for (const value of [undefined, null, 42, ["a@b.nl"], { email: "a@b.nl" }]) {
      assert.equal(normalizeEmail(value), null);
    }
  });
});
