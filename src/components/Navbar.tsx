import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ALL_CATEGORIES, ALL_COLLECTIONS, ALL_SEASONS } from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import logoImg from '../assets/images/logo.png';

const POPULAR_SEARCHES = ['Sapphire', 'Unstitched Lawn', 'Luxury Pret', 'Maria B', 'Velvet', 'Co-Ord Sets'];

export function Navbar() {
  const {
    siteContent,
    products,
    brands,
    cartCount,
    wishlistIds,
    user,
    isAdmin,
    setMiniCartOpen,
  } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<'women' | 'collections' | 'seasons' | null>('women');
  const [activeDropdown, setActiveDropdown] = useState<'women' | 'collections' | 'brands' | null>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setActiveDropdown(null);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  const currentAnnouncement =
    siteContent.announcements[announcementIdx % Math.max(1, siteContent.announcements.length)] ||
    'COD Available Across UAE';

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { products: [], brands: [] };
    const matchedBrands = brands
      .filter((b) => b.name.toLowerCase().includes(q))
      .slice(0, 4);
    const matchedProducts = products
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.collectionTags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 5);
    return { products: matchedProducts, brands: matchedBrands };
  }, [searchQuery, products, brands]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6DFD5]">
      {/* Slim Dismissible Announcement Bar */}
      {!bannerDismissed && (
        <div className="bg-[#1C1917] text-[#FAF8F5] text-xs px-4 h-9 flex items-center justify-between">
          <div className="w-6 hidden sm:block" />
          <div className="flex items-center gap-3 overflow-hidden">
            {siteContent.announcements.length > 1 && (
              <button
                type="button"
                aria-label="Previous announcement"
                onClick={() =>
                  setAnnouncementIdx((prev) =>
                    (prev - 1 + siteContent.announcements.length) % siteContent.announcements.length
                  )
                }
                className="text-[#D6CEC2] hover:text-white transition-boutique cursor-pointer hidden sm:inline"
              >
                ‹
              </button>
            )}
            <p className="truncate tracking-wide text-[11px] sm:text-xs font-normal">
              {currentAnnouncement}
            </p>
            {siteContent.announcements.length > 1 && (
              <button
                type="button"
                aria-label="Next announcement"
                onClick={() =>
                  setAnnouncementIdx((prev) => (prev + 1) % siteContent.announcements.length)
                }
                className="text-[#D6CEC2] hover:text-white transition-boutique cursor-pointer hidden sm:inline"
              >
                ›
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setBannerDismissed(true)}
            className="text-[#D6CEC2] hover:text-white p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Header Row */}
      <div className="max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-1 sm:gap-4">
        {/* Left: Mobile Drawer Button + Brand Wordmark */}
        <div className="flex items-center gap-1 sm:gap-3 min-w-0">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-1.5 sm:p-2 text-[#1C1917] hover:text-[#B08D57] transition-boutique cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/"
            className="flex items-center gap-1.5 sm:gap-2.5 group min-w-0"
          >
            <img
              src={logoImg}
              alt="IMPRESSION Logo"
              className="w-6 h-6 sm:w-10 sm:h-10 object-contain rounded-full border border-[#B08D57]/40 shadow-xs shrink-0"
            />
            <span className="font-display text-[13px] min-[380px]:text-[15px] sm:text-[28px] font-semibold tracking-[0.1em] min-[380px]:tracking-[0.14em] sm:tracking-[0.22em] text-[#1C1917] whitespace-nowrap truncate group-hover:text-[#B08D57] transition-boutique">
              IMPRESSION
            </span>
          </Link>
        </div>

        {/* Center: Desktop Primary Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-6 text-[13px] font-medium tracking-wide text-[#1C1917]"
        >
          <Link
            to="/"
            className="whitespace-nowrap shrink-0 py-5 hover:text-[#B08D57] transition-boutique"
          >
            HOME
          </Link>
          <Link
            to="/shop"
            className="whitespace-nowrap shrink-0 py-5 hover:text-[#B08D57] transition-boutique"
          >
            SHOP ALL
          </Link>

          {/* Brands Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown('brands')}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <Link
              to="/brands"
              onClick={() => setActiveDropdown(null)}
              className="whitespace-nowrap shrink-0 py-5 flex items-center gap-1 hover:text-[#B08D57] transition-boutique"
            >
              BRANDS
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </Link>
            {activeDropdown === 'brands' && (
              <div className="absolute left-0 top-full w-[540px] bg-white border border-[#E6DFD5] shadow-lg p-6 z-50">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E6DFD5]">
                  <span className="text-xs tracking-widest uppercase text-[#6B6258]">
                    Featured Pakistani Brands
                  </span>
                  <Link
                    to="/brands"
                    onClick={() => setActiveDropdown(null)}
                    className="text-xs font-medium text-[#B08D57] hover:underline"
                  >
                    View All Brands →
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-x-6 gap-y-2.5">
                  {brands.slice(0, 15).map((b) => (
                    <Link
                      key={b.id}
                      to={`/brands/${b.slug}`}
                      onClick={() => setActiveDropdown(null)}
                      className="text-[13px] text-[#1C1917] hover:text-[#B08D57] truncate transition-boutique"
                    >
                      {b.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Women Mega Menu */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown('women')}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <Link
              to="/shop"
              onClick={() => setActiveDropdown(null)}
              className="whitespace-nowrap shrink-0 py-5 flex items-center gap-1 hover:text-[#B08D57] transition-boutique"
            >
              WOMEN
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </Link>
            {activeDropdown === 'women' && (
              <div className="absolute left-0 top-full w-[520px] bg-white border border-[#E6DFD5] shadow-lg p-6 z-50">
                <p className="text-xs tracking-widest uppercase text-[#6B6258] pb-3 mb-4 border-b border-[#E6DFD5]">
                  Shop Women&apos;s Categories
                </p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
                  {ALL_CATEGORIES.map((cat) => (
                    <Link
                      key={cat}
                      to={`/category/${encodeURIComponent(cat.toLowerCase().replace(/\s+/g, '-'))}`}
                      onClick={() => setActiveDropdown(null)}
                      className="text-[13px] text-[#1C1917] hover:text-[#B08D57] transition-boutique"
                    >
                      {cat}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Collections Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown('collections')}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <Link
              to="/collection/new-arrivals"
              onClick={() => setActiveDropdown(null)}
              className="whitespace-nowrap shrink-0 py-5 flex items-center gap-1 hover:text-[#B08D57] transition-boutique"
            >
              COLLECTIONS
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </Link>
            {activeDropdown === 'collections' && (
              <div className="absolute left-0 top-full w-64 bg-white border border-[#E6DFD5] shadow-lg p-5 z-50">
                <div className="flex flex-col gap-2.5">
                  {ALL_COLLECTIONS.map((col) => (
                    <Link
                      key={col}
                      to={`/collection/${encodeURIComponent(col.toLowerCase().replace(/\s+/g, '-'))}`}
                      onClick={() => setActiveDropdown(null)}
                      className="text-[13px] text-[#1C1917] hover:text-[#B08D57] transition-boutique"
                    >
                      {col}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/collection/sale"
            className="whitespace-nowrap shrink-0 py-5 text-[#7F1D1D] hover:text-[#B08D57] transition-boutique"
          >
            SALE
          </Link>
          <Link
            to="/about"
            className="whitespace-nowrap shrink-0 py-5 hover:text-[#B08D57] transition-boutique"
          >
            ABOUT US
          </Link>
          <Link
            to="/contact"
            className="whitespace-nowrap shrink-0 py-5 hover:text-[#B08D57] transition-boutique"
          >
            CONTACT US
          </Link>
        </nav>

        {/* Right: Search Toggle + Account + Wishlist + Bag */}
        <div className="flex items-center gap-0 sm:gap-2 shrink-0">
          <button
            type="button"
            aria-label="Search store"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="p-1.5 sm:p-2 text-[#1C1917] hover:text-[#B08D57] transition-boutique cursor-pointer flex items-center gap-1"
          >
            <Search className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
          </button>

          {isAdmin && (
            <Link
              to="/admin"
              aria-label="Admin Dashboard"
              title="Admin Dashboard"
              className="p-1.5 sm:p-2 text-[#B08D57] hover:text-[#1C1917] transition-boutique"
            >
              <ShieldCheck className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
            </Link>
          )}

          <Link
            to="/account"
            aria-label={user ? 'My Account' : 'Sign In'}
            className="p-1.5 sm:p-2 text-[#1C1917] hover:text-[#B08D57] transition-boutique relative"
          >
            <UserIcon className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="p-1.5 sm:p-2 text-[#1C1917] hover:text-[#B08D57] transition-boutique relative"
          >
            <Heart className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-0.5 right-0 min-w-[14px] h-3.5 px-0.5 bg-[#1C1917] text-white text-[9px] font-medium tabular-nums flex items-center justify-center rounded-full">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            aria-label="Open shopping bag"
            onClick={() => setMiniCartOpen(true)}
            className="p-1.5 sm:p-2 text-[#1C1917] hover:text-[#B08D57] transition-boutique relative cursor-pointer"
          >
            <ShoppingBag className="w-[17px] h-[17px] sm:w-5 sm:h-5" />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0 min-w-[14px] h-3.5 px-0.5 bg-[#B08D57] text-white text-[9px] font-medium tabular-nums flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Global Search Bar with Live Autocomplete */}
      {searchOpen && (
        <div className="border-t border-[#E6DFD5] bg-white">
          <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-4">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
              <Search className="w-4 h-4 text-[#6B6258] absolute left-3.5" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product, Pakistani brand, fabric (Lawn, Silk, Velvet) or collection..."
                className="w-full pl-10 pr-24 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-[#6B6258] hover:text-[#1C1917] absolute right-24 cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#1C1917] text-white text-xs tracking-widest uppercase hover:bg-[#332E2A] transition-boutique cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            {/* Popular Searches or Live Suggestions */}
            {!searchQuery.trim() ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="text-[#6B6258] uppercase tracking-wider">Popular:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/search?q=${encodeURIComponent(term)}`);
                    }}
                    className="text-[#1C1917] hover:text-[#B08D57] underline-offset-4 hover:underline cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E6DFD5] pt-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-[#6B6258] mb-2">
                    Matching Brands
                  </p>
                  {searchSuggestions.brands.length === 0 ? (
                    <p className="text-xs text-[#6B6258]">No matching brands</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {searchSuggestions.brands.map((b) => (
                        <Link
                          key={b.id}
                          to={`/brands/${b.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="text-sm font-medium text-[#1C1917] hover:text-[#B08D57]"
                        >
                          {b.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <p className="text-[11px] uppercase tracking-widest text-[#6B6258] mb-2">
                    Matching Products
                  </p>
                  {searchSuggestions.products.length === 0 ? (
                    <p className="text-xs text-[#6B6258]">
                      No products matched &ldquo;{searchQuery}&rdquo;. Press Search to view all filters.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {searchSuggestions.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/product/${p.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2 hover:bg-[#FAF8F5] transition-boutique"
                        >
                          <img
                            src={p.images[0]}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-14 object-cover bg-[#F3EFE9] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] uppercase tracking-wider text-[#6B6258] truncate">
                              {p.brandName}
                            </p>
                            <p className="text-xs font-medium text-[#1C1917] truncate">{p.title}</p>
                            <p className="text-xs font-medium text-[#B08D57] tabular-nums">
                              AED {p.priceAed.toLocaleString()}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      </header>

      {/* Mobile Side Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#FAF8F5] h-full overflow-y-auto p-6 flex flex-col justify-between border-r border-[#E6DFD5]">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E6DFD5]">
                <span className="font-display text-xl font-semibold tracking-[0.2em]">
                  IMPRESSION
                </span>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-[#1C1917]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Search */}
              <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search brands, lawn, pret..."
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#E6DFD5]"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="px-3 py-2 bg-[#1C1917] text-white"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 flex flex-col divide-y divide-[#E6DFD5] text-sm">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium"
                >
                  HOME
                </Link>
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium"
                >
                  SHOP ALL
                </Link>
                <Link
                  to="/brands"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium flex items-center justify-between"
                >
                  <span>BRANDS</span>
                  <ChevronRight className="w-4 h-4 text-[#6B6258]" />
                </Link>

                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((prev) => (prev === 'women' ? null : 'women'))
                    }
                    className="w-full py-3.5 font-medium flex items-center justify-between text-left"
                  >
                    <span>WOMEN</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileExpanded === 'women' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileExpanded === 'women' && (
                    <div className="pb-3 pl-3 flex flex-col gap-2 text-xs text-[#6B6258]">
                      {ALL_CATEGORIES.map((cat) => (
                        <Link
                          key={cat}
                          to={`/category/${encodeURIComponent(cat.toLowerCase().replace(/\s+/g, '-'))}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="py-1 hover:text-[#1C1917]"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((prev) =>
                        prev === 'collections' ? null : 'collections'
                      )
                    }
                    className="w-full py-3.5 font-medium flex items-center justify-between text-left"
                  >
                    <span>COLLECTIONS</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileExpanded === 'collections' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileExpanded === 'collections' && (
                    <div className="pb-3 pl-3 flex flex-col gap-2 text-xs text-[#6B6258]">
                      {ALL_COLLECTIONS.map((col) => (
                        <Link
                          key={col}
                          to={`/collection/${encodeURIComponent(col.toLowerCase().replace(/\s+/g, '-'))}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="py-1 hover:text-[#1C1917]"
                        >
                          {col}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((prev) =>
                        prev === 'seasons' ? null : 'seasons'
                      )
                    }
                    className="w-full py-3.5 font-medium flex items-center justify-between text-left text-[#B08D57]"
                  >
                    <span>SEASONS</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileExpanded === 'seasons' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileExpanded === 'seasons' && (
                    <div className="pb-3 pl-3 flex flex-col gap-2 text-xs text-[#6B6258]">
                      {ALL_SEASONS.map((season) => (
                        <Link
                          key={season}
                          to={`/season/${encodeURIComponent(season.toLowerCase().replace(/\s+/g, '-'))}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="py-1 hover:text-[#1C1917]"
                        >
                          {season}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium"
                >
                  TRACK MY ORDER
                </Link>
                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium"
                >
                  ABOUT US
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 font-medium"
                >
                  CONTACT US
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3.5 font-medium text-[#B08D57]"
                  >
                    ADMIN DASHBOARD
                  </Link>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-[#E6DFD5] text-xs text-[#6B6258]">
              <p>UAE Customer Support · WhatsApp 0562861355</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}