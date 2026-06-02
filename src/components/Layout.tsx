import { NavLink, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__logo">PDC</span>
          <div>
            <h1 className="app-header__title">Project Management</h1>
            <p className="app-header__subtitle">Schedule & production tracking</p>
          </div>
        </div>
        <nav className="app-nav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Home
          </NavLink>
          <NavLink
            to="/schedule"
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Schedule
          </NavLink>
          <NavLink
            to="/holidays"
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Public Holidays
          </NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        PDC Project Management · Schedule module
      </footer>
    </div>
  );
}
