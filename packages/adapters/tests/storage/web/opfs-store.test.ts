import { storageRef } from "marginalia-core";
import { beforeEach, describe, expect, test } from "vitest";
import { OPFSStorage } from "../../../src/storage/web/opfs-store";

describe("OPFSStorage", () => {
  let storage: OPFSStorage;

  beforeEach(async () => {
    storage = new OPFSStorage();
    await storage.initialize();
  });

  test("writeBytes creates a file and returns a storage ref", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    const result = await storage.writeBytes(bytes, "test.pdf");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe("test.pdf");
    }
  });

  test("readBytes retrieves written bytes", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    const writeResult = await storage.writeBytes(bytes, "test-read.pdf");

    expect(writeResult.ok).toBe(true);
    if (!writeResult.ok) return;

    const readResult = await storage.readBytes(writeResult.value);
    expect(readResult.ok).toBe(true);
    if (readResult.ok) {
      expect(readResult.value).toEqual(bytes);
    }
  });

  test("readBytes returns not-found error for non-existent file", async () => {
    const result = await storage.readBytes(storageRef("non-existent.pdf"));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("exists returns true for existing file", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const writeResult = await storage.writeBytes(bytes, "exists-test.pdf");

    expect(writeResult.ok).toBe(true);
    if (!writeResult.ok) return;

    const existsResult = await storage.exists(writeResult.value);
    expect(existsResult.ok).toBe(true);
    if (existsResult.ok) {
      expect(existsResult.value).toBe(true);
    }
  });

  test("exists returns false for non-existent file", async () => {
    const result = await storage.exists(storageRef("non-existent.pdf"));

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(false);
    }
  });

  test("deleteBytes removes a file", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const writeResult = await storage.writeBytes(bytes, "delete-test.pdf");

    expect(writeResult.ok).toBe(true);
    if (!writeResult.ok) return;

    const deleteResult = await storage.deleteBytes(writeResult.value);
    expect(deleteResult.ok).toBe(true);

    const existsResult = await storage.exists(writeResult.value);
    expect(existsResult.ok).toBe(true);
    if (existsResult.ok) {
      expect(existsResult.value).toBe(false);
    }
  });

  test("deleteBytes returns not-found error for non-existent file", async () => {
    const result = await storage.deleteBytes(storageRef("non-existent.pdf"));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("listRefs returns all file references", async () => {
    const files = ["file1.pdf", "file2.pdf", "file3.pdf"];

    for (const file of files) {
      const bytes = new Uint8Array([1, 2, 3]);
      await storage.writeBytes(bytes, file);
    }

    const result = await storage.listRefs();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBeGreaterThanOrEqual(files.length);
      for (const file of files) {
        expect(result.value).toContain(file);
      }
    }
  });

  test("writeBytes generates unique name when not provided", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const result1 = await storage.writeBytes(bytes);
    const result2 = await storage.writeBytes(bytes);

    expect(result1.ok).toBe(true);
    expect(result2.ok).toBe(true);
    if (result1.ok && result2.ok) {
      expect(result1.value).not.toBe(result2.value);
    }
  });

  test("writeBytes overwrites existing file with same name", async () => {
    const bytes1 = new Uint8Array([1, 2, 3]);
    const bytes2 = new Uint8Array([4, 5, 6, 7, 8]);

    const write1 = await storage.writeBytes(bytes1, "overwrite.pdf");
    expect(write1.ok).toBe(true);

    const write2 = await storage.writeBytes(bytes2, "overwrite.pdf");
    expect(write2.ok).toBe(true);

    if (!write2.ok) return;

    const readResult = await storage.readBytes(write2.value);
    expect(readResult.ok).toBe(true);
    if (readResult.ok) {
      expect(readResult.value).toEqual(bytes2);
    }
  });
});
