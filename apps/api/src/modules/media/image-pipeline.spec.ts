import sharp from "sharp";
import { InvalidImageError, processImage } from "./image-pipeline";

async function jpegWithExif(width: number, height: number, orientation = 1): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 80, b: 40 } } })
    .jpeg()
    .withMetadata({ orientation })
    .withExif({ IFD0: { Copyright: "secret-owner", Artist: "gps-should-go" } })
    .toBuffer();
}

describe("processImage", () => {
  it("avatar: 400×400 WebP crop with EXIF stripped", async () => {
    const result = await processImage(await jpegWithExif(1200, 800), "AVATAR");
    expect(result.original).toEqual({ width: 1200, height: 800, format: "jpeg" });
    expect(result.variants).toHaveLength(1);
    const out = await sharp(result.variants[0]!.buffer).metadata();
    expect(out).toMatchObject({ format: "webp", width: 400, height: 400 });
    expect(out.exif).toBeUndefined();
  });

  it("cover: 1600×600", async () => {
    const { variants } = await processImage(await jpegWithExif(2000, 1500), "COVER");
    expect(variants[0]).toMatchObject({ name: "main", width: 1600, height: 600 });
  });

  it("sample: main ≤1200 and a 400 thumb, never upscaled", async () => {
    const big = await processImage(await jpegWithExif(3000, 2000), "SAMPLE");
    expect(big.variants.map((v) => [v.name, v.width, v.height])).toEqual([
      ["main", 1200, 800],
      ["thumb", 400, 267],
    ]);
    const small = await processImage(await jpegWithExif(300, 200), "SAMPLE");
    expect(small.variants[0]).toMatchObject({ width: 300, height: 200 });
  });

  it("applies EXIF orientation (90° rotated photos come out upright)", async () => {
    const rotated = await processImage(await jpegWithExif(1600, 800, 6), "SAMPLE");
    expect(rotated.original).toMatchObject({ width: 800, height: 1600 });
    // portrait after rotation, scaled to fit 1200 on the long side
    expect(rotated.variants[0]).toMatchObject({ width: 600, height: 1200 });
  });

  it("rejects files that are not images", async () => {
    await expect(processImage(Buffer.from("not an image"), "AVATAR")).rejects.toBeInstanceOf(
      InvalidImageError,
    );
  });
});
