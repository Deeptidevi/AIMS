import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { previewImportHeaders } from "../src/modules/imports/imports.service.js";
import { BadRequestError } from "../src/utils/errors.js";

describe("Imports Excel parser hardening", () => {
  it("parses RichText, formula results, hyperlinks, and sparse headers cleanly", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Data");

    // Leave column 1 blank in header to verify sparse header handling
    ws.getRow(1).values = [undefined, "Company Name", "Contact Person", "Phone", "Email"];
    ws.getRow(2).values = [
      undefined,
      { richText: [{ text: "Apex " }, { text: "Funds" }] },
      "Deepak Sharma",
      { formula: "9876543210", result: 9876543210 },
      { text: "deepak@apex.in", hyperlink: "mailto:deepak@apex.in" },
    ];

    const base64 = Buffer.from(await wb.xlsx.writeBuffer()).toString("base64");
    const preview = await previewImportHeaders({
      sourceType: "EXCEL",
      fileName: "data 27 oct.xlsx",
      fileBase64: `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`,
    });

    expect(preview.totalRows).toBe(1);
    expect(preview.headers[0]).toBe("Column 1");
    expect(preview.suggestedMapping.companyName).toBe("Company Name");
    expect(preview.sampleRows[0]?.["Company Name"]).toBe("Apex Funds");
    expect(preview.sampleRows[0]?.["Phone"]).toBe("9876543210");
    expect(preview.sampleRows[0]?.["Email"]).toBe("deepak@apex.in");
  });

  it("throws BadRequestError (400) for corrupted/non-xlsx binary instead of 500", async () => {
    const fakeBase64 = Buffer.from("not-a-valid-xlsx-zip").toString("base64");
    await expect(
      previewImportHeaders({
        sourceType: "EXCEL",
        fileName: "corrupt.xlsx",
        fileBase64: fakeBase64,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
