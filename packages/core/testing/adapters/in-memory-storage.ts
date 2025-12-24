import type { StoragePort, StorageRef, StorageResult } from "../../src/domain/ports";
import { storageRef } from "../../src/domain/ports";

export class InMemoryStorage implements StoragePort {
  private storage = new Map<StorageRef, Uint8Array>();
  private idCounter = 0;

  async readBytes(ref: StorageRef): Promise<StorageResult<Uint8Array>> {
    const bytes = this.storage.get(ref);
    if (!bytes) {
      return { ok: false, error: { type: "not-found", message: `Storage ref not found: ${ref}` } };
    }

    return { ok: true, value: new Uint8Array(bytes) };
  }

  async writeBytes(bytes: Uint8Array, name?: string): Promise<StorageResult<StorageRef>> {
    const ref = storageRef(`ref-${this.idCounter++}-${name || "unnamed"}`);

    this.storage.set(ref, new Uint8Array(bytes));
    return { ok: true, value: ref };
  }

  async listRefs(): Promise<StorageResult<StorageRef[]>> {
    return { ok: true, value: Array.from(this.storage.keys()) };
  }

  async deleteBytes(ref: StorageRef): Promise<StorageResult<void>> {
    if (!this.storage.has(ref)) {
      return { ok: false, error: { type: "not-found", message: `Storage ref not found: ${ref}` } };
    }
    this.storage.delete(ref);
    return { ok: true, value: undefined };
  }

  async exists(ref: StorageRef): Promise<StorageResult<boolean>> {
    return { ok: true, value: this.storage.has(ref) };
  }

  clear(): void {
    this.storage.clear();
    this.idCounter = 0;
  }

  size(): number {
    return this.storage.size;
  }
}
