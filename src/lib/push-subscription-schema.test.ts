import assert from "node:assert/strict";
import test from "node:test";

import {
  pushEndpointSchema,
  pushSubscriptionSchema,
} from "./push-subscription-schema";

test("accepts supported HTTPS push service endpoints", () => {
  assert.equal(
    pushSubscriptionSchema.safeParse({
      endpoint: "https://fcm.googleapis.com/fcm/send/test",
      keys: { p256dh: "public-key", auth: "auth-key" },
    }).success,
    true,
  );
  assert.equal(
    pushEndpointSchema.safeParse("https://web.push.apple.com/test").success,
    true,
  );
});

test("rejects insecure or arbitrary endpoints", () => {
  assert.equal(
    pushEndpointSchema.safeParse("http://localhost:3000/test").success,
    false,
  );
  assert.equal(
    pushEndpointSchema.safeParse("https://example.com/test").success,
    false,
  );
});
