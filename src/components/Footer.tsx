import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { BUSINESS_INFO } from '../data/catalogData';
import { db } from '../lib/firebase';

export function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setFeedback({ ok: false, msg: 'Please enter a valid email address.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const subId = cleaned.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      await setDoc(doc(db, 'newsletterSubscribers', subId), {
        email: cleaned,
        subscribedAt: serverTimestamp(),
      });
      setFeedback({
        ok: true,
        msg: 'Thank you for subscribing to IMPRESSION UAE style edits and seasonal launches.',
      });
      setEmail('');
    } catch {
      setFeedback({
        ok: false,
        msg: 'Could not save subscription right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#1C1917] text-[#FAF8F5] border-t border-[#2E2925] mt-20">
      {/* Newsletter Strip */}
      <div className="border-b border-[#2E2925]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-2">
              The IMPRESSION Journal
            </p>
            <h2 className="font-display text-3xl text-white text-balance">
              Receive Seasonal Unstitched &amp; Couture Drops First
            </h2>
            <p className="text-sm text-[#C9C0B5] mt-2 max-w-xl">
              Be notified of new Pakistani designer arrivals, UAE Festive edits, and member-only offers.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="w-full max-w-lg lg:ml-auto">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Newsletter email address"
                className="flex-1 px-4 py-3 bg-[#26221F] border border-[#3E3832] text-sm text-white placeholder:text-[#9A9086] focus:outline-none focus:border-[#B08D57]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#B08D57] text-[#1C1917] text-xs font-semibold tracking-widest uppercase hover:bg-[#C49F66] transition-boutique cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </div>
            {feedback && (
              <p
                className={`text-xs mt-2.5 ${
                  feedback.ok ? 'text-[#A7D7B8]' : 'text-[#F3A6A6]'
                }`}
              >
                {feedback.msg}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Multi-Column Footer */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Column 1: IMPRESSION */}
        <div>
          <Link
            to="/"
            className="font-display text-2xl font-semibold tracking-[0.22em] text-white"
          >
            IMPRESSION <br />Fashion | UAE
          </Link>
          <p className="text-sm text-[#C9C0B5] leading-relaxed mt-4">
            Discover the latest styles from your favourite brands. Explore beautiful collections, enjoy easy shopping and get your orders delivered across the UAE with Cash on Delivery available.
          </p>
          <div className="mt-5 flex items-center gap-5 text-xs uppercase tracking-wider">
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6DFD5] hover:text-[#B08D57] transition-boutique"
            >
              Instagram
            </a>
            <span className="text-[#6B6258]">/</span>
            <a
              href={BUSINESS_INFO.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6DFD5] hover:text-[#B08D57] transition-boutique"
            >
              TikTok
            </a>
            <span className="text-[#6B6258]">/</span>
            <a
              href={BUSINESS_INFO.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6DFD5] hover:text-[#B08D57] transition-boutique"
            >
              WhatsApp
            </a>
          </div>
        </div>

        {/* Column 2: SHOP */}
        <div>
          <h3 className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-sans font-semibold mb-4">
            Shop
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D6CEC2]">
            <li>
              <Link to="/shop" className="hover:text-white transition-boutique">
                Shop All
              </Link>
            </li>
            <li>
              <Link to="/collection/new-arrivals" className="hover:text-white transition-boutique">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link to="/collection/best-sellers" className="hover:text-white transition-boutique">
                Best Sellers
              </Link>
            </li>
            <li>
              <Link to="/brands" className="hover:text-white transition-boutique">
                Brands Directory
              </Link>
            </li>
            <li>
              <Link to="/collection/festive-collection" className="hover:text-white transition-boutique">
                Collections
              </Link>
            </li>
            <li>
              <Link to="/collection/sale" className="hover:text-white transition-boutique">
                Sale
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: CUSTOMER SERVICE */}
        <div>
          <h3 className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-sans font-semibold mb-4">
            Customer Service
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D6CEC2]">
            <li>
              <Link to="/contact" className="hover:text-white transition-boutique">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/track-order" className="hover:text-white transition-boutique">
                Track My Order
              </Link>
            </li>
            <li>
              <Link to="/shipping-information" className="hover:text-white transition-boutique">
                Shipping Information
              </Link>
            </li>
            <li>
              <Link to="/returns-exchanges" className="hover:text-white transition-boutique">
                Returns and Exchanges
              </Link>
            </li>
            <li>
              <Link to="/faqs" className="hover:text-white transition-boutique">
                FAQs
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: INFORMATION */}
        <div>
          <h3 className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-sans font-semibold mb-4">
            Information
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D6CEC2]">
            <li>
              <Link to="/about" className="hover:text-white transition-boutique">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-white transition-boutique">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms-conditions" className="hover:text-white transition-boutique">
                Terms and Conditions
              </Link>
            </li>
            <li>
              <Link to="/refund-policy" className="hover:text-white transition-boutique">
                Refund Policy
              </Link>
            </li>
            <li className="pt-2 text-xs text-[#9A9086]">
              Email: {BUSINESS_INFO.email}
            </li>
            <li className="text-xs text-[#9A9086]">
              WhatsApp: {BUSINESS_INFO.whatsappDisplay}
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="border-t border-[#2E2925]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9A9086]">
          <p>&copy; {new Date().getFullYear()} IMPRESSION UAE. All rights reserved.</p>
          <p>Serving all 7 Emirates in AED · Cash on Delivery Available</p>
        </div>
      </div>
    </footer>
  );
}
