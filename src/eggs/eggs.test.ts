import { describe, expect, it } from "vitest";
import { isYe, quick } from "./find";
import { readSong, songPath } from "./song";

describe("easter eggs", () => {
  it("only his name calls him", () => {
    for (const n of ["Ye", "ye ", "KANYE", "kanye west"]) expect(isYe(n)).toBe(true);
    for (const n of ["Yes", "Kanyen", "Yenna", "", "Bram Ye"]) expect(isYe(n)).toBe(false);
  });
  it("counts quick repeats and starts over when they're slow", () => {
    let t = 0;
    const tap = quick(2500, () => t);
    expect([tap(), tap(), tap()]).toEqual([1, 2, 3]);
    t = 2600;
    expect(tap()).toBe(1);
  });
  it("the song's name keeps where it starts", () => {
    const p = songPath("All of the Lights (live).MP3", 12.34, 99);
    expect(p).toBe("99_123_All-of-the-Lights-live.MP3");
    expect(readSong(p)).toEqual({ path: p, name: "All-of-the-Lights-live.MP3", from: 12.3 });
    expect(songPath("Τραγούδι.mp3", NaN, 1)).toBe("1_0_song.mp3");
    expect(readSong(".emptyFolderPlaceholder")).toBeNull();
  });
});
