import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navigation = [
  { title: 'MAIN MENU', links: [
    { name: 'Dashboard', path: '/admin/dashboard', icon: '📊' },
    { name: 'Platform operations', path: '/admin/operations', icon: '⚙️' },
    { name: 'Notifications', path: '/admin/inventory-notifications', icon: '🔔' },
  ]},
  { title: 'BUSINESS MANAGEMENT', links: [
    { name: 'Products', path: '/admin/products', icon: '🛍️' },
    { name: 'Categories', path: '/admin/categories', icon: '🗂️' },
    { name: 'Inventory', path: '/admin/inventory', icon: '🏪' },
    { name: 'Orders & delivery', path: '/admin/orders', icon: '📦' },
    { name: 'Payments', path: '/admin/payments', icon: '💳' },
  ]},
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const displayName = user?.firstName || user?.email || 'Administrator';

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="admin-layout">
      <style>{`
        * { box-sizing: border-box; }
        .admin-layout { min-height:100vh; background:#f4f7fc; font-family:Arial,sans-serif; color:#172554; }
        .admin-sidebar { position:fixed; inset:0 auto 0 0; width:255px; height:100vh; background:#101a35; color:#fff; padding:28px 18px; z-index:1000; overflow-y:auto; transition:transform .25s ease; }
        .admin-brand { font-size:25px; font-weight:800; margin:0 0 36px; padding-left:10px; color:#fff; }
        .admin-brand span { color:#f97316; }
        .admin-nav-title { color:#94a3b8; font-size:11px; font-weight:700; letter-spacing:1.2px; margin:26px 10px 12px; }
        .admin-nav-link { display:flex; align-items:center; gap:13px; padding:12px 14px; margin-bottom:6px; border-radius:9px; color:#cbd5e1; text-decoration:none; font-size:14px; transition:background .2s ease; }
        .admin-nav-link:hover,.admin-nav-link.active { background:#1d4ed8; color:white; }
        .admin-nav-icon { font-size:18px; width:22px; }
        .admin-main { margin-left:255px; min-height:100vh; }
        .admin-topbar { min-height:75px; background:white; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:0 35px; border-bottom:1px solid #e5eaf2; }
        .admin-topbar h2 { font-size:19px; margin:0; }
        .admin-profile { display:flex; align-items:center; gap:12px; font-size:14px; font-weight:600; }
        .admin-avatar { width:38px; height:38px; flex:0 0 38px; border-radius:50%; background:#dbeafe; display:flex; align-items:center; justify-content:center; color:#1d4ed8; font-weight:800; }
        .admin-logout { border:1px solid #dbe3ef; background:#fff; border-radius:8px; padding:9px 12px; cursor:pointer; color:#334155; font-weight:600; }
        .admin-content { padding:30px; }
        .admin-mobile-menu { display:none; border:0; background:none; font-size:25px; cursor:pointer; color:#172554; }
        @media(max-width:900px){ .admin-sidebar { transform:translateX(-100%); } .admin-sidebar.open { transform:translateX(0); box-shadow:12px 0 35px #0f172a33; } .admin-main { margin-left:0; } .admin-topbar { padding:0 18px; } .admin-mobile-menu { display:block; } .admin-content { padding:18px; } }
        @media(max-width:480px){ .admin-profile span { display:none; } .admin-topbar { min-height:64px; } }
      `}</style>
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">Shop<span>Ease</span></div>
        {navigation.map(section => (
          <div key={section.title}>
            <div className="admin-nav-title">{section.title}</div>
            {section.links.map(link => (
              <NavLink key={link.path} to={link.path} onClick={() => setSidebarOpen(false)} className={({isActive}) => `admin-nav-link ${isActive ? 'active' : ''}`}>
                <span className="admin-nav-icon">{link.icon}</span>{link.name}
              </NavLink>
            ))}
          </div>
        ))}
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div style={{display:'flex',alignItems:'center',gap:15}}>
            <button className="admin-mobile-menu" onClick={() => setSidebarOpen(v => !v)} aria-label="Toggle admin menu">☰</button>
            <h2>Admin Panel</h2>
          </div>
          <div className="admin-profile">
            <div className="admin-avatar">{String(displayName).charAt(0).toUpperCase()}</div>
            <span>{displayName}</span>
            <button className="admin-logout" onClick={signOut}>Sign out</button>
          </div>
        </header>
        <section className="admin-content"><Outlet /></section>
      </main>
    </div>
  );
}
