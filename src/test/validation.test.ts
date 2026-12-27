import { describe, it, expect } from "vitest";
import { validatePassword, getPasswordError } from "../utils/validation";

describe("Validation Utils", () => {
  it("validatePassword correctly identifies complex passwords", () => {
    expect(validatePassword("Complex1234!")).toBe(true);
    expect(validatePassword("simple")).toBe(false);
    expect(validatePassword("NoSpecialPass1")).toBe(false);
  });

  it("getPasswordError returns correct messages", () => {
    expect(getPasswordError("short")).toContain("12 caractères");
    expect(getPasswordError("nouppercase1234!")).toContain("majuscule");
    expect(getPasswordError("NODIGITTEST!")).toContain("chiffre");
    expect(getPasswordError("NoSpecialPass1")).toContain("caractère spécial");
    expect(getPasswordError("ValidPass12!")).toBeNull();
  });
});
