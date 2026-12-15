import React, { useEffect } from 'react';
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { BUSINESS_INFO } from './data/catalogData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MiniCartDrawer } from './components/MiniCartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { HomePage } from './pages/HomePage';
import { BrandsDirectoryPage } from './pages/BrandsDirectoryPage';
import { BrandDetailPage } from './pages/BrandDetailPage';
import { ListingPage } from './pages/ListingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WishlistPage } from './pages/WishlistPage';
import { CartPage } from './pages/CartPage';
import { AccountPage } from './pages/AccountPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  AboutPage,
  ContactPage,
  FaqsPage,
  PolicyPage,
  ShippingInfoPage,
} from './pages/InfoPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;
  const bg =
    toast.tone === 'error'
      ? 'bg-[#7F1D1D] text-white'
      : toast.tone === 'success'
        ? 'bg-[#1B4332] text-white'
        : 'bg-[#1C1917] text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 text-xs tracking-wide shadow-xl border border-white/15 ${bg}`}
    >
      {toast.message}
    </div>
  );
}

function StoreShell() {
  const { siteContent } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      <ScrollToTop />
      <Navbar />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ListingPage mode="shop" />} />
          <Route path="/brands" element={<BrandsDirectoryPage />} />
          <Route path="/brands/:slug" element={<BrandDetailPage />} />
          <Route path="/category/:slug" element={<ListingPage mode="category" />} />
          <Route path="/collection/:slug" element={<ListingPage mode="collection" />} />
          <Route path="/season/:slug" element={<ListingPage mode="collection" />} />
          <Route path="/search" element={<ListingPage mode="search" />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          {/* Info & Policy Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/shipping-information" element={<ShippingInfoPage />} />
          <Route
            path="/returns-exchanges"
            element={
              <PolicyPage
                title="Returns & Exchanges"
                body={siteContent.returnPolicy}
              />
            }
          />
          <Route path="/faqs" element={<FaqsPage />} />
          <Route
            path="/privacy-policy"
            element={
              <PolicyPage
                title="Privacy Policy"
                body={
                  'IMPRESSION UAE collects only the personal information required to fulfill your orders, save your UAE delivery preferences, and provide order tracking.\n\nCustomer addresses, phone numbers, and order histories are strictly restricted to your authenticated account and authorized store fulfillment administrators. We never sell or share customer details with third-party marketers.'
                }
              />
            }
          />
          <Route
            path="/terms-conditions"
            element={
              <PolicyPage
                title="Terms and Conditions"
                body={
                  'All product prices on IMPRESSION are displayed in UAE Dirhams (AED). Orders placed with Cash on Delivery are confirmed prior to dispatch across the United Arab Emirates.\n\nStitched measurements may vary slightly by Pakistani fashion house; please consult each brand’s Size Guide before ordering.'
                }
              />
            }
          />
          <Route
            path="/refund-policy"
            element={
              <PolicyPage
                title="Refund Policy"
                body={`${siteContent.returnPolicy}\n\nApproved refunds for Cash on Delivery orders are issued via UAE bank transfer or store credit within 5–7 business days following quality inspection.`}
              />
            }
          />

          {/* 404 Fallback */}
          <Route
            path="*"
            element={
              <div className="max-w-xl mx-auto px-6 py-24 text-center">
                <p className="text-xs uppercase tracking-widest text-[#B08D57] mb-2">
                  404
                </p>
                <h1 className="font-display text-4xl text-[#1C1917] mb-3">
                  Page Not Found
                </h1>
                <p className="text-sm text-[#6B6258] mb-6">
                  The page you requested could not be found. Return to our curated storefront below.
                </p>
                <Link
                  to="/"
                  className="inline-block px-7 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
                >
                  Return Home
                </Link>
              </div>
            }
          />
        </Routes>
      </main>

      <Footer />

      {/* Overlays & Modals */}
      <MiniCartDrawer />
      <QuickViewModal />
      <SizeGuideModal />
      <ToastBanner />

      {/* Official WhatsApp Floating Button */}
      <a
        href={BUSINESS_INFO.whatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with IMPRESSION on WhatsApp"
        title={`WhatsApp Support: ${BUSINESS_INFO.whatsappDisplay}`}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-[#1B4332] text-white px-4 py-3 shadow-lg hover:bg-[#143326] transition-boutique text-xs font-medium tracking-wider uppercase"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BrowserRouter>
          <StoreShell />
        </BrowserRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}
