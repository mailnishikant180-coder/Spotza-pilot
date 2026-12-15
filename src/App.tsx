import { RoleProvider } from '@/src/app/RoleContext';
import { DriverStateProvider } from '@/src/pages/driver/context/DriverStateContext';
import { AppRouter } from '@/src/router';

export default function App() {
  return (
    <RoleProvider>
      <DriverStateProvider>
        <AppRouter />
      </DriverStateProvider>
    </RoleProvider>
  );
}
