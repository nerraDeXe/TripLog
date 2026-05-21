import { useEffect } from 'react';

export const APP_NAME = 'TripLog';

export function formatDocumentTitle(pageTitle) {
  if (!pageTitle) return APP_NAME;
  return `${pageTitle} | ${APP_NAME}`;
}

export function useDocumentTitle(pageTitle) {
  useEffect(() => {
    document.title = formatDocumentTitle(pageTitle);
  }, [pageTitle]);
}
