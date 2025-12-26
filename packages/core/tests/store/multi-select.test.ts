import { describe, expect, it } from "vitest";
import { docId } from "../../src/domain";
import type { HighlightAnnotation } from "../../src/domain";
import { applyCommand } from "../../src/store/commands";
import { createInitialState } from "../../src/store/state";

describe("Multi-select commands", () => {
  const testDocId = docId("test-doc-1");

  const createTestAnnotation = (id: string, page: number): HighlightAnnotation => ({
    type: "highlight",
    id,
    docId: testDocId,
    page,
    color: "#fff59d",
    rects: [{ x1: 0, y1: 0, x2: 100, y2: 20 }],
    quotedText: `Test annotation ${id}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  describe("toggleAnnotationSelection", () => {
    it("should add annotation to selection when not selected", () => {
      const state = createInitialState();
      const annotation = createTestAnnotation("ann-1", 0);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId: "ann-1",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.has("ann-1")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.size).toBe(1);
    });

    it("should remove annotation from selection when already selected", () => {
      const state = createInitialState();
      const annotation = createTestAnnotation("ann-1", 0);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId: "ann-1",
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId: "ann-1",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.has("ann-1")).toBe(false);
      expect(newState.viewer.selectedAnnotationIds.size).toBe(0);
    });

    it("should support multiple annotations in selection", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 1);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId: "ann-1",
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId: "ann-2",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.has("ann-1")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.has("ann-2")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.size).toBe(2);
    });
  });

  describe("setAnnotationSelection", () => {
    it("should replace current selection with new set", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 1);
      const ann3 = createTestAnnotation("ann-3", 2);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann3,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/setAnnotationSelection",
        annotationIds: new Set(["ann-1", "ann-2"]),
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.has("ann-1")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.has("ann-2")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.size).toBe(2);

      newState = applyCommand(newState, {
        type: "viewer/setAnnotationSelection",
        annotationIds: new Set(["ann-3"]),
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.has("ann-1")).toBe(false);
      expect(newState.viewer.selectedAnnotationIds.has("ann-2")).toBe(false);
      expect(newState.viewer.selectedAnnotationIds.has("ann-3")).toBe(true);
      expect(newState.viewer.selectedAnnotationIds.size).toBe(1);
    });
  });

  describe("clearAnnotationSelection", () => {
    it("should clear all selected annotations", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 1);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "viewer/setAnnotationSelection",
        annotationIds: new Set(["ann-1", "ann-2"]),
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.size).toBe(2);

      newState = applyCommand(newState, {
        type: "viewer/clearAnnotationSelection",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.selectedAnnotationIds.size).toBe(0);
    });
  });

  describe("bulkUpdateAnnotations", () => {
    it("should update multiple annotations at once", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 1);
      const ann3 = createTestAnnotation("ann-3", 2);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann3,
        timestamp: new Date().toISOString(),
      });

      const newColor = "#ff0000";
      newState = applyCommand(newState, {
        type: "annotations/bulkUpdateAnnotations",
        annotationIds: ["ann-1", "ann-2"],
        updates: { color: newColor },
        timestamp: new Date().toISOString(),
      });

      // @ts-expect-error
      expect(newState.annotations.annotations.get("ann-1")?.color).toBe(newColor);
      // @ts-expect-error
      expect(newState.annotations.annotations.get("ann-2")?.color).toBe(newColor);
      // @ts-expect-error
      expect(newState.annotations.annotations.get("ann-3")?.color).toBe("#fff59d");
    });

    it("should ignore non-existent annotation IDs", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      const newColor = "#ff0000";
      newState = applyCommand(newState, {
        type: "annotations/bulkUpdateAnnotations",
        annotationIds: ["ann-1", "non-existent"],
        updates: { color: newColor },
        timestamp: new Date().toISOString(),
      });

      // @ts-expect-error
      expect(newState.annotations.annotations.get("ann-1")?.color).toBe(newColor);
      expect(newState.annotations.annotations.has("non-existent")).toBe(false);
    });
  });

  describe("bulkRemoveAnnotations", () => {
    it("should remove multiple annotations at once", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 1);
      const ann3 = createTestAnnotation("ann-3", 2);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann3,
        timestamp: new Date().toISOString(),
      });

      expect(newState.annotations.annotations.size).toBe(3);

      newState = applyCommand(newState, {
        type: "annotations/bulkRemoveAnnotations",
        annotationIds: ["ann-1", "ann-2"],
        timestamp: new Date().toISOString(),
      });

      expect(newState.annotations.annotations.has("ann-1")).toBe(false);
      expect(newState.annotations.annotations.has("ann-2")).toBe(false);
      expect(newState.annotations.annotations.has("ann-3")).toBe(true);
      expect(newState.annotations.annotations.size).toBe(1);
    });

    it("should update document and page indices correctly", () => {
      const state = createInitialState();
      const ann1 = createTestAnnotation("ann-1", 0);
      const ann2 = createTestAnnotation("ann-2", 0);

      let newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        annotation: ann1,
        timestamp: new Date().toISOString(),
      });

      newState = applyCommand(newState, {
        type: "annotations/addAnnotation",
        annotation: ann2,
        timestamp: new Date().toISOString(),
      });

      const pageKey = `${testDocId}:0`;
      expect(newState.annotations.byDocument.get(testDocId)?.size).toBe(2);
      expect(newState.annotations.byPage.get(pageKey)?.size).toBe(2);

      newState = applyCommand(newState, {
        type: "annotations/bulkRemoveAnnotations",
        annotationIds: ["ann-1"],
        timestamp: new Date().toISOString(),
      });

      expect(newState.annotations.byDocument.get(testDocId)?.size).toBe(1);
      expect(newState.annotations.byPage.get(pageKey)?.size).toBe(1);
    });
  });

  describe("setSidebarPanel", () => {
    it("should switch between annotations and notes panels", () => {
      const state = createInitialState();

      expect(state.viewer.sidebarPanel).toBe("annotations");

      let newState = applyCommand(state, {
        type: "viewer/setSidebarPanel",
        panel: "notes",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.sidebarPanel).toBe("notes");

      newState = applyCommand(newState, {
        type: "viewer/setSidebarPanel",
        panel: "annotations",
        timestamp: new Date().toISOString(),
      });

      expect(newState.viewer.sidebarPanel).toBe("annotations");
    });
  });
});
