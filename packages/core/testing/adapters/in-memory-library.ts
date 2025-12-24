import type { DocId, DocumentMetadata, DocumentSource } from "../../src/domain";
import type { LibraryPort, LibraryResult, RecentEntry } from "../../src/domain/ports";

export class InMemoryLibrary implements LibraryPort {
  private entries = new Map<DocId, RecentEntry>();

  async addRecent(docId: DocId, source: DocumentSource, metadata: DocumentMetadata): Promise<LibraryResult<void>> {
    const entry: RecentEntry = { docId, source, metadata, lastOpenedAt: new Date().toISOString() };
    this.entries.set(docId, entry);
    return { ok: true, value: undefined };
  }

  async listRecent(limit?: number): Promise<LibraryResult<RecentEntry[]>> {
    const entries = Array.from(this.entries.values()).sort((a, b) =>
      new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
    );

    if (limit !== undefined) {
      return { ok: true, value: entries.slice(0, limit) };
    }
    return { ok: true, value: entries };
  }

  async getDocument(docId: DocId): Promise<LibraryResult<RecentEntry>> {
    const entry = this.entries.get(docId);
    if (!entry) {
      return { ok: false, error: { type: "not-found", message: `Document not found: ${docId}` } };
    }
    return { ok: true, value: entry };
  }

  async removeRecent(docId: DocId): Promise<LibraryResult<void>> {
    if (!this.entries.has(docId)) {
      return { ok: false, error: { type: "not-found", message: `Document not found: ${docId}` } };
    }
    this.entries.delete(docId);
    return { ok: true, value: undefined };
  }

  async clearRecent(): Promise<LibraryResult<void>> {
    this.entries.clear();
    return { ok: true, value: undefined };
  }

  async search(query: string): Promise<LibraryResult<RecentEntry[]>> {
    const lowerQuery = query.toLowerCase();
    const results = Array.from(this.entries.values()).filter((entry) => {
      const titleMatch = entry.metadata.title.toLowerCase().includes(lowerQuery);
      const authorMatch = entry.metadata.authors.some((author) => author.toLowerCase().includes(lowerQuery));
      const tagMatch = entry.metadata.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery)) ?? false;
      return titleMatch || authorMatch || tagMatch;
    });

    return { ok: true, value: results };
  }

  clear(): void {
    this.entries.clear();
  }

  size(): number {
    return this.entries.size;
  }
}
