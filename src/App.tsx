import React from 'react';
import { StoreShell } from '@/src/components/StoreChrome';
import { WinterAdvisorModal } from '@/src/components/WinterAdvisorModal';
import { StoreProvider, useStore } from '@/src/context/StoreContext';
import { AboutPage } from '@/src/pages/AboutPage';
import { AdminDashboardPage } from '@/src/pages/AdminDashboardPage';
import { AdminLoginPage } from '@/src/pages/AdminLoginPage';
import { AdminOrdersPage } from '@/src/pages/AdminOrdersPage';
import { AdminProductsPage } from '@/src/pages/AdminProductsPage';
import { AdminProfilePage } from '@/src/pages/AdminProfilePage';
import { CartPage } from '@/src/pages/CartPage';
import { CategoryPage } from '@/src/pages/CategoryPage';
import { CheckoutPage } from '@/src/pages/CheckoutPage';
import { ContactPage } from '@/src/pages/ContactPage';
import { HomePage } from '@/src/pages/HomePage';
import { OrderTrackingPage } from '@/src/pages/OrderTrackingPage';
import { ProductDetailPage } from '@/src/pages/ProductDetailPage';
import { SearchPage } from '@/src/pages/SearchPage';
import { WhatsAppConfirmPage } from '@/src/pages/WhatsAppConfirmPage';

function AppRoutes() {
  const { route, adminToken } = useStore();
  const pathname = (route.split('?')[0] || '/').replace(/\/+$/, '') || '/';

  if (pathname === '/admin/login') {
    return (
      <>
        <AdminLoginPage />
        <WinterAdvisorModal />
      </>
    );
  }
  if (pathname === '/admin') {
    return (
      <>
        {adminToken ? <AdminDashboardPage /> : <AdminLoginPage />}
        <WinterAdvisorModal />
      </>
    );
  }
  if (pathname === '/admin/products') {
    return (
      <>
        {adminToken ? <AdminProductsPage /> : <AdminLoginPage />}
        <WinterAdvisorModal />
      </>
    );
  }
  if (pathname === '/admin/orders') {
    return (
      <>
        {adminToken ? <AdminOrdersPage /> : <AdminLoginPage />}
        <WinterAdvisorModal />
      </>
    );
  }
  if (pathname === '/admin/profile') {
    return (
      <>
        {adminToken ? <AdminProfilePage /> : <AdminLoginPage />}
        <WinterAdvisorModal />
      </>
    );
  }

  let storefrontPage: React.ReactNode;

  if (pathname === '/') {
    storefrontPage = <HomePage />;
  } else if (pathname === '/new-arrivals') {
    storefrontPage = <CategoryPage slug="new-arrivals" />;
  } else if (pathname === '/sale') {
    storefrontPage = <CategoryPage slug="sale" />;
  } else if (pathname.startsWith('/category/')) {
    const slug = pathname.slice('/category/'.length) || 'all';
    storefrontPage = <CategoryPage slug={slug} />;
  } else if (pathname === '/category') {
    storefrontPage = <CategoryPage slug="all" />;
  } else if (pathname.startsWith('/product/')) {
    const productId = decodeURIComponent(pathname.slice('/product/'.length));
    storefrontPage = <ProductDetailPage productId={productId} />;
  } else if (pathname === '/search') {
    storefrontPage = <SearchPage />;
  } else if (pathname === '/cart') {
    storefrontPage = <CartPage />;
  } else if (pathname === '/checkout') {
    storefrontPage = <CheckoutPage />;
  } else if (pathname === '/whatsapp-confirm') {
    storefrontPage = <WhatsAppConfirmPage />;
  } else if (pathname === '/track') {
    storefrontPage = <OrderTrackingPage />;
  } else if (pathname === '/about') {
    storefrontPage = <AboutPage />;
  } else if (pathname === '/contact') {
    storefrontPage = <ContactPage />;
  } else {
    storefrontPage = <HomePage />;
  }

  return (
    <>
      <StoreShell>{storefrontPage}</StoreShell>
      <WinterAdvisorModal />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRoutes />
    </StoreProvider>
  );
}
