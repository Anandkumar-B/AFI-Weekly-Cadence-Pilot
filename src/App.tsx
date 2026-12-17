import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, canPresent } from './auth';
import { useIsMobile } from './lib/mobile';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Presenter from './pages/Presenter';
import Entry from './pages/Entry';
import Review from './pages/Review';
import Reports from './pages/Reports';
import Admin from './pages/Admin';

function Shell() {
  const { user, logout } = useAuth();
  if (!user) return <Login />;
  // On mobile, location users get only their own dashboard, their points, and (managers) review.
  const mobileLocal = useIsMobile() && !!user.locationCode;
  const present = canPresent(user) && !mobileLocal;
  const canReview = user.role === 'manager' || user.role === 'admin';
  const canEnter = user.role === 'member' || user.role === 'manager' || user.role === 'admin';
  return (
    <>
      <header className="topbar">
        <span className="brand">AFI Weekly Cadence</span>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          {canEnter && <NavLink to="/entry">My points</NavLink>}
          {canReview && <NavLink to="/review">Review</NavLink>}
          {present && <NavLink to="/present">Present</NavLink>}
          {present && <NavLink to="/reports">Reports</NavLink>}
          {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <span className="who">{user.name} <button className="link" onClick={logout}>Sign out</button></span>
      </header>
      <div className="demo-banner">Prototype: demo data only, stored in this browser.</div>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          {canEnter && <Route path="/entry" element={<Entry />} />}
          {canReview && <Route path="/review" element={<Review />} />}
          {present && <Route path="/present" element={<Presenter />} />}
          {present && <Route path="/reports" element={<Reports />} />}
          {user.role === 'admin' && <Route path="/admin" element={<Admin />} />}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return <AuthProvider><HashRouter><Shell /></HashRouter></AuthProvider>;
}
