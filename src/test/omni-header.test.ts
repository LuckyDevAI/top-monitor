import { describe, expect, it } from "vitest";
import { normalizeOmniTheme, resolveLocale, contentLanguage, directionFor, orderedLanguages, OMNI_THEMES } from "../lib/omni-header";
import { accountDeletionSchema } from "../lib/account-security";

describe("OMNI preferences", () => {
 it("uses the system language on first run", () => expect(resolveLocale(undefined, "fr-FR")).toBe("fr"));
 it("preserves an explicit language", () => expect(resolveLocale("it", "fr-FR")).toBe("it"));
 it("places system first without losing languages", () => { const list = orderedLanguages("it-IT"); expect(list[0]?.[0]).toBe("it"); expect(new Set(list.map(([code]) => code)).size).toBe(50); });
 it("does not disguise English fallback as translation", () => expect(contentLanguage("fr")).toBe("en"));
 it("uses RTL for Arabic and LTR for Italian", () => { expect(directionFor("ar")).toBe("rtl"); expect(directionFor("it")).toBe("ltr"); });
 it("offers only the dark/light switch and falls back to dark", () => {
  expect(OMNI_THEMES.map(([id]) => id)).toEqual(["light", "dark"]);
  expect(normalizeOmniTheme("light")).toBe("light");
  expect(normalizeOmniTheme("dark")).toBe("dark");
  expect(normalizeOmniTheme("platis-gialos")).toBe("dark");
  expect(normalizeOmniTheme(undefined)).toBe("dark");
 });
});
describe("account deletion confirmation", () => {
 it("requires explicit acknowledgement", () => expect(accountDeletionSchema.safeParse({ accepted: false, confirmation: "ELIMINA", password: "password" }).success).toBe(false));
 it("requires exact confirmation", () => expect(accountDeletionSchema.safeParse({ accepted: true, confirmation: "elimina", password: "password" }).success).toBe(false));
 it("requires password", () => expect(accountDeletionSchema.safeParse({ accepted: true, confirmation: "ELIMINA", password: "" }).success).toBe(false));
 it("accepts complete confirmation", () => expect(accountDeletionSchema.safeParse({ accepted: true, confirmation: "ELIMINA", password: "password" }).success).toBe(true));
});

import { passwordChangeSchema } from "../lib/account-security";
it("requires current password to change it", () => expect(passwordChangeSchema.safeParse({ currentPassword: "", newPassword: "newpassword" }).success).toBe(false));
it("rejects a short new password", () => expect(passwordChangeSchema.safeParse({ currentPassword: "password", newPassword: "short" }).success).toBe(false));
