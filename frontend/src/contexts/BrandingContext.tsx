import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useApi } from '../hooks/useApi';
import { settingsService } from '../services/settingsService';
import type { BusinessSettingsResponse } from '../types';

export interface BrandingContextValue {
  settings: BusinessSettingsResponse | null;
  loading: boolean;
  error: string | null;
}

const BrandingContext = createContext<BrandingContextValue | null>(null);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const { data, loading, error } = useApi<BusinessSettingsResponse>(() => settingsService.getPublicSettings(), []);

  useEffect(() => {
    const faviconUrl = data?.faviconUrl;
    if (!faviconUrl) {
      return;
    }
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.href = faviconUrl;
    return () => {
      iconLink?.remove();
    };
  }, [data?.faviconUrl]);

  const value = useMemo<BrandingContextValue>(() => ({
    settings: data,
    loading,
    error,
  }), [data, loading, error]);

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding(): BrandingContextValue {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error('useBranding must be used within a BrandingProvider');
  }
  return context;
}
