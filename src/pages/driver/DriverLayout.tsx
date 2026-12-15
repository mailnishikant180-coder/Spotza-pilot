import { Outlet } from 'react-router-dom';
import { DriverBottomNavigation } from './components/DriverBottomNavigation';
import { DriverHeader } from './components/DriverHeader';
import { DriverStateProvider } from './context/DriverStateContext';

export function DriverLayout() {
  return (
    <DriverStateProvider>
      <div className="min-h-screen bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
        <DriverHeader />
        <main className="pb-24 md:pb-12">
          <Outlet />
        </main>
        <DriverBottomNavigation />
      </div>
    </DriverStateProvider>
  );
}
