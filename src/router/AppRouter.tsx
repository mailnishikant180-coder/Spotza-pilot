import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { LoadingState } from '@/src/components';
import {
  AUTH_ROUTES,
  DEV_ROUTES,
  NOTIFICATION_ROUTES,
  PUBLIC_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';
import { BusinessLayout } from '@/src/pages/business-partner/BusinessLayout';
import { DriverLayout } from '@/src/pages/driver/DriverLayout';
import { OwnerLayout } from '@/src/pages/individual-owner/OwnerLayout';
import { PublicLayout } from '@/src/pages/public/PublicLayout';
import { AdminLayout } from '@/src/pages/admin/AdminLayout';
import { RouteGuard } from './RouteGuard';

const AdminDashboard = lazy(() =>
  import('@/src/pages/admin/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  }))
);
const AdminFeatureSettingsPage = lazy(() =>
  import('@/src/pages/admin/AdminFeatureSettingsPage').then((m) => ({
    default: m.AdminFeatureSettingsPage,
  }))
);
const BusinessDashboard = lazy(() =>
  import('@/src/pages/business-partner/BusinessDashboard').then((m) => ({
    default: m.BusinessDashboard,
  }))
);
const BusinessEarningsPage = lazy(() =>
  import('@/src/pages/business-partner/BusinessEarningsPage').then((m) => ({
    default: m.BusinessEarningsPage,
  }))
);
const BusinessProfile = lazy(() =>
  import('@/src/pages/business-partner/BusinessProfile').then((m) => ({
    default: m.BusinessProfile,
  }))
);
const BookingPreview = lazy(() =>
  import('@/src/pages/driver/pages/BookingPreview').then((m) => ({
    default: m.BookingPreview,
  }))
);
const PaymentSelectionPage = lazy(() =>
  import('@/src/pages/driver/pages/PaymentSelectionPage').then((m) => ({
    default: m.PaymentSelectionPage,
  }))
);
const DriverHome = lazy(() =>
  import('@/src/pages/driver/pages/DriverHome').then((m) => ({
    default: m.DriverHome,
  }))
);
const DriverProfile = lazy(() =>
  import('@/src/pages/driver/pages/DriverProfile').then((m) => ({
    default: m.DriverProfile,
  }))
);
const MyBookings = lazy(() =>
  import('@/src/pages/driver/pages/MyBookings').then((m) => ({
    default: m.MyBookings,
  }))
);
const ParkingDetails = lazy(() =>
  import('@/src/pages/driver/pages/ParkingDetails').then((m) => ({
    default: m.ParkingDetails,
  }))
);
const ParkingResults = lazy(() =>
  import('@/src/pages/driver/pages/ParkingResults').then((m) => ({
    default: m.ParkingResults,
  }))
);
const SavedParking = lazy(() =>
  import('@/src/pages/driver/pages/SavedParking').then((m) => ({
    default: m.SavedParking,
  }))
);
const VehicleManagement = lazy(() =>
  import('@/src/pages/driver/pages/VehicleManagement').then((m) => ({
    default: m.VehicleManagement,
  }))
);
const OwnerDashboard = lazy(() =>
  import('@/src/pages/individual-owner/OwnerDashboard').then((m) => ({
    default: m.OwnerDashboard,
  }))
);
const OwnerEarningsPage = lazy(() =>
  import('@/src/pages/individual-owner/OwnerEarningsPage').then((m) => ({
    default: m.OwnerEarningsPage,
  }))
);
const OwnerProfile = lazy(() =>
  import('@/src/pages/individual-owner/OwnerProfile').then((m) => ({
    default: m.OwnerProfile,
  }))
);
const AboutPage = lazy(() =>
  import('@/src/pages/public/AboutPage').then((m) => ({
    default: m.AboutPage,
  }))
);
const AccountProfilePage = lazy(() =>
  import('@/src/pages/public/AccountProfilePage').then((m) => ({
    default: m.AccountProfilePage,
  }))
);
const AuthEntryPlaceholderPage = lazy(() =>
  import('@/src/pages/public/AuthEntryPlaceholderPage').then((m) => ({
    default: m.AuthEntryPlaceholderPage,
  }))
);
const BusinessPartnersPage = lazy(() =>
  import('@/src/pages/public/BusinessPartnersPage').then((m) => ({
    default: m.BusinessPartnersPage,
  }))
);
const ComponentShowcasePage = lazy(() =>
  import('@/src/pages/public/ComponentShowcasePage').then((m) => ({
    default: m.ComponentShowcasePage,
  }))
);
const ContactPage = lazy(() =>
  import('@/src/pages/public/ContactPage').then((m) => ({
    default: m.ContactPage,
  }))
);
const FAQPage = lazy(() =>
  import('@/src/pages/public/FAQPage').then((m) => ({
    default: m.FAQPage,
  }))
);
const FindParkingPage = lazy(() =>
  import('@/src/pages/public/FindParkingPage').then((m) => ({
    default: m.FindParkingPage,
  }))
);
const HomePage = lazy(() =>
  import('@/src/pages/public/HomePage').then((m) => ({
    default: m.HomePage,
  }))
);
const HowItWorksPage = lazy(() =>
  import('@/src/pages/public/HowItWorksPage').then((m) => ({
    default: m.HowItWorksPage,
  }))
);
const ListYourSpacePage = lazy(() =>
  import('@/src/pages/public/ListYourSpacePage').then((m) => ({
    default: m.ListYourSpacePage,
  }))
);
const NotFoundPage = lazy(() =>
  import('@/src/pages/public/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
  }))
);
const NotificationsCenterPage = lazy(() =>
  import('@/src/pages/public/NotificationsCenterPage').then((m) => ({
    default: m.NotificationsCenterPage,
  }))
);
const NotificationSettingsPage = lazy(() =>
  import('@/src/pages/public/NotificationSettingsPage').then((m) => ({
    default: m.NotificationSettingsPage,
  }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/src/pages/public/PrivacyPolicyPage').then((m) => ({
    default: m.PrivacyPolicyPage,
  }))
);
const RoleSelectionPage = lazy(() =>
  import('@/src/pages/public/RoleSelectionPage').then((m) => ({
    default: m.RoleSelectionPage,
  }))
);
const TermsPage = lazy(() =>
  import('@/src/pages/public/TermsPage').then((m) => ({
    default: m.TermsPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[var(--spotza-warm-white)] px-4">
      <div className="w-full max-w-md">
        <LoadingState label="Loading SPOTZA view..." />
      </div>
    </div>
  );
}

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
 * Modular application router with route-level code splitting.
 * Coexists public marketing pages (Structure 05) with Driver, Individual Owner,
 * Business Partner, Admin, Notifications, and Supabase Auth-backed account flows.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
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
            <Route
              path={NOTIFICATION_ROUTES.INBOX}
              element={<NotificationsCenterPage />}
            />
            <Route
              path={NOTIFICATION_ROUTES.SETTINGS}
              element={<NotificationSettingsPage />}
            />
          </Route>

          {/* Driver Interface Namespace (Structure 03) */}
          <Route element={<RouteGuard accessLevel="public" namespace="driver" />}>
            <Route path={ROUTE_NAMESPACES.DRIVER} element={<DriverLayout />}>
              <Route index element={<DriverHome />} />
              <Route path="search" element={<ParkingResults />} />
              <Route path="parking/:id" element={<ParkingDetails />} />
              <Route path="parking/:id/preview" element={<BookingPreview />} />
              <Route
                path="parking/:id/payment"
                element={<PaymentSelectionPage />}
              />
              <Route path="bookings" element={<MyBookings />} />
              <Route path="saved" element={<SavedParking />} />
              <Route path="vehicles" element={<VehicleManagement />} />
              <Route path="profile" element={<DriverProfile />} />
              <Route path="*" element={<NotFoundPage />} />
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
              <Route path="*" element={<NotFoundPage />} />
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
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route
              path={ROUTE_NAMESPACES.BUSINESS_ALIAS}
              element={<BusinessLayout />}
            >
              <Route index element={<BusinessDashboard />} />
              <Route path="profile" element={<BusinessProfile />} />
              <Route path="earnings" element={<BusinessEarningsPage />} />
              <Route path="*" element={<NotFoundPage />} />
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
            <Route path={ROUTE_NAMESPACES.ADMIN} element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="features" element={<AdminFeatureSettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          {/* 404 Not Found fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
