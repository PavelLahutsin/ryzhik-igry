import { describe, expect, it } from "vitest";
import { ART, artImg, artUrl } from "./art";
import { imgArt } from "./svg";

describe("imgArt и artImg", () => {
  it("imgArt отдаёт один <img> с переданным адресом", () => {
    expect(imgArt("/pic/star.webp")).toBe('<img class="art-img" src="/pic/star.webp" alt="" draggable="false" decoding="async">');
  });

  it("artImg(id) совпадает с imgArt(artUrl(id)) для каждой картинки и её псевдонима", () => {
    const ids = [...Object.keys(ART), "carrot", "wateringcan", "bell", "beacon", "hare", "piglet", "chicken"];
    for (const id of ids) expect(artImg(id), id).toBe(imgArt(artUrl(id)));
  });
});
