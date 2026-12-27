import assert from "node:assert/strict";
import test from "node:test";

import { isSessionVersionCurrent } from "@/lib/session-version";

test("keeps pre-migration sessions valid until the version changes", () => {
  assert.equal(isSessionVersionCurrent(undefined, 0), true);
  assert.equal(isSessionVersionCurrent(undefined, 1), false);
});

test("invalidates sessions with an outdated version", () => {
  assert.equal(isSessionVersionCurrent(3, 3), true);
  assert.equal(isSessionVersionCurrent(2, 3), false);
  assert.equal(isSessionVersionCurrent("3", 3), false);
});
