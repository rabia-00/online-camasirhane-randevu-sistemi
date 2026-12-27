import assert from "node:assert/strict";
import test from "node:test";

import {
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  registrationSchema,
} from "@/lib/auth-schemas";

const validRegistration = {
  fullName: "Test User",
  email: "test@example.com",
  password: "pass",
  blockNumber: "A",
  apartmentNumber: "1",
};

test("registration accepts a four-character password", () => {
  assert.equal(registrationSchema.safeParse(validRegistration).success, true);
});

test("registration rejects passwords shorter than four characters", () => {
  const result = registrationSchema.safeParse({
    ...validRegistration,
    password: "abc",
  });

  assert.equal(result.success, false);
});

test("login accepts email and password without address fields", () => {
  const result = loginSchema.safeParse({
    email: "admin@example.com",
    password: "pass",
  });

  assert.equal(result.success, true);
});

test("password reset validates email, password length, and confirmation", () => {
  assert.equal(
    passwordResetRequestSchema.safeParse({ email: "test@example.com" }).success,
    true,
  );
  assert.equal(
    passwordResetSchema.safeParse({
      token: "reset-token",
      password: "pass",
      confirmPassword: "pass",
    }).success,
    true,
  );
  assert.equal(
    passwordResetSchema.safeParse({
      token: "reset-token",
      password: "pass",
      confirmPassword: "different",
    }).success,
    false,
  );
  assert.equal(
    passwordResetSchema.safeParse({
      token: "reset-token",
      password: "abc",
      confirmPassword: "abc",
    }).success,
    false,
  );
});
