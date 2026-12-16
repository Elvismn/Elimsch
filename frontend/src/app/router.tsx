import { Navigate, createBrowserRouter, RouterProvider } from 'react-router-dom';

import { AppShell } from '@/components/layout/AppShell';
import { SplashScreen } from '@/components/feedback/SplashScreen';
import { GuestOnlyRoute, ProtectedRoute, RoleGate } from '@/features/auth/guards';
import { useAuth } from '@/features/auth/context';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { CodriverHome } from '@/features/codriver/pages/CodriverHome';
import { DriverHome } from '@/features/driver/pages/DriverHome';
import { DriverFuel } from '@/features/driver/pages/DriverFuel';
import { TripsListPage } from '@/features/admin/trips/pages/TripsListPage';
import { TripDetailPage } from '@/features/admin/trips/pages/TripDetailPage';
import { UsersListPage } from '@/features/admin/users/pages/UsersListPage';
import { ParentsListPage } from '@/features/admin/parents/pages/ParentsListPage';
import { ParentDetailPage } from '@/features/admin/parents/pages/ParentDetailPage';
import { VehiclesListPage } from '@/features/admin/vehicles/pages/VehiclesListPage';
import { RoutesListPage } from '@/features/admin/routes/pages/RoutesListPage';
import { StudentsListPage } from '@/features/admin/students/pages/StudentsListPage';
import { StudentDetailPage } from '@/features/admin/students/pages/StudentDetailPage';
import { FuelLogsPage } from '@/features/admin/fuel/pages/FuelLogsPage';
import { Forbidden } from '@/pages/Forbidden';
import { NotFound } from '@/pages/NotFound';
import { roleLanding } from '@/lib/roleLanding';
import { PATH } from './routePaths';

function RootRedirect() {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <SplashScreen />;
  if (!user) return <Navigate to={PATH.LOGIN} replace />;
  return <Navigate to={roleLanding(user.role)} replace />;
}

const router = createBrowserRouter([
  { path: PATH.LOGIN, element: <GuestOnlyRoute><LoginPage /></GuestOnlyRoute> },
  { path: PATH.ROOT, element: <RootRedirect /> },

  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { path: PATH.CODRIVER_HOME, element: <RoleGate roles={['co-driver']}><CodriverHome /></RoleGate> },
      { path: PATH.DRIVER_HOME, element: <RoleGate roles={['driver']}><DriverHome /></RoleGate> },
      { path: PATH.DRIVER_FUEL, element: <RoleGate roles={['driver']}><DriverFuel /></RoleGate> },

      { path: PATH.ADMIN_TRIPS, element: <RoleGate roles={['admin']}><TripsListPage /></RoleGate> },
      { path: PATH.ADMIN_TRIP_DETAIL, element: <RoleGate roles={['admin']}><TripDetailPage /></RoleGate> },
      { path: PATH.ADMIN_USERS, element: <RoleGate roles={['admin']}><UsersListPage /></RoleGate> },
      { path: PATH.ADMIN_PARENTS, element: <RoleGate roles={['admin']}><ParentsListPage /></RoleGate> },
      { path: PATH.ADMIN_PARENT_DETAIL, element: <RoleGate roles={['admin']}><ParentDetailPage /></RoleGate> },
      { path: PATH.ADMIN_VEHICLES, element: <RoleGate roles={['admin']}><VehiclesListPage /></RoleGate> },
      { path: PATH.ADMIN_ROUTES, element: <RoleGate roles={['admin']}><RoutesListPage /></RoleGate> },
      { path: PATH.ADMIN_STUDENTS, element: <RoleGate roles={['admin']}><StudentsListPage /></RoleGate> },
      { path: PATH.ADMIN_STUDENT_DETAIL, element: <RoleGate roles={['admin']}><StudentDetailPage /></RoleGate> },
      { path: PATH.ADMIN_FUEL, element: <RoleGate roles={['admin']}><FuelLogsPage /></RoleGate> },
    ],
  },

  { path: PATH.FORBIDDEN, element: <Forbidden /> },
  { path: '*', element: <NotFound /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}