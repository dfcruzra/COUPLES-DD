import { createContext, useContext } from 'react';

export const WorkspaceMode = createContext<{ canUsePair: boolean; setPrivateMode: (personal: boolean) => void }>({
  canUsePair: false,
  setPrivateMode: () => {},
});
export const useWorkspaceMode = () => useContext(WorkspaceMode);
