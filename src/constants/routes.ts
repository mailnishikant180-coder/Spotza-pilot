/**
 * Reserved route base namespaces for SPOTZA interfaces.
 */
export const ROUTE_NAMESPACES = {
  PUBLIC: '/',
  DRIVER: '/driver',
  INDIVIDUAL_OWNER: '/owner',
  BUSINESS_PARTNER: '/partner',
  ADMIN: '/admin',
} as const;

/**
 * Authentication-ready entry routes prepared for Structure 07 integration.
 */
export const AUTH_ROUTES = {
  SIGN_IN: '/auth',
  ROLE_SELECTION: '/role-selection',
} as const;

/**
 * Driver interface routes under /driver namespace.
 */
export const DRIVER_ROUTES = {
  HOME: '/driver',
  SEARCH: '/driver/search',
  DETAILS: '/driver/parking/:id',
  BOOKING_PREVIEW: '/driver/parking/:id/preview',
  BOOKINGS: '/driver/bookings',
  SAVED: '/driver/saved',
  VEHICLES: '/driver/vehicles',
  PROFILE: '/driver/profile',
} as const;

/**
 * Individual Owner interface routes under /owner namespace.
 */
export const OWNER_ROUTES = {
  DASHBOARD: '/owner',
  PROFILE: '/owner/profile',
} as const;

/**
 * Business Partner interface routes under /partner namespace.
 */
export const BUSINESS_ROUTES = {
  DASHBOARD: '/partner',
  PROFILE: '/partner/profile',
} as const;

/**
 * Temporary development verification routes isolated from production public pages.
 */
export const DEV_ROUTES = {
  COMPONENT_SHOWCASE: '/dev/components',
} as const;
