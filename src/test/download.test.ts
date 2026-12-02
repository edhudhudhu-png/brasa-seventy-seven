import { describe, expect, it } from "vitest";

import { photoFilename } from "@/lib/download";

describe("photoFilename", () => {
  it("keeps the product name and the jpeg extension", () => {
    expect(photoFilename("Bacon Blend", "image/jpeg")).toBe("bacon-blend.jpg");
  });

  it("drops accents and keeps png and webp extensions", () => {
    expect(photoFilename("Crocante de Bacon", "image/png")).toBe(
      "crocante-de-bacon.png",
    );
    expect(photoFilename("Batata Rústica", "image/webp")).toBe(
      "batata-rustica.webp",
    );
  });

  it("falls back to jpg when the type is unknown", () => {
    expect(photoFilename("Refrigerante Lata", "application/octet-stream")).toBe(
      "refrigerante-lata.jpg",
    );
  });

  it("uses foto when the name has no usable characters", () => {
    expect(photoFilename("???", "image/jpeg")).toBe("foto.jpg");
  });
});
