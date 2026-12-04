import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { notificationsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar(){
  const {isAuthenticated,hasRole,user,logout}=useAuth();
  const {totalItems}=useCart();const navigate=useNavigate();const [unread,setUnread]=useState(0);const [menuOpen,setMenuOpen]=useState(false);
  useEffect(()=>{let alive=true;async function load(){if(!isAuthenticated){if(alive)setUnread(0);return;}try{const result=await notificationsApi.unreadCount();if(alive)setUnread(Number(result?.count||0));}catch{if(alive)setUnread(0);}}load();const timer=setInterval(load,60000);return()=>{alive=false;clearInterval(timer);};},[isAuthenticated]);
  function signOut(){logout();navigate('/');}
  const seller=hasRole('SELLER'),admin=hasRole('ADMIN','SUPER_ADMIN');
  return <header className="site-header"><nav className="site-navbar"><Link className="site-logo" to="/">Shop<span>Ease</span></Link><button className="mobile-nav-toggle" onClick={()=>setMenuOpen(v=>!v)} aria-label="Toggle navigation">☰</button><div className={`site-nav-links ${menuOpen?'open':''}`}>
    <NavLink to="/">Home</NavLink><NavLink to="/products">Shop</NavLink><NavLink to="/cart">Cart <span className="nav-count">{totalItems||0}</span></NavLink>
    {isAuthenticated&&<><NavLink to="/my-orders">My orders</NavLink><NavLink to="/notifications">Notifications{unread>0&&<span className="nav-count alert-count">{unread>99?'99+':unread}</span>}</NavLink></>}
    {seller&&<NavLink to="/seller/dashboard">Seller workspace</NavLink>}
    {!seller&&isAuthenticated&&hasRole('CUSTOMER')&&<NavLink to="/seller/apply">Become a seller</NavLink>}
    {admin&&<NavLink to="/admin/dashboard">Admin</NavLink>}
    {isAuthenticated?<><span className="nav-user">{user?.firstName||user?.email||'Account'}</span><button className="nav-auth-button" onClick={signOut}>Sign out</button></>:<><NavLink to="/login">Sign in</NavLink><Link className="nav-register-button" to="/register">Create account</Link></>}
  </div></nav></header>;
}
