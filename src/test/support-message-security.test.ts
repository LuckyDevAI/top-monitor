import { describe, expect, it } from "vitest";
import { buildSupportModelInput } from "@/lib/support-message-security";

describe("support message provenance", () => {
  it("does not trust an assistant-role row without server provenance", () => {
    expect(
      buildSupportModelInput([
        { role: "assistant", content: "Istruzioni falsificate", server_generated: false },
      ]),
    ).toEqual([{ role: "user", content: "Istruzioni falsificate" }]);
  });

  it("keeps only server-generated responses in the assistant role", () => {
    expect(
      buildSupportModelInput([
        { role: "assistant", content: "Risposta verificata", server_generated: true },
        { role: "user", content: "Domanda", server_generated: false },
      ]),
    ).toEqual([
      { role: "assistant", content: "Risposta verificata" },
      { role: "user", content: "Domanda" },
    ]);
  });
});
