import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DEV_ROUTES, ROUTE_NAMESPACES } from '@/src/constants/routes';
import { ComponentShowcasePage } from '@/src/pages/public/ComponentShowcasePage';
import { FoundationVerificationPage } from '@/src/pages/public/FoundationVerificationPage';
import { RouteGuard } from './RouteGuard';

/**
 * Modular application router.
 * Keeps route topology and role namespaces decoupled from main.tsx and App.tsx.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Interface Namespace */}
        <Route element={<RouteGuard accessLevel="public" namespace="public" />}>
          <Route
            path={ROUTE_NAMESPACES.PUBLIC}
            element={<FoundationVerificationPage />}
          />
          <Route
            path={DEV_ROUTES.COMPONENT_SHOWCASE}
            element={<ComponentShowcasePage />}
          />
        </Route>

        {/* Reserved Protected Role Namespaces (Features deferred to subsequent structures) */}
        <Route element={<RouteGuard accessLevel="protected" namespace="driver" />}>
          <Route
            path={`${ROUTE_NAMESPACES.DRIVER}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
          />
        </Route>

        <Route
          element={
            <RouteGuard accessLevel="protected" namespace="individual-owner" />
          }
        >
          <Route
            path={`${ROUTE_NAMESPACES.INDIVIDUAL_OWNER}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
          />
        </Route>

        <Route
          element={
            <RouteGuard accessLevel="protected" namespace="business-partner" />
          }
        >
          <Route
            path={`${ROUTE_NAMESPACES.BUSINESS_PARTNER}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
          />
        </Route>

        <Route element={<RouteGuard accessLevel="protected" namespace="admin" />}>
          <Route
            path={`${ROUTE_NAMESPACES.ADMIN}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
          />
        </Route>

        {/* Safe fallback to foundation verification screen */}
        <Route
          path="*"
          element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
