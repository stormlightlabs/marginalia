/**
 * Test setup for PDF.js in jsdom environment
 *
 * PDF.js requires certain browser APIs. This setup provides:
 * 1. DOMMatrix polyfill for coordinate transformations
 * 2. Canvas integration via node-canvas
 * 3. Worker configuration (disabled for jsdom)
 * 4. IndexedDB polyfill for library tests
 * 5. OPFS polyfill for storage tests
 */

import { Canvas } from "canvas";
import fakeIndexedDB, { IDBFactory } from "fake-indexeddb";
import "fake-indexeddb/auto";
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

if (typeof indexedDB === "undefined") {
  (globalThis as any).indexedDB = fakeIndexedDB;
  (globalThis as any).IDBFactory = IDBFactory;
}

if (typeof navigator === "undefined" || !navigator.storage) {
  const opfsStore = new Map<string, Map<string, Uint8Array>>();

  class FakeFile {
    constructor(private data: Uint8Array, public name: string) {}

    async arrayBuffer(): Promise<ArrayBuffer> {
      return this.data.buffer.slice(this.data.byteOffset, this.data.byteOffset + this.data.byteLength) as ArrayBuffer;
    }

    get size(): number {
      return this.data.byteLength;
    }
  }

  class FakeFileSystemFileHandle {
    constructor(private name: string, private dirPath: string) {}

    async getFile(): Promise<any> {
      const dir = opfsStore.get(this.dirPath);
      const bytes = dir?.get(this.name);
      if (!bytes) {
        const error = new Error("File not found");
        (error as any).name = "NotFoundError";
        throw error;
      }
      return new FakeFile(bytes, this.name);
    }

    async createWritable() {
      const name = this.name;
      const dirPath = this.dirPath;
      return {
        async write(data: ArrayBuffer | Uint8Array) {
          const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
          let dir = opfsStore.get(dirPath);
          if (!dir) {
            dir = new Map();
            opfsStore.set(dirPath, dir);
          }
          dir.set(name, bytes);
        },
        async close() {},
      };
    }
  }

  class FakeFileSystemDirectoryHandle {
    constructor(private path: string) {}

    async getFileHandle(name: string, options?: { create?: boolean }): Promise<any> {
      let dir = opfsStore.get(this.path);

      if (!dir && options?.create) {
        dir = new Map();
        opfsStore.set(this.path, dir);
      }

      if (!dir?.has(name) && !options?.create) {
        const error = new Error("File not found");
        (error as any).name = "NotFoundError";
        throw error;
      }

      if (options?.create && dir && !dir.has(name)) {
        dir.set(name, new Uint8Array(0));
      }

      return new FakeFileSystemFileHandle(name, this.path);
    }

    async removeEntry(name: string) {
      const dir = opfsStore.get(this.path);
      if (!dir?.has(name)) {
        const error = new Error("File not found");
        (error as any).name = "NotFoundError";
        throw error;
      }
      dir.delete(name);
    }

    async *values() {
      const dir = opfsStore.get(this.path);
      if (!dir) return;
      for (const name of dir.keys()) {
        yield { kind: "file", name };
      }
    }
  }

  (globalThis as any).navigator = {
    ...((globalThis as any).navigator || {}),
    storage: {
      async getDirectory() {
        return {
          async getDirectoryHandle(name: string) {
            return new FakeFileSystemDirectoryHandle(name);
          },
        };
      },
    },
  };
}

beforeAll(() => {
  (globalThis as any).MessageChannel = MessageChannel;
});
