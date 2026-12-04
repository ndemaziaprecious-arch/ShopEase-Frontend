import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';
import HomePage from './pages/customer/HomePage';
import ProductsPage from './pages/customer/ProductsPage';
import ProductDetailsPage from './pages/customer/ProductDetailsPage';
import CartPage from './pages/customer/CartPage';
import RegisterPage from './pages/customer/RegisterPage';
import LoginPage from './pages/customer/LoginPage';
import ForgotPasswordPage from './pages/customer/ForgotPasswordPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderConfirmationPage from './pages/customer/OrderConfirmationPage';
import MyOrdersPage from './pages/customer/MyOrdersPage';
import OrderDetailsPage from './pages/customer/OrderDetailsPage';
import NotificationsPage from './pages/customer/NotificationsPage';
import SellerApplyPage from './pages/seller/SellerApplyPage';
import SellerWorkspace from './pages/SellerWorkspace';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInventoryNotificationsPage from './pages/admin/AdminInventoryNotificationsPage';
import AdminOperationsPage from './pages/admin/AdminOperationsPage';

function App(){
  const location=useLocation();
  const isAdmin=location.pathname.startsWith('/admin');
  return <>
    {!isAdmin&&<Navbar/>}
    <Routes>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/products" element={<ProductsPage/>}/>
      <Route path="/products/:id" element={<ProductDetailsPage/>}/>
      <Route path="/cart" element={<CartPage/>}/>
      <Route path="/register" element={<RegisterPage/>}/>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
      <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage/>}/>

      <Route element={<ProtectedRoute roles={['CUSTOMER']}/> }>
        <Route path="/checkout" element={<CheckoutPage/>}/>
        <Route path="/my-orders" element={<MyOrdersPage/>}/>
        <Route path="/my-orders/:orderId" element={<OrderDetailsPage/>}/>
        <Route path="/seller/apply" element={<SellerApplyPage/>}/>
      </Route>
      <Route element={<ProtectedRoute/>}>
        <Route path="/notifications" element={<NotificationsPage/>}/>
      </Route>
      <Route element={<ProtectedRoute roles={['SELLER']}/> }>
        <Route path="/seller/dashboard" element={<SellerWorkspace/>}/>
      </Route>
      <Route element={<ProtectedRoute roles={['ADMIN','SUPER_ADMIN']}/> }>
        <Route path="/admin" element={<AdminLayout/>}>
          <Route index element={<Navigate to="dashboard" replace/>}/>
          <Route path="dashboard" element={<Dashboard/>}/>
          <Route path="products" element={<AdminProductsPage/>}/>
          <Route path="orders" element={<AdminOrdersPage/>}/>
          <Route path="payments" element={<AdminPaymentsPage/>}/>
          <Route path="inventory" element={<AdminInventoryPage/>}/>
          <Route path="categories" element={<AdminCategoriesPage/>}/>
          <Route path="operations" element={<AdminOperationsPage/>}/>
          <Route path="inventory-notifications" element={<AdminInventoryNotificationsPage/>}/>
        </Route>
      </Route>
      <Route path="*" element={<main className="page-shell"><div className="panel"><h1>Page not found</h1><p>The page you requested does not exist.</p><a className="button button-primary" href="/">Return home</a></div></main>}/>
    </Routes>
  </>;
}
export default App;
