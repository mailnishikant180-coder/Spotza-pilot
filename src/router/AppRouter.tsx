import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { LoadingState } from '@/src/components';
import {
  ADMIN_ROUTES,
  AUTH_ROUTES,
  BUSINESS_ROUTES,
  DEV_ROUTES,
  OWNER_ROUTES,
  PUBLIC_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';
import { AdminDashboard } from '@/src/pages/admin/AdminDashboard';
import { AdminFeatureSettingsPage } from '@/src/pages/admin/AdminFeatureSettingsPage';
import { BusinessDashboard } from '@/src/pages/business-partner/BusinessDashboard';
import { BusinessEarningsPage } from '@/src/pages/business-partner/BusinessEarningsPage';
import { BusinessLayout } from '@/src/pages/business-partner/BusinessLayout';
import { BusinessProfile } from '@/src/pages/business-partner/BusinessProfile';
import { DriverLayout } from '@/src/pages/driver/DriverLayout';
import { BookingPreview } from '@/src/pages/driver/pages/BookingPreview';
import { PaymentSelectionPage } from '@/src/pages/driver/pages/PaymentSelectionPage';
import { DriverHome } from '@/src/pages/driver/pages/DriverHome';
import { DriverProfile } from '@/src/pages/driver/pages/DriverProfile';
import { MyBookings } from '@/src/pages/driver/pages/MyBookings';
import { ParkingDetails } from '@/src/pages/driver/pages/ParkingDetails';
import { ParkingResults } from '@/src/pages/driver/pages/ParkingResults';
import { SavedParking } from '@/src/pages/driver/pages/SavedParking';
import { VehicleManagement } from '@/src/pages/driver/pages/VehicleManagement';
import { OwnerDashboard } from '@/src/pages/individual-owner/OwnerDashboard';
import { OwnerEarningsPage } from '@/src/pages/individual-owner/OwnerEarningsPage';
import { OwnerLayout } from '@/src/pages/individual-owner/OwnerLayout';
import { OwnerProfile } from '@/src/pages/individual-owner/OwnerProfile';
import { AboutPage } from '@/src/pages/public/AboutPage';
import { AccountProfilePage } from '@/src/pages/public/AccountProfilePage';
import { AuthEntryPlaceholderPage } from '@/src/pages/public/AuthEntryPlaceholderPage';
import { BusinessPartnersPage } from '@/src/pages/public/BusinessPartnersPage';
import { ComponentShowcasePage } from '@/src/pages/public/ComponentShowcasePage';
import { ContactPage } from '@/src/pages/public/ContactPage';
import { FAQPage } from '@/src/pages/public/FAQPage';
import { FindParkingPage } from '@/src/pages/public/FindParkingPage';
import { HomePage } from '@/src/pages/public/HomePage';
import { HowItWorksPage } from '@/src/pages/public/HowItWorksPage';
import { ListYourSpacePage } from '@/src/pages/public/ListYourSpacePage';
import { PrivacyPolicyPage } from '@/src/pages/public/PrivacyPolicyPage';
import { PublicLayout } from '@/src/pages/public/PublicLayout';
import { RoleSelectionPage } from '@/src/pages/public/RoleSelectionPage';
import { TermsPage } from '@/src/pages/public/TermsPage';
import { NotificationsCenterPage } from '@/src/pages/public/NotificationsCenterPage';
import { NotificationSettingsPage } from '@/src/pages/public/NotificationSettingsPage';
import { RouteGuard } from './RouteGuard';

function AuthenticatedRoleSelectionRoute() {
  const { authStatus, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--spotza-warm-white)] px-4">
        <div className="w-full max-w-md">
          <LoadingState label="Restoring your SPOTZA session..." />
        </div>
      </div>
    );
  }

  if (authStatus !== 'authenticated') {
    return <Navigate to={AUTH_ROUTES.SIGN_IN} replace />;
  }

  return <RoleSelectionPage />;
}

/**
 * Modular application router.
 * Coexists public marketing pages (Structure 05) with Driver, Individual Owner,
 * Business Partner, Admin, and Supabase Auth-backed account flows.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website & Marketing Experience (Structure 05) */}
        <Route element={<RouteGuard accessLevel="public" namespace="public" />}>
          <Route element={<PublicLayout />}>
            <Route path={PUBLIC_ROUTES.HOME} element={<HomePage />} />
            <Route
              path={PUBLIC_ROUTES.FIND_PARKING}
              element={<FindParkingPage />}
            />
            <Route
              path={PUBLIC_ROUTES.LIST_YOUR_SPACE}
              element={<ListYourSpacePage />}
            />
            <Route
              path={PUBLIC_ROUTES.BUSINESS_PARTNERS}
              element={<BusinessPartnersPage />}
            />
            <Route
              path={PUBLIC_ROUTES.HOW_IT_WORKS}
              element={<HowItWorksPage />}
            />
            <Route path={PUBLIC_ROUTES.ABOUT} element={<AboutPage />} />
            <Route path={PUBLIC_ROUTES.CONTACT} element={<ContactPage />} />
            <Route path={PUBLIC_ROUTES.FAQ} element={<FAQPage />} />
            <Route
              path={PUBLIC_ROUTES.PRIVACY}
              element={<PrivacyPolicyPage />}
            />
            <Route path={PUBLIC_ROUTES.TERMS} element={<TermsPage />} />
          </Route>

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

        {/* Protected Account Profile Management & Notifications */}
        <Route element={<RouteGuard accessLevel="protected" namespace="public" />}>
          <Route path={AUTH_ROUTES.ACCOUNT} element={<AccountProfilePage />} />
          <Route path="/notifications" element={<NotificationsCenterPage />} />
          <Route path="/notifications/settings" element={<NotificationSettingsPage />} />
        </Route>

        {/* Driver Interface Namespace (Structure 03) */}
        <Route element={<RouteGuard accessLevel="public" namespace="driver" />}>
          <Route path={ROUTE_NAMESPACES.DRIVER} element={<DriverLayout />}>
            <Route index element={<DriverHome />} />
            <Route path="search" element={<ParkingResults />} />
            <Route path="parking/:id" element={<ParkingDetails />} />
            <Route path="parking/:id/preview" element={<BookingPreview />} />
            <Route path="parking/:id/payment" element={<PaymentSelectionPage />} />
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
            <Route path="earnings" element={<OwnerEarningsPage />} />
            <Route
              path="*"
              element={<Navigate to={OWNER_ROUTES.DASHBOARD} replace />}
            />
          </Route>
        </Route>

        {/* Business Partner Namespace (/partner and /business alias, Structure 04) */}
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
            <Route path="earnings" element={<BusinessEarningsPage />} />
            <Route
              path="*"
              element={<Navigate to={BUSINESS_ROUTES.DASHBOARD} replace />}
            />
          </Route>
          <Route
            path={ROUTE_NAMESPACES.BUSINESS_ALIAS}
            element={<BusinessLayout />}
          >
            <Route index element={<BusinessDashboard />} />
            <Route path="profile" element={<BusinessProfile />} />
            <Route path="earnings" element={<BusinessEarningsPage />} />
            <Route
              path="*"
              element={<Navigate to={BUSINESS_ROUTES.ALIAS_DASHBOARD} replace />}
            />
          </Route>
        </Route>

        {/* Admin Namespace (Structure 07/11 — Admin Control Centre & Feature Availability) */}
        <Route
          element={
            <RouteGuard
              accessLevel="protected"
              namespace="admin"
              requiredRole="admin"
            />
          }
        >
          <Route path={ROUTE_NAMESPACES.ADMIN} element={<AdminDashboard />} />
          <Route path={ADMIN_ROUTES.FEATURES} element={<AdminFeatureSettingsPage />} />
          <Route
            path={`${ROUTE_NAMESPACES.ADMIN}/*`}
            element={<Navigate to={ROUTE_NAMESPACES.ADMIN} replace />}
          />
        </Route>

        {/* Safe fallback to public home */}
        <Route path="*" element={<Navigate to={PUBLIC_ROUTES.HOME} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
