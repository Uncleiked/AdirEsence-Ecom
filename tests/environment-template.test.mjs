import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseEnv } from "node:util";

test("the checked-in environment template contains no private API keys or tokens", () => {
  const text = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  const template = parseEnv(text);
  const privateKeys = Object.keys(template).filter(
    (key) =>
      !key.startsWith("NEXT_PUBLIC_") &&
      /(?:SECRET|TOKEN|KEY|PRIVATE|PASSWORD)/.test(key),
  );
  assert.ok(privateKeys.includes("TERMINAL_SECRET_KEY"));
  for (const name of privateKeys) {
    // Check the boolean so a failure cannot print the credential into CI logs.
    assert.ok(!template[name], `Keep ${name} blank in .env.example`);
  }
});
