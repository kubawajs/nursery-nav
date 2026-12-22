import { RouteObject } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Loader from './components/Layout/Loader';
import PathConstants from './shared/pathConstants';
import PageNotFoundPage from './pages/PageNotFoundPage';
import MapPage from './pages/MapPage';
import ListPage from './pages/ListPage';

// Pages that few visits start on are downloaded when they are opened
const pages: RouteObject[] = [
  {
    path: PathConstants.HOME,
    element: <ListPage />,
  },
  {
    path: PathConstants.COMPARISON,
    lazy: async () => ({ Component: (await import('./pages/ComparisonPage')).default }),
    hydrateFallbackElement: <Loader />
  },
  {
    path: PathConstants.INSTITUTION_BY_VOIVODESHIP,
    element: <ListPage />
  },
  {
    path: PathConstants.INSTITUTION_BY_VOIVODESHIP_PAGE,
    element: <ListPage />
  },
  {
    path: PathConstants.INSTITUTION_BY_CITY,
    element: <ListPage />
  },
  {
    path: PathConstants.INSTITUTION_BY_CITY_PAGE,
    element: <ListPage />
  },
  {
    path: PathConstants.INSTITUTION_DETAILS,
    lazy: async () => ({ Component: (await import('./pages/InstitutionDetailsPage')).default }),
    hydrateFallbackElement: <Loader />
  },
  {
    path: PathConstants.ABOUT,
    lazy: async () => ({ Component: (await import('./pages/AboutPage')).default }),
    hydrateFallbackElement: <Loader />
  },
  {
    path: PathConstants.MAP,
    element: <MapPage />
  },
  {
    path: '*',
    element: <PageNotFoundPage />
  }
];

export const routes: RouteObject[] = [{ element: <Layout />, children: pages }];
