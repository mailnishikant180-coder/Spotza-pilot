/**
 * Reserved route base namespaces for SPOTZA interfaces.
 * Feature routes for each namespace will be implemented in subsequent structures.
 */
export const ROUTE_NAMESPACES = {
  PUBLIC: '/',
  DRIVER: '/driver',
  INDIVIDUAL_OWNER: '/owner',
  BUSINESS_PARTNER: '/partner',
  ADMIN: '/admin',
} as const;
