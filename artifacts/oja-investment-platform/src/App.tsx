import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { RequireAdmin } from '@/components/admin/RequireAdmin';
import { AdminShell } from '@/components/layout/AdminShell';
import { AppShell } from '@/components/layout/AppShell';
import { Providers } from '@/contexts/Providers';
import Activity from '@/pages/activity';
import AdminAssetDetail from '@/pages/admin/asset-detail';
import AdminAssets from '@/pages/admin/assets';
import AdminAudit from '@/pages/admin/audit';
import AdminDashboard from '@/pages/admin/dashboard';
import AdminUsers from '@/pages/admin/users';
import Documents from '@/pages/documents';
import Login from '@/pages/login';
import Onboard from '@/pages/onboard';
import Market from '@/pages/market';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import Settings from '@/pages/settings';
import Wallet from '@/pages/wallet';

function isAdminPath(location: string) {
  return location === '/admin' || location.startsWith('/admin/');
}

function Router() {
  const [location] = useLocation();
  return (
    <ErrorBoundary resetKey={location}>
      {isAdminPath(location) ? (
        <RequireAdmin>
          <AdminShell>
            <Switch>
              <Route path="/admin" component={AdminDashboard} />
              <Route path="/admin/assets/:id" component={AdminAssetDetail} />
              <Route path="/admin/assets" component={AdminAssets} />
              <Route path="/admin/users" component={AdminUsers} />
              <Route path="/admin/audit" component={AdminAudit} />
              <Route component={NotFound} />
            </Switch>
          </AdminShell>
        </RequireAdmin>
      ) : (
        <Switch>
          <Route path="/login" component={Login} />
          <Route path="/onboard" component={Onboard} />
          <Route>
            <AppShell>
              <Switch>
                <Route path="/" component={Overview} />
                <Route path="/market" component={Market} />
                <Route path="/wallet" component={Wallet} />
                <Route path="/activity" component={Activity} />
                <Route path="/documents" component={Documents} />
                <Route path="/settings" component={Settings} />
                <Route component={NotFound} />
              </Switch>
            </AppShell>
          </Route>
        </Switch>
      )}
    </ErrorBoundary>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Providers>
        <Router />
      </Providers>
    </WouterRouter>
  );
}

export default App;
