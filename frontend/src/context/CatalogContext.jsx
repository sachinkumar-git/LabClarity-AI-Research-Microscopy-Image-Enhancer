/** Shares the model catalogue, pipeline operations and runtime info across pages. */
import { createContext, useContext } from 'react';
import { useModels } from '../hooks/useModels.js';
import { useAuth } from './AuthContext.jsx';

const CatalogContext = createContext(null);

export function CatalogProvider({ children }) {
  // The catalogue endpoint requires a session, so guests get an empty catalogue without a request.
  const { status } = useAuth();
  const catalog = useModels({ enabled: status === 'signedIn' });
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return value;
}
