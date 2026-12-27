import { expect, it } from "vitest";
import { createPrivacyPdf } from "@/lib/privacy-pdf";
import { unavailablePrivacyReport } from "@/lib/hardware-privacy";

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(blob);
  });
}

it("exports an actual PDF without extra hardware fields or fabricated reassuring results", async () => {
  const report = { ...unavailablePrivacyReport("browser"), scannedAt: Date.UTC(2026, 11, 27), serial: "PRIVATE-SERIAL-123" };
  const { blob, filename } = await createPrivacyPdf(report, "it");
  const content = await readBlob(blob);
  expect(blob.type).toBe("application/pdf");
  expect(content.startsWith("%PDF-")).toBe(true);
  expect(filename).toBe("TOP-MONITOR-Privacy-2026-12-27T00-00-00-000Z.pdf");
  expect(content).toContain("Non verificabile");
  expect(content).toContain("Attenzione");
  expect(content).not.toContain("PRIVATE-SERIAL-123");
});