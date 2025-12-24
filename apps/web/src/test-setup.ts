import "@testing-library/jest-dom/vitest";

// Polyfill DOMMatrix for PDF.js
if (typeof globalThis.DOMMatrix === "undefined") {
  globalThis.DOMMatrix = class DOMMatrix {
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;
    m11 = 1;
    m12 = 0;
    m13 = 0;
    m14 = 0;
    m21 = 0;
    m22 = 1;
    m23 = 0;
    m24 = 0;
    m31 = 0;
    m32 = 0;
    m33 = 1;
    m34 = 0;
    m41 = 0;
    m42 = 0;
    m43 = 0;
    m44 = 1;

    constructor(init?: string | number[]) {
      if (Array.isArray(init)) {
        [this.a, this.b, this.c, this.d, this.e, this.f] = init;
      }
    }

    translate(_tx: number, _ty: number) {
      return this;
    }

    scale(_scale: number) {
      return this;
    }

    rotate(_angle: number) {
      return this;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
}
