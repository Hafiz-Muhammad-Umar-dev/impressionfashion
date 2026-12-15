import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { BUSINESS_INFO, STORE_IMAGES, UAE_EMIRATES } from '../data/catalogData';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { siteContent } = useStore();
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-[#E6DFD5] p-8 sm:p-12">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57]">
            About IMPRESSION
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
            Thirty Pakistani Fashion Houses, One UAE Destination
          </h1>
          <p className="text-sm sm:text-base text-[#6B6258] leading-relaxed">
            {siteContent.aboutText}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/brands"
              className="px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
            >
              Explore 30 Brands
            </Link>
            <Link
              to="/shop"
              className="px-6 py-3 border border-[#1C1917] text-xs uppercase tracking-widest"
            >
              Shop Collection
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5 aspect-[4/3] bg-[#F3EFE9]">
          <img
            src={STORE_IMAGES.atelierBanner}
            alt="Pakistani couture textiles"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'contactMessages'), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        subject: subject.trim(),
        message: message.trim(),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Inquiry submitted to our UAE support desk', 'success');
    } catch {
      showToast('Could not submit inquiry. Please verify your inputs.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <div className="border-b border-[#E6DFD5] pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
          UAE Customer Care
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
          Contact IMPRESSION
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6B6258]">
              WhatsApp Concierge
            </p>
            <a
              href={BUSINESS_INFO.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg font-semibold text-[#1C1917] hover:text-[#B08D57] mt-1 inline-block"
            >
              {BUSINESS_INFO.whatsappDisplay} (Chat on WhatsApp →)
            </a>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6B6258]">
              Official Email
            </p>
            <a
              href={`mailto:${BUSINESS_INFO.email}`}
              className="text-sm font-medium text-[#1C1917] hover:text-[#B08D57] mt-1 inline-block break-all"
            >
              {BUSINESS_INFO.email}
            </a>
          </div>
          <div className="pt-4 border-t border-[#F3EFE9] space-y-2 text-sm">
            <p className="text-xs uppercase tracking-wider text-[#6B6258]">
              Official Social Channels
            </p>
            <div className="flex flex-col gap-2">
              <a
                href={BUSINESS_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1C1917] hover:text-[#B08D57] underline underline-offset-4"
              >
                Instagram · @impression.fashion1
              </a>
              <a
                href={BUSINESS_INFO.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1C1917] hover:text-[#B08D57] underline underline-offset-4"
              >
                TikTok · @impression.fashion
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E6DFD5] p-6 sm:p-8">
          <h2 className="font-display text-2xl text-[#1C1917] mb-5">
            Send a Message
          </h2>
          {sent ? (
            <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-6 text-sm text-[#1B4332]">
              Thank you for contacting IMPRESSION. Our Dubai customer care desk will respond promptly.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="UAE Mobile (optional)"
                  className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject (Sizing, Order, Brand Inquiry) *"
                  className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <textarea
                required
                rows={4}
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we assist you?"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest hover:bg-[#332E2A] cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ShippingInfoPage() {
  const { siteContent } = useStore();
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="border-b border-[#E6DFD5] pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
          United Arab Emirates Delivery
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
          Shipping &amp; Cash on Delivery
        </h1>
        <p className="text-sm text-[#6B6258] mt-3 leading-relaxed">
          {siteContent.deliveryPolicy}
        </p>
      </div>

      <div className="bg-white border border-[#E6DFD5] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#6B6258] bg-[#FAF8F5]">
              <th className="py-3.5 px-4">Emirate</th>
              <th className="py-3.5 px-4">Standard Fee</th>
              <th className="py-3.5 px-4">Express Fee</th>
              <th className="py-3.5 px-4">Free Standard Over</th>
              <th className="py-3.5 px-4">Standard Window</th>
              <th className="py-3.5 px-4">COD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3EFE9]">
            {UAE_EMIRATES.map((em) => {
              const rate = siteContent.emirateRates[em];
              return (
                <tr key={em}>
                  <td className="py-3.5 px-4 font-medium text-[#1C1917]">{em}</td>
                  <td className="py-3.5 px-4">AED {rate.standardFeeAed}</td>
                  <td className="py-3.5 px-4">AED {rate.expressFeeAed}</td>
                  <td className="py-3.5 px-4">AED {rate.freeThresholdAed}</td>
                  <td className="py-3.5 px-4 text-[#6B6258]">{rate.estimatedStandard}</td>
                  <td className="py-3.5 px-4 text-[#1B4332]">
                    {rate.codAvailable ? 'Available' : 'Unavailable'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PolicyPage({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#E6DFD5] p-8 sm:p-10 space-y-5">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57]">
          IMPRESSION UAE Policy
        </p>
        <h1 className="font-display text-4xl text-[#1C1917]">{title}</h1>
        <p className="text-sm text-[#6B6258] leading-relaxed whitespace-pre-line">
          {body}
        </p>
      </div>
    </div>
  );
}

export function FaqsPage() {
  const faqs = [
    {
      q: 'Are all Pakistani brands on IMPRESSION authentic?',
      a: 'Yes. Every stitched and unstitched ensemble across all 30+ featured Pakistani houses is sourced from authorized collections and inspected before dispatch in the UAE.',
    },
    {
      q: 'Can I combine items from different Pakistani brands in one order?',
      a: 'Yes. IMPRESSION operates as one unified UAE boutique—you can add Khaadi, Sapphire, Maria B, Elan, and any other house into a single shopping bag and complete one checkout.',
    },
    {
      q: 'Do you accept Cash on Delivery across all Emirates?',
      a: 'Yes. Cash on Delivery in AED is supported across Abu Dhabi, Dubai, Sharjah, Ajman, Umm Al Quwain, Ras Al Khaimah, and Fujairah.',
    },
    {
      q: 'What is the difference between Stitched and Unstitched listings?',
      a: 'Stitched garments are ready-to-wear with brand-specific size selection (XS–XXL). Unstitched packs include full 1-piece, 2-piece, or 3-piece fabric lengths ready for bespoke tailoring.',
    },
    {
      q: 'How can I track my order after placing it?',
      a: 'Visit Track My Order using your IMPRESSION order number and email address, or sign in to My Account to see live fulfillment stages.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="border-b border-[#E6DFD5] pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
          Customer Support
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
          Frequently Asked Questions
        </h1>
      </div>
      <div className="space-y-4">
        {faqs.map((item) => (
          <div key={item.q} className="bg-white border border-[#E6DFD5] p-6">
            <h2 className="font-display text-2xl text-[#1C1917]">{item.q}</h2>
            <p className="text-sm text-[#6B6258] leading-relaxed mt-2">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
