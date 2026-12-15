import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import {
  AUTH_ROUTES,
  BUSINESS_ROUTES,
  DEV_ROUTES,
  DRIVER_ROUTES,
  OWNER_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';
import { BusinessDashboard } from '@/src/pages/business-partner/BusinessDashboard';
import { BusinessLayout } from '@/src/pages/business-partner/BusinessLayout';
import { BusinessProfile } from '@/src/pages/business-partner/BusinessProfile';
import { DriverLayout } from '@/src/pages/driver/DriverLayout';
import { BookingPreview } from '@/src/pages/driver/pages/BookingPreview';
import { DriverHome } from '@/src/pages/driver/pages/DriverHome';
import { DriverProfile } from '@/src/pages/driver/pages/DriverProfile';
import { MyBookings } from '@/src/pages/driver/pages/MyBookings';
import { ParkingDetails } from '@/src/pages/driver/pages/ParkingDetails';
import { ParkingResults } from '@/src/pages/driver/pages/ParkingResults';
import { SavedParking } from '@/src/pages/driver/pages/SavedParking';
import { VehicleManagement } from '@/src/pages/driver/pages/VehicleManagement';
import { OwnerDashboard } from '@/src/pages/individual-owner/OwnerDashboard';
import { OwnerLayout } from '@/src/pages/individual-owner/OwnerLayout';
import { OwnerProfile } from '@/src/pages/individual-owner/OwnerProfile';
import { AuthEntryPlaceholderPage } from '@/src/pages/public/AuthEntryPlaceholderPage';
import { ComponentShowcasePage } from '@/src/pages/public/ComponentShowcasePage';
import { RoleSelectionPage } from '@/src/pages/public/RoleSelectionPage';
import { RouteGuard } from './RouteGuard';

function RootEntryRoute() {
  const { authStatus } = useAuth();
  const { hasSelectedInitialRole, activeRole } = useRole();

  if (authStatus !== 'authenticated') {
    return <Navigate to={AUTH_ROUTES.SIGN_IN} replace />;
  }

  if (!hasSelectedInitialRole) {
    return <RoleSelectionPage />;
  }

  const target =
    activeRole === 'business-partner'
      ? BUSINESS_ROUTES.DASHBOARD
      : activeRole === 'individual-owner'
        ? OWNER_ROUTES.DASHBOARD
        : DRIVER_ROUTES.HOME;

  return <Navigate to={target} replace />;
}

function AuthenticatedRoleSelectionRoute() {
  const { authStatus } = useAuth();

  if (authStatus !== 'authenticated') {
    return <Navigate to={AUTH_ROUTES.SIGN_IN} replace />;
  }

  return <RoleSelectionPage />;
}

/**
 * Modular application router.
 * Keeps route topology and role namespaces decoupled from main.tsx and App.tsx.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public & Auth-Ready Entry Namespace */}
        <Route element={<RouteGuard accessLevel="public" namespace="public" />}>
          <Route
            path={ROUTE_NAMESPACES.PUBLIC}
            element={<RootEntryRoute />}
          />
          <Route
            path={AUTH_ROUTES.SIGN_IN}
            element={<AuthEntryPlaceholderPage />}
          />
          <Route
            path={AUTH_ROUTES.ROLE_SELECTION}
            element={<AuthenticatedRoleSelectionRoute />}
          />
          <Route
            path={DEV_ROUTES.COMPONENT_SHOWCASE}
            element={<ComponentShowcasePage />}
          />
        </Route>

        {/* Driver Interface Namespace (Structure 03) */}
        <Route element={<RouteGuard accessLevel="public" namespace="driver" />}>
          <Route path={ROUTE_NAMESPACES.DRIVER} element={<DriverLayout />}>
            <Route index element={<DriverHome />} />
            <Route path="search" element={<ParkingResults />} />
            <Route path="parking/:id" element={<ParkingDetails />} />
            <Route path="parking/:id/preview" element={<BookingPreview />} />
            <Route path="bookings" element={<MyBookings />} />
            <Route path="saved" element={<SavedParking />} />
            <Route path="vehicles" element={<VehicleManagement />} />
            <Route path="profile" element={<DriverProfile />} />
            <Route
              path="*"
              element={<Navigate to={ROUTE_NAMESPACES.DRIVER} replace />}
            />
          </Route>
        </Route>

        {/* Individual Owner Namespace (Structure 04) */}
        <Route
          element={
            <RouteGuard accessLevel="protected" namespace="individual-owner" />
          }
        >
          <Route
            path={ROUTE_NAMESPACES.INDIVIDUAL_OWNER}
            element={<OwnerLayout />}
          >
            <Route index element={<OwnerDashboard />} />
            <Route path="profile" element={<OwnerProfile />} />
            <Route
              path="*"
              element={<Navigate to={OWNER_ROUTES.DASHBOARD} replace />}
            />
          </Route>
        </Route>

        {/* Business Partner Namespace (Structure 04) */}
        <Route
          element={
            <RouteGuard accessLevel="protected" namespace="business-partner" />
          }
        >
          <Route
            path={ROUTE_NAMESPACES.BUSINESS_PARTNER}
            element={<BusinessLayout />}
          >
            <Route index element={<BusinessDashboard />} />
            <Route path="profile" element={<BusinessProfile />} />
            <Route
              path="*"
              element={<Navigate to={BUSINESS_ROUTES.DASHBOARD} replace />}
            />
          </Route>
        </Route>

        <Route element={<RouteGuard accessLevel="protected" namespace="admin" />}>
          <Route
            path={`${ROUTE_NAMESPACES.ADMIN}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
          />
        </Route>

        {/* Safe fallback to root entry */}
        <Route
          path="*"
          element={<Navigate to={ROUTE_NAMESPACES.PUBLIC} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
