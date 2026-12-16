/**
 * Reserved route base namespaces for SPOTZA interfaces.
 */
export const ROUTE_NAMESPACES = {
  PUBLIC: '/',
  DRIVER: '/driver',
  INDIVIDUAL_OWNER: '/owner',
  BUSINESS_PARTNER: '/partner',
  BUSINESS_ALIAS: '/business',
  ADMIN: '/admin',
} as const;

/**
 * Public marketing website routes (Structure 05).
 */
export const PUBLIC_ROUTES = {
  HOME: '/',
  FIND_PARKING: '/find-parking',
  LIST_YOUR_SPACE: '/list-your-space',
  BUSINESS_PARTNERS: '/business-partners',
  HOW_IT_WORKS: '/how-it-works',
  ABOUT: '/about',
  CONTACT: '/contact',
  FAQ: '/faq',
  PRIVACY: '/privacy',
  TERMS: '/terms',
} as const;

/**
 * Authentication-ready entry routes prepared for Structure 07 integration.
 */
export const AUTH_ROUTES = {
  SIGN_IN: '/auth',
  ROLE_SELECTION: '/role-selection',
  ACCOUNT: '/account',
} as const;

/**
 * Driver interface routes under /driver namespace.
 */
export const DRIVER_ROUTES = {
  HOME: '/driver',
  SEARCH: '/driver/search',
  DETAILS: '/driver/parking/:id',
  BOOKING_PREVIEW: '/driver/parking/:id/preview',
  PAYMENT: '/driver/parking/:id/payment',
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
  EARNINGS: '/owner/earnings',
} as const;

/**
 * Business Partner interface routes under /partner and /business namespaces.
 */
export const BUSINESS_ROUTES = {
  DASHBOARD: '/partner',
  PROFILE: '/partner/profile',
  EARNINGS: '/partner/earnings',
  ALIAS_DASHBOARD: '/business',
  ALIAS_PROFILE: '/business/profile',
  ALIAS_EARNINGS: '/business/earnings',
} as const;

/**
 * Admin interface routes under /admin namespace (Structure 07 & 11).
 */
export const ADMIN_ROUTES = {
  DASHBOARD: '/admin',
  FEATURES: '/admin/features',
} as const;

/**
 * Protected notification inbox and preferences routes.
 */
export const NOTIFICATION_ROUTES = {
  INBOX: '/notifications',
  SETTINGS: '/notifications/settings',
} as const;

/**
 * Temporary development verification routes isolated from production public pages.
 */
export const DEV_ROUTES = {
  COMPONENT_SHOWCASE: '/dev/components',
} as const;
