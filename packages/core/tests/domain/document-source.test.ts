import { describe, expect, it } from "vitest";
import {
  type DocumentSource,
  isBytesSource,
  isRecentRefSource,
  isTauriPathSource,
  isUrlSource,
  isValidDocumentSource,
  isWebHandleSource,
} from "../../src/domain";

describe("DocumentSource - Type Guards", () => {
  describe("isUrlSource", () => {
    it("should identify URL source", () => {
      const source: DocumentSource = { type: "url", url: "https://example.com/doc.pdf" };
      expect(isUrlSource(source)).toBe(true);
      expect(isBytesSource(source)).toBe(false);
      expect(isWebHandleSource(source)).toBe(false);
    });
  });

  describe("isBytesSource", () => {
    it("should identify bytes source", () => {
      const source: DocumentSource = {
        type: "bytes",
        bytes: new Uint8Array([1, 2, 3]),
        name: "test.pdf",
        mime: "application/pdf",
      };
      expect(isBytesSource(source)).toBe(true);
      expect(isUrlSource(source)).toBe(false);
    });

    it("should identify bytes source without optional fields", () => {
      const source: DocumentSource = { type: "bytes", bytes: new Uint8Array([1, 2, 3]) };
      expect(isBytesSource(source)).toBe(true);
    });
  });

  describe("isWebHandleSource", () => {
    it("should identify web handle source", () => {
      const source: DocumentSource = { type: "web-handle", handleId: "handle-abc123" };
      expect(isWebHandleSource(source)).toBe(true);
      expect(isTauriPathSource(source)).toBe(false);
    });
  });

  describe("isTauriPathSource", () => {
    it("should identify tauri path source", () => {
      const source: DocumentSource = { type: "tauri-path", path: "/home/user/document.pdf" };
      expect(isTauriPathSource(source)).toBe(true);
      expect(isWebHandleSource(source)).toBe(false);
    });
  });

  describe("isRecentRefSource", () => {
    it("should identify recent ref source", () => {
      const source: DocumentSource = { type: "recent-ref", docId: "doc-123" };
      expect(isRecentRefSource(source)).toBe(true);
      expect(isUrlSource(source)).toBe(false);
    });
  });
});

describe("DocumentSource - Validation", () => {
  describe("isValidDocumentSource", () => {
    it("should validate URL source with non-empty URL", () => {
      const valid: DocumentSource = { type: "url", url: "https://example.com/doc.pdf" };
      expect(isValidDocumentSource(valid)).toBe(true);

      const invalid: DocumentSource = { type: "url", url: "" };
      expect(isValidDocumentSource(invalid)).toBe(false);
    });

    it("should validate bytes source with non-empty bytes", () => {
      const valid: DocumentSource = { type: "bytes", bytes: new Uint8Array([1, 2, 3]), name: "test.pdf" };
      expect(isValidDocumentSource(valid)).toBe(true);

      const empty: DocumentSource = { type: "bytes", bytes: new Uint8Array([]) };
      expect(isValidDocumentSource(empty)).toBe(false);
    });

    it("should validate web handle source with non-empty handleId", () => {
      const valid: DocumentSource = { type: "web-handle", handleId: "handle-123" };
      expect(isValidDocumentSource(valid)).toBe(true);

      const invalid: DocumentSource = { type: "web-handle", handleId: "" };
      expect(isValidDocumentSource(invalid)).toBe(false);
    });

    it("should validate tauri path source with non-empty path", () => {
      const valid: DocumentSource = { type: "tauri-path", path: "/home/user/doc.pdf" };
      expect(isValidDocumentSource(valid)).toBe(true);

      const invalid: DocumentSource = { type: "tauri-path", path: "" };
      expect(isValidDocumentSource(invalid)).toBe(false);
    });

    it("should validate recent ref source with non-empty docId", () => {
      const valid: DocumentSource = { type: "recent-ref", docId: "doc-123" };
      expect(isValidDocumentSource(valid)).toBe(true);

      const invalid: DocumentSource = { type: "recent-ref", docId: "" };
      expect(isValidDocumentSource(invalid)).toBe(false);
    });
  });
});

describe("DocumentSource - JSON Serialization", () => {
  it("should serialize and deserialize URL source", () => {
    const original: DocumentSource = { type: "url", url: "https://example.com/doc.pdf" };
    const json = JSON.stringify(original);
    const deserialized: DocumentSource = JSON.parse(json);

    expect(deserialized).toEqual(original);
    expect(isValidDocumentSource(deserialized)).toBe(true);
  });

  it("should serialize and deserialize bytes source (with base64 conversion)", () => {
    const original: DocumentSource = {
      type: "bytes",
      bytes: new Uint8Array([80, 68, 70]),
      name: "test.pdf",
      mime: "application/pdf",
    };

    const serializable = { ...original, bytes: Array.from(original.bytes) };
    const json = JSON.stringify(serializable);
    const parsed = JSON.parse(json);
    const deserialized: DocumentSource = { ...parsed, bytes: new Uint8Array(parsed.bytes) };

    expect(deserialized.type).toBe(original.type);
    if (isBytesSource(deserialized) && isBytesSource(original)) {
      expect(Array.from(deserialized.bytes)).toEqual(Array.from(original.bytes));
      expect(deserialized.name).toBe(original.name);
      expect(deserialized.mime).toBe(original.mime);
    }
  });

  it("should serialize and deserialize web handle source", () => {
    const original: DocumentSource = { type: "web-handle", handleId: "handle-abc-123" };
    const json = JSON.stringify(original);
    const deserialized: DocumentSource = JSON.parse(json);

    expect(deserialized).toEqual(original);
    expect(isValidDocumentSource(deserialized)).toBe(true);
  });

  it("should serialize and deserialize tauri path source", () => {
    const original: DocumentSource = { type: "tauri-path", path: "/home/user/Documents/paper.pdf" };
    const json = JSON.stringify(original);
    const deserialized: DocumentSource = JSON.parse(json);

    expect(deserialized).toEqual(original);
    expect(isValidDocumentSource(deserialized)).toBe(true);
  });

  it("should serialize and deserialize recent ref source", () => {
    const original: DocumentSource = { type: "recent-ref", docId: "550e8400-e29b-41d4-a716-446655440000" };
    const json = JSON.stringify(original);
    const deserialized: DocumentSource = JSON.parse(json);

    expect(deserialized).toEqual(original);
    expect(isValidDocumentSource(deserialized)).toBe(true);
  });

  it("should handle all source types in a document array", () => {
    const sources: DocumentSource[] = [
      { type: "url", url: "https://example.com/doc1.pdf" },
      { type: "web-handle", handleId: "handle-1" },
      { type: "tauri-path", path: "/path/to/doc2.pdf" },
      { type: "recent-ref", docId: "doc-recent-1" },
    ];

    const json = JSON.stringify(sources);
    const deserialized: DocumentSource[] = JSON.parse(json);

    expect(deserialized).toEqual(sources);
    expect(deserialized).toHaveLength(4);

    deserialized.forEach((source) => {
      expect(isValidDocumentSource(source)).toBe(true);
    });
  });
});

describe("DocumentSource - Invariants", () => {
  it("should enforce exactly one source type per source", () => {
    const urlSource: DocumentSource = { type: "url", url: "https://example.com/doc.pdf" };
    expect(urlSource.type).toBe("url");
    expect(isUrlSource(urlSource)).toBe(true);
    expect(isBytesSource(urlSource)).toBe(false);
    expect(isWebHandleSource(urlSource)).toBe(false);
    expect(isTauriPathSource(urlSource)).toBe(false);
    expect(isRecentRefSource(urlSource)).toBe(false);
  });

  it("should require specific fields for each source type", () => {
    const urlSource: DocumentSource = { type: "url", url: "https://example.com/doc.pdf" };
    expect(isUrlSource(urlSource) && urlSource.url).toBeTruthy();

    const bytesSource: DocumentSource = { type: "bytes", bytes: new Uint8Array([1, 2, 3]) };
    expect(isBytesSource(bytesSource) && bytesSource.bytes).toBeTruthy();

    const handleSource: DocumentSource = { type: "web-handle", handleId: "handle-123" };
    expect(isWebHandleSource(handleSource) && handleSource.handleId).toBeTruthy();

    const pathSource: DocumentSource = { type: "tauri-path", path: "/path/to/doc.pdf" };
    expect(isTauriPathSource(pathSource) && pathSource.path).toBeTruthy();

    const refSource: DocumentSource = { type: "recent-ref", docId: "doc-123" };
    expect(isRecentRefSource(refSource) && refSource.docId).toBeTruthy();
  });

  it("should allow optional fields for bytes source", () => {
    const withOptionals: DocumentSource = {
      type: "bytes",
      bytes: new Uint8Array([1, 2, 3]),
      name: "document.pdf",
      mime: "application/pdf",
    };
    expect(isBytesSource(withOptionals)).toBe(true);
    if (isBytesSource(withOptionals)) {
      expect(withOptionals.name).toBe("document.pdf");
      expect(withOptionals.mime).toBe("application/pdf");
    }

    const withoutOptionals: DocumentSource = { type: "bytes", bytes: new Uint8Array([1, 2, 3]) };
    expect(isBytesSource(withoutOptionals)).toBe(true);
    if (isBytesSource(withoutOptionals)) {
      expect(withoutOptionals.name).toBeUndefined();
      expect(withoutOptionals.mime).toBeUndefined();
    }
  });
});
