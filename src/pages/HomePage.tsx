import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Instagram, ShieldCheck, Truck, MessageCircle } from 'lucide-react';
import { BUSINESS_INFO, INITIAL_COUPONS, STORE_IMAGES } from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

const CATEGORY_CARDS = [
  {
    name: 'Ready to Wear',
    subtitle: 'Tailored pret separates',
    image: STORE_IMAGES.luxuryPret,
    slug: 'ready-to-wear',
  },
  {
    name: 'Unstitched',
    subtitle: '3-Piece & 2-Piece lawn',
    image: STORE_IMAGES.unstitchedLawn,
    slug: 'unstitched',
  },
  {
    name: 'Luxury Pret',
    subtitle: 'Hand-embellished silk',
    image: STORE_IMAGES.hero,
    slug: 'luxury-pret',
  },
  {
    name: 'Casual Wear',
    subtitle: 'Breathable cottons & linens',
    image: STORE_IMAGES.casualCoord,
    slug: 'casual-wear',
  },
  {
    name: 'Formal Wear',
    subtitle: 'Evening & velvet couture',
    image: STORE_IMAGES.bridalFormal,
    slug: 'formal-wear',
  },
  {
    name: 'Festive Wear',
    subtitle: 'Eid & celebration edits',
    image: STORE_IMAGES.luxuryPret,
    slug: 'festive-wear',
  },
  {
    name: 'Co-Ord Sets',
    subtitle: 'Modern matched silhouettes',
    image: STORE_IMAGES.casualCoord,
    slug: 'co-ord-sets',
  },
];

const SEASON_CARDS = [
  {
    name: 'Summer Collection',
    subtitle: 'Breathable lawn & Swiss massuri',
    image: STORE_IMAGES.unstitchedLawn,
    slug: 'summer',
  },
  {
    name: 'Winter Collection',
    subtitle: 'Khaddar, karandi & velvet wraps',
    image: STORE_IMAGES.casualCoord,
    slug: 'winter',
  },
  {
    name: 'Spring Collection',
    subtitle: 'Floral prints & pastel cambric',
    image: STORE_IMAGES.luxuryPret,
    slug: 'spring',
  },
  {
    name: 'Autumn Collection',
    subtitle: 'Rich earthy tones & jacquard',
    image: STORE_IMAGES.atelierBanner,
    slug: 'autumn',
  },
  {
    name: 'Festive Collection',
    subtitle: 'Handcrafted luxury formals',
    image: STORE_IMAGES.bridalFormal,
    slug: 'festive-collection',
  },
  {
    name: 'Eid Collection',
    subtitle: 'Exquisite celebratory couture',
    image: STORE_IMAGES.hero,
    slug: 'eid-collection',
  },
];

export function HomePage() {
  const { products, brands, siteContent } = useStore();

  const newArrivals = useMemo(
    () =>
      products
        .filter((p) => p.collectionTags.includes('New Arrivals'))
        .slice(0, 4),
    [products]
  );

  const bestSellers = useMemo(
    () =>
      [...products]
        .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
        .slice(0, 4),
    [products]
  );

  const featuredBrands = useMemo(
    () => brands.filter((b) => b.featured).slice(0, 6),
    [brands]
  );

  return (
    <div className="pb-10 sm:pb-14">
      {/* SECTION 1: Hero Banner */}
      <section className="relative bg-[#1C1917] text-white overflow-hidden border-b border-[#B08D57]/20">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch lg:min-h-[540px] xl:min-h-[580px]">
          <div className="order-2 lg:order-1 lg:col-span-5 px-5 sm:px-10 lg:px-14 py-7 sm:py-10 lg:py-16 flex flex-col justify-center z-10 bg-[#1C1917]">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#B08D57] mb-2.5 sm:mb-3.5">
              IMPRESSION · United Arab Emirates
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[52px] leading-[1.08] font-medium text-balance">
              {siteContent.heroHeadline}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#D6CEC2] leading-relaxed mt-3.5 sm:mt-4 max-w-md">
              {siteContent.heroSubheadline}
            </p>
            <div className="mt-6 grid grid-cols-2 sm:inline-flex gap-3">
              <Link
                to="/shop"
                className="h-11 px-4 sm:px-7 bg-[#B08D57] border border-[#B08D57] text-[#1C1917] text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#C49F66] hover:border-[#C49F66] transition-boutique inline-flex items-center justify-center whitespace-nowrap"
              >
                Shop Now
              </Link>
              <Link
                to="/brands"
                className="h-11 px-4 sm:px-7 border border-[#FAF8F5]/45 text-white text-[11px] sm:text-xs font-medium tracking-[0.18em] uppercase hover:border-[#B08D57] hover:text-[#FAF8F5] transition-boutique inline-flex items-center justify-center whitespace-nowrap"
              >
                Explore Brands
              </Link>
            </div>
            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1.5 text-[11px] sm:text-xs text-[#C9C0B5]">
              {/* <span>30+ Pakistani Houses</span> */}
              {/* <span aria-hidden="true" className="text-[#B08D57]">·</span> */}
              {/* <span>Priced in AED</span> */}
              {/* <span aria-hidden="true" className="text-[#B08D57]">·</span> */}
             <span>UAE Cash on Delivery</span>

<span className="hidden sm:inline">·</span>

<Link
  to="/brands"
  // className="inline-flex items-center px-3 py-1 rounded-sm bg-white text-black text-[10px] sm:text-xs font-bold tracking-wide hover:bg-[#F3EFE9] transition-all cursor-pointer"
>
  30+ Pakistani Brands
</Link>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-7 relative h-[240px] sm:h-[320px] lg:h-auto lg:min-h-full overflow-hidden">
            <img
              src={STORE_IMAGES.hero}
              alt="IMPRESSION Pakistani Women's Fashion Campaign in Dubai"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/60 via-transparent to-transparent lg:hidden" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/45 via-transparent to-transparent hidden lg:block" />
          </div>
        </div>
      </section>

      {/* SECTION 2.5: Shop by Season */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Climatic & Celebratory Edits
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              SHOP BY SEASON
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] flex items-center gap-1.5 whitespace-nowrap"
          >
            View All Seasons <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {SEASON_CARDS.map((season) => (
            <Link
              key={season.slug}
              to={`/season/${season.slug}`}
              className="group bg-white border border-[#E6DFD5] overflow-hidden flex flex-col transition-boutique hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[4/5] bg-[#F3EFE9] overflow-hidden">
                <img
                  src={season.image}
                  alt={season.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3">
                <p className="text-xs sm:text-sm font-medium text-[#1C1917] group-hover:text-[#B08D57] truncate">
                  {season.name}
                </p>
                <p className="text-[11px] text-[#6B6258] truncate mt-0.5">{season.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Curated Silhouettes
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] flex items-center gap-1.5 whitespace-nowrap"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:gap-4 sm:overflow-visible sm:pb-0">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className="group w-[44vw] min-w-[152px] max-w-[190px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none bg-white border border-[#E6DFD5] overflow-hidden flex flex-col transition-boutique hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[3/4] bg-[#F3EFE9] overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-2.5 sm:p-3">
                <p className="text-xs sm:text-sm font-medium text-[#1C1917] group-hover:text-[#B08D57] truncate">
                  {cat.name}
                </p>
                <p className="text-[11px] text-[#6B6258] truncate">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 3: Explore Pakistani Brands */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Authorized Multi-Brand Directory
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              Explore Pakistani Brands
            </h2>
          </div>
          <Link
            to="/brands"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] flex items-center gap-1.5 whitespace-nowrap"
          >
            View All Brands <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {brands.slice(0, 12).map((brand) => (
            <Link
              key={brand.id}
              to={`/brands/${brand.slug}`}
              className="bg-white border border-[#E6DFD5] px-3 py-4 sm:px-4 sm:py-5 min-h-[68px] sm:min-h-[76px] flex items-center justify-center text-center hover:border-[#B08D57] transition-boutique group"
            >
              <p className="font-display text-base sm:text-lg font-semibold tracking-wide text-[#1C1917] group-hover:text-[#B08D57] truncate">
                {brand.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 4: New Arrivals */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Just Landed in Dubai
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/collection/new-arrivals"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] flex items-center gap-1.5 whitespace-nowrap"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* SECTION 5: Best Sellers */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Most Loved Across the Emirates
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              Best Sellers
            </h2>
          </div>
          <Link
            to="/collection/best-sellers"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] flex items-center gap-1.5 whitespace-nowrap"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* SECTION 6: Trending Collections */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="mb-5 sm:mb-7">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
            Seasonal Edits
          </p>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
            Trending Collections
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {[
            {
              title: 'Festive Collection',
              desc: 'Organza, raw silk & zardozi ensembles for Eid and evening celebrations.',
              image: STORE_IMAGES.luxuryPret,
              to: '/collection/festive-collection',
            },
            {
              title: 'Summer Lawn Edit',
              desc: 'Breathable Swiss voile and 3-piece unstitched lawn engineered for the Gulf.',
              image: STORE_IMAGES.unstitchedLawn,
              to: '/collection/summer-collection',
            },
            {
              title: 'Winter & Wedding Couture',
              desc: 'Heirloom velvet, karandi shawls, and bespoke wedding guest attire.',
              image: STORE_IMAGES.bridalFormal,
              to: '/collection/winter-collection',
            },
          ].map((col) => (
            <Link
              key={col.title}
              to={col.to}
              className="group relative aspect-[16/10] sm:aspect-[4/3] md:aspect-[4/5] bg-[#1C1917] overflow-hidden flex items-end"
            >
              <img
                src={col.image}
                alt={col.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              <div className="relative z-10 p-5 sm:p-6 text-white">
                <h3 className="font-display text-2xl sm:text-3xl font-medium">
                  {col.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#E6DFD5] mt-1 leading-relaxed">
                  {col.desc}
                </p>
                <span className="inline-flex items-center gap-1.5 mt-3 text-xs uppercase tracking-widest text-[#B08D57] group-hover:underline">
                  Explore Collection <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 7: Featured Brands */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              Spotlight Houses
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              Featured Brands
            </h2>
          </div>
          <Link
            to="/brands"
            className="text-xs font-medium uppercase tracking-widest text-[#1C1917] hover:text-[#B08D57] whitespace-nowrap"
          >
            All Brands →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {featuredBrands.map((brand) => (
            <Link
              key={brand.id}
              to={`/brands/${brand.slug}`}
              className="bg-white border border-[#E6DFD5] overflow-hidden grid grid-cols-5 hover:border-[#B08D57] transition-boutique group"
            >
              <div className="col-span-2 bg-[#F3EFE9] min-h-[145px] sm:min-h-[170px] overflow-hidden">
                <img
                  src={brand.bannerImage}
                  alt={brand.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="col-span-3 p-4 sm:p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] group-hover:text-[#B08D57]">
                    {brand.name}
                  </h3>
                  <p className="text-xs text-[#6B6258] mt-1.5 line-clamp-2">
                    {brand.tagline}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#1C1917] group-hover:text-[#B08D57] mt-3">
                  Shop {brand.name} →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 8: Special Offers */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="bg-[#F3EFE9] border border-[#E6DFD5] p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
            <div>
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
                Active UAE Promotions
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[#1C1917]">
                Special Offers &amp; Seasonal Privileges
              </h2>
            </div>
            <Link
              to="/collection/sale"
              className="text-xs uppercase tracking-widest font-medium text-[#1C1917] hover:text-[#B08D57] whitespace-nowrap"
            >
              Browse Marked-Down Pieces →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {INITIAL_COUPONS.map((coupon) => (
              <div
                key={coupon.code}
                className="bg-white border border-[#E6DFD5] p-4 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-[#1C1917] bg-[#FAF8F5] border border-[#E6DFD5] px-2.5 sm:px-3 py-1">
                      {coupon.code}
                    </span>
                    <span className="text-[11px] sm:text-xs text-[#6B6258]">
                      Valid until {coupon.expiryDate}
                    </span>
                  </div>
                  <p className="text-sm text-[#1C1917] font-medium mt-2.5 sm:mt-3">
                    {coupon.description}
                  </p>
                </div>
                <p className="text-xs text-[#6B6258] border-t border-[#F3EFE9] pt-2.5 sm:pt-3">
                  Condition: Minimum bag value AED {coupon.minOrderAed}. Apply code inside your shopping bag or checkout.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: Why Shop With IMPRESSION? */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="border-t border-b border-[#E6DFD5] py-8 sm:py-10 lg:py-12">
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              The IMPRESSION Standard
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              Why Shop With IMPRESSION?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5">
            {[
              {
                icon: CheckCircle2,
                title: 'Curated Pakistani Houses',
                desc: '30+ established designers under one UAE storefront.',
              },
              {
                icon: Truck,
                title: '7-Emirate UAE Delivery',
                desc: '1–4 day doorstep delivery across Dubai, Abu Dhabi & Northern Emirates.',
              },
              {
                icon: ShieldCheck,
                title: 'Verified Cash on Delivery',
                desc: 'Pay in AED at your doorstep with clear delivery pricing upfront.',
              },
              {
                icon: CheckCircle2,
                title: '100% Authentic Craft',
                desc: 'Original unstitched packs and stitched labels inspected prior to dispatch.',
              },
              {
                icon: MessageCircle,
                title: 'Dedicated UAE Support',
                desc: `WhatsApp assistance on ${BUSINESS_INFO.whatsappDisplay} for sizing and orders.`,
              },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-[#E6DFD5] p-4 sm:p-5">
                <item.icon className="w-5 h-5 text-[#B08D57] mb-2.5 sm:mb-3" />
                <h3 className="font-sans text-sm font-semibold text-[#1C1917]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#6B6258] leading-relaxed mt-1">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: Official Instagram Gallery */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 lg:pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
              @impression.fashion1
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#1C1917]">
              As Styled in the Emirates
            </h2>
          </div>
          <a
            href={BUSINESS_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1C1917] text-xs font-medium tracking-widest uppercase hover:bg-[#1C1917] hover:text-white transition-boutique self-start sm:self-auto whitespace-nowrap"
          >
            <Instagram className="w-4 h-4" />
            Follow Us on Instagram
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
          {[
            STORE_IMAGES.hero,
            STORE_IMAGES.luxuryPret,
            STORE_IMAGES.unstitchedLawn,
            STORE_IMAGES.bridalFormal,
            STORE_IMAGES.casualCoord,
          ].map((img, idx) => (
            <a
              key={idx}
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative bg-[#F3EFE9] overflow-hidden ${
                idx === 4
                  ? 'col-span-2 sm:col-span-1 aspect-[16/9] sm:aspect-square'
                  : 'aspect-square'
              }`}
            >
              <img
                src={img}
                alt={`IMPRESSION UAE lookbook ${idx + 1}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
