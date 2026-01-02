import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import PRList from './pages/pr/PRList';
import PRDetail from './pages/pr/PRDetail';
import PRCreate from './pages/pr/PRCreate';
import POList from './pages/po/POList';
import PODetail from './pages/po/PODetail';
import POCreate from './pages/po/POCreate';
import SupplierList from './pages/supplier/SupplierList';
import ItemList from './pages/item/ItemList';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="prs" element={<PRList />} />
          <Route path="prs/new" element={<PRCreate />} />
          <Route path="prs/:id" element={<PRDetail />} />
          <Route path="pos" element={<POList />} />
          <Route path="pos/new" element={<POCreate />} />
          <Route path="pos/:id" element={<PODetail />} />
          <Route path="suppliers" element={<SupplierList />} />
          <Route path="items" element={<ItemList />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;

