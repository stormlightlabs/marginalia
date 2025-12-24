/**
 * Test setup for PDF.js in jsdom environment
 *
 * PDF.js requires certain browser APIs. This setup provides:
 * 1. DOMMatrix polyfill for coordinate transformations
 * 2. Canvas integration via node-canvas
 * 3. Worker configuration (disabled for jsdom)
 */

import { Canvas } from "canvas";
import { MessageChannel } from "node:worker_threads";
import { beforeAll } from "vitest";

if (typeof globalThis.DOMMatrix === "undefined") {
  (globalThis as any).DOMMatrix = class DOMMatrix {
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;

    constructor(init?: number[] | string) {
      if (Array.isArray(init) && init.length === 6) {
        [this.a, this.b, this.c, this.d, this.e, this.f] = init;
      }
    }

    translate(tx: number, ty: number) {
      return new (globalThis as any).DOMMatrix([
        this.a,
        this.b,
        this.c,
        this.d,
        this.a * tx + this.c * ty + this.e,
        this.b * tx + this.d * ty + this.f,
      ]);
    }

    scale(sx: number, sy = sx) {
      return new (globalThis as any).DOMMatrix([this.a * sx, this.b * sx, this.c * sy, this.d * sy, this.e, this.f]);
    }
  };
}

if (typeof HTMLCanvasElement === "undefined") {
  (globalThis as any).HTMLCanvasElement = Canvas;
}

beforeAll(() => {
  (globalThis as any).MessageChannel = MessageChannel;
});
