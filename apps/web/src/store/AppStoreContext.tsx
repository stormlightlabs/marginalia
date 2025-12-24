/**
 * React context and hooks for the global application store
 */

import { createAppStore } from "pdfstorm-core";
import { type ReactNode, useState } from "react";
import { AppStoreContext } from "../hooks/store";

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createAppStore());
  return <AppStoreContext.Provider value={store}>{children}</AppStoreContext.Provider>;
}
