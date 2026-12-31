import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  DEVICE_TOKEN_KEY,
  getDeviceToken,
  setDeviceToken,
  withDeviceToken,
  saveDeviceTokenFrom,
} from "../utils/deviceToken";
import { installMemoryStorage } from "./memoryStorage";

describe("deviceToken helper", () => {
  beforeEach(() => {
    installMemoryStorage();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("uses the aegis_device_token key", () => {
    expect(DEVICE_TOKEN_KEY).toBe("aegis_device_token");
  });

  it("returns null when nothing is stored", () => {
    expect(getDeviceToken()).toBeNull();
  });

  it("stores and reads back the token", () => {
    setDeviceToken("aegis_dev_abc");
    expect(localStorage.getItem("aegis_device_token")).toBe("aegis_dev_abc");
    expect(getDeviceToken()).toBe("aegis_dev_abc");
  });

  it("treats an empty stored value as no token", () => {
    localStorage.setItem("aegis_device_token", "");
    expect(getDeviceToken()).toBeNull();
  });

  it("tolerates blocked storage on read and write", () => {
    vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(getDeviceToken()).toBeNull();
    expect(() => setDeviceToken("x")).not.toThrow();
  });

  it("withDeviceToken omits the field when there is no token", () => {
    expect(withDeviceToken({ email: "a" })).toEqual({ email: "a" });
    expect("device_token" in withDeviceToken({ email: "a" })).toBe(false);
  });

  it("withDeviceToken adds the stored token", () => {
    setDeviceToken("t1");
    expect(withDeviceToken({ email: "a" })).toEqual({
      email: "a",
      device_token: "t1",
    });
  });

  it("saveDeviceTokenFrom saves a non-empty string only", () => {
    setDeviceToken("old");
    saveDeviceTokenFrom({ device_token: "" });
    saveDeviceTokenFrom({ device_token: 42 });
    saveDeviceTokenFrom({});
    saveDeviceTokenFrom(null);
    saveDeviceTokenFrom(undefined);
    expect(getDeviceToken()).toBe("old");
    saveDeviceTokenFrom({ device_token: "new" });
    expect(getDeviceToken()).toBe("new");
  });
});
