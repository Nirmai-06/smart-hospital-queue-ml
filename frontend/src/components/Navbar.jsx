import { NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <NavLink to="/" className="nav-brand">
          🏥 <span>Hospital<span className="accent">Queue</span></span>
        </NavLink>
        <div className="nav-links">
          <NavLink to="/"          end className={({ isActive }) => isActive ? 'active' : ''}>Home</NavLink>
          <NavLink to="/hospitals"     className={({ isActive }) => isActive ? 'active' : ''}>Hospitals</NavLink>
          <NavLink to="/emergency"     className={({ isActive }) => isActive ? 'active' : ''}>🚨 Emergency</NavLink>
          <NavLink to="/dashboard"     className={({ isActive }) => isActive ? 'active' : ''}>Dashboard</NavLink>
        </div>
      </div>
    </nav>
  );
}
