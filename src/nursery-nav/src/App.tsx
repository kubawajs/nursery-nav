import { useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { RouterProvider, createBrowserRouter, matchRoutes } from 'react-router-dom';
import { routes } from './routes';

/** Downloads the code of the first page before it is drawn, so the prerendered page is not replaced with a loader */
export async function loadFirstPage() {
  await Promise.all((matchRoutes(routes, window.location) ?? []).map(async ({ route }) => {
    if (typeof route.lazy === 'function') {
      Object.assign(route, await route.lazy(), { lazy: undefined });
    }
  }));
}

export default function App() {
  const [router] = useState(() => createBrowserRouter(routes));

  return (
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  );
}
