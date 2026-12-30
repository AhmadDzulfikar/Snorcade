import { describe, expect, it } from "vitest";
import { bacaKode, HURUF, kodeBaru, POLA_KODE, tampilKode } from "../../shared/room";

describe("kode room", () => {
  it("6 karakter dari 31 huruf dan angka yang tidak gampang tertukar", () => {
    expect(new Set(HURUF).size).toBe(31);
    expect(HURUF).not.toMatch(/[0O1IL]/);
    for (let i = 0; i < 500; i++) expect(kodeBaru()).toMatch(POLA_KODE);
    // Byte yang membuat undian tidak adil dilewati.
    const urut = [250, 255, 0, 31, 62, 93, 124, 247];
    expect(kodeBaru(() => urut.shift()!)).toBe("AAAAA9");
    expect(tampilKode("KM5Y7T")).toBe("KM5 Y7T");
  });
  it.each([
    ["KM5Y7T", "KM5Y7T"], ["km5 y7t", "KM5Y7T"], [" KM5-Y7T\n", "KM5Y7T"], ["KM5\u00a0Y7T", "KM5Y7T"],
    ["https://contoh.dev/?room=KM5Y7T", "KM5Y7T"], ["Main bareng yuk! https://contoh.dev/?room=km5y7t&ke=foto", "KM5Y7T"],
  ])("membaca %j", (teks, room) => expect(bacaKode(teks)?.room).toBe(room));
  it.each(["", "KM5Y7", "KM5Y7TT", "KM5Y70", "KM5Y7O", "KM5Y7L", "KM5Y71", "ABCDEFGH23", "<b>KM5</b>", "https://contoh.dev/?room=ABC"])("menolak %j", (t) => expect(bacaKode(t)).toBeNull());
  it("link photobooth tetap dikenali", () => expect(bacaKode("https://contoh.dev/?room=KM5Y7T&ke=foto")).toEqual({ room: "KM5Y7T", foto: true }));
});
