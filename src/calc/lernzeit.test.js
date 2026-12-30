import { describe, it, expect } from "vitest";
import { ZEIT_SPEICHERN_SEK, zeitBuchen, zeitFaellig } from "./elternWerkzeuge.js";

const H = "2026-12-30";
describe("Lernzeit sammeln statt ständig speichern", () => {
  it("bucht gesammelte Sekunden auf heute, ein alter Tag beginnt bei null", () => {
    expect(zeitBuchen({ tag: H, sek: 100 }, 25, H)).toEqual({ tag: H, sek: 125 });
    expect(zeitBuchen({ tag: "2026-12-29", sek: 900 }, 25, H)).toEqual({ tag: H, sek: 25 });
  });
  it("speichert erst nach einer Minute", () => {
    expect(ZEIT_SPEICHERN_SEK).toBe(60);
    expect(zeitFaellig({ tag: H, sek: 100 }, 20, H, 55)).toBe(false);
    expect(zeitFaellig({ tag: H, sek: 100 }, 20, H, 60)).toBe(true);
  });
  it("speichert sofort, wenn das Tageslimit erreicht wird – danach wieder minutenweise", () => {
    expect(zeitFaellig({ tag: H, sek: 1190 }, 20, H, 5)).toBe(false);
    expect(zeitFaellig({ tag: H, sek: 1190 }, 20, H, 10)).toBe(true);
    expect(zeitFaellig({ tag: H, sek: 1300 }, 20, H, 5)).toBe(false);
  });
});
