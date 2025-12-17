import { DashboardProvider, useDashboard } from './DashboardContext';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';

function AppInner() {
  const { user } = useDashboard();
  return user ? <Dashboard /> : <LoginPage />;
}

function App() {
  return (
    <DashboardProvider>
      <AppInner />
    </DashboardProvider>
  );
}

export default App;
