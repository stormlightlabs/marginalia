/**
 * React context and hooks for the global application store
 */

import type { DocId } from "pdfstorm-core";
import { createAppStore } from "pdfstorm-core";
import { type ReactNode, useState } from "react";
import { AppStoreContext } from "../hooks/store";
import { usePersistence } from "../hooks/usePersistence";

export function AppStoreProvider({ children, currentDocId }: { children: ReactNode; currentDocId?: DocId | null }) {
  const [store] = useState(() => createAppStore());
  usePersistence(store, currentDocId || null);
  return <AppStoreContext.Provider value={store}>{children}</AppStoreContext.Provider>;
}
