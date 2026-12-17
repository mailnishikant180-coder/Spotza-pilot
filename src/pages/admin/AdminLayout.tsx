import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import { RoleSwitcherModal } from '@/src/app/RoleSwitcherModal';
import { DashboardSidebarShell } from '@/src/components';
import { ADMIN_NAV_ITEMS } from '@/src/constants/navigation';
import {
  hasAdminPermission,
  resolveAdminAccessContext,
} from '@/src/constants/permissions';
import { ADMIN_ROUTES, AUTH_ROUTES } from '@/src/constants/routes';

export function AdminLayout() {
  const navigate = useNavigate();
  const { authUser, enabledRoles, isLiveBackend, signOut } = useAuth();
  const { resetRoleSessionForFreshLaunch } = useRole();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const adminContext = resolveAdminAccessContext(authUser, enabledRoles);
  const visibleNavItems = ADMIN_NAV_ITEMS.filter((item) =>
    hasAdminPermission(adminContext, item.requiredPermission)
  );

  const handleSignOut = async () => {
    resetRoleSessionForFreshLaunch();
    await signOut();
    navigate(AUTH_ROUTES.SIGN_IN);
  };

  return (
    <>
      <DashboardSidebarShell
        workspaceTitle="Admin Command Centre"
        roleLabel={adminContext.tierLabel ?? 'Admin'}
        statusText={isLiveBackend ? 'Supabase Auth Active' : 'Demo Admin'}
        navItems={visibleNavItems}
        homePath={ADMIN_ROUTES.DASHBOARD}
        userDisplayName={adminContext.tierLabel ?? 'Admin'}
        userEmail={authUser?.email ?? 'admin@spotza.pilot'}
        webOnly={true}
        onOpenRoleSwitcher={() => setIsRoleModalOpen(true)}
        onSignOut={handleSignOut}
      >
        <Outlet />
      </DashboardSidebarShell>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </>
  );
}
