import { describe, expect, it } from "vitest";

import { clampCrop, coverScale, cropRect } from "./image-crop";

const frame = { width: 400, height: 150 }; // 8:3 cover frame
const wide = { width: 3200, height: 1800 }; // 16:9 photo

describe("image crop maths", () => {
  it("scales the image so it just covers the frame", () => {
    expect(coverScale(wide, frame)).toBeCloseTo(0.125); // width-bound: 400 / 3200
    expect(coverScale({ width: 100, height: 100 }, { width: 200, height: 200 })).toBe(2);
  });

  it("centres the crop at zoom 1 with no pan", () => {
    const r = cropRect({ zoom: 1, x: 0, y: 0 }, wide, frame);
    expect(r.sx).toBeCloseTo(0);
    expect(r.sw).toBeCloseTo(3200);
    expect(r.sh).toBeCloseTo(1200); // keeps the 8:3 aspect
    expect(r.sy).toBeCloseTo(300); // (1800 - 1200) / 2
  });

  it("zooming in shrinks the source window around the centre", () => {
    const r = cropRect({ zoom: 2, x: 0, y: 0 }, wide, frame);
    expect(r.sw).toBeCloseTo(1600);
    expect(r.sh).toBeCloseTo(600);
    expect(r.sx).toBeCloseTo(800);
    expect(r.sy).toBeCloseTo(600);
  });

  it("never pans past the image edge", () => {
    // At zoom 1 the image fills the width exactly, so no horizontal pan is possible.
    expect(clampCrop({ zoom: 1, x: 50, y: 0 }, wide, frame).x).toBe(0);
    // Vertically there are (225 - 150) / 2 = 37.5 frame px of slack each way.
    expect(clampCrop({ zoom: 1, x: 0, y: 500 }, wide, frame).y).toBeCloseTo(37.5);
    const r = cropRect({ zoom: 1, x: 0, y: 500 }, wide, frame);
    expect(r.sy).toBeCloseTo(0); // panned down to the top edge
    const bottom = cropRect({ zoom: 1, x: 0, y: -500 }, wide, frame);
    expect(bottom.sy + bottom.sh).toBeCloseTo(1800);
  });

  it("keeps zoom within range", () => {
    expect(clampCrop({ zoom: 0.2, x: 0, y: 0 }, wide, frame).zoom).toBe(1);
    expect(clampCrop({ zoom: 9, x: 0, y: 0 }, wide, frame).zoom).toBe(3);
  });
});
