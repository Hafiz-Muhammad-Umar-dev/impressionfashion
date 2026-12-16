import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Package, Search } from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { OrderStatus, OrderTrackingRecord } from '../types';

const STANDARD_STAGES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { customerOrders } = useStore();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackingRecord, setTrackingRecord] = useState<OrderTrackingRecord | null>(null);

  const performLookup = async (ord: string, eml: string) => {
    const cleanOrder = ord.trim().toUpperCase();
    const cleanEmail = eml.trim().toLowerCase();
    if (!cleanOrder || !cleanEmail) {
      setError('Please enter both your Order Number and Email Address.');
      return;
    }

    setLoading(true);
    setError('');
    setTrackingRecord(null);
    try {
      const res = await apiRequest<{ record: OrderTrackingRecord }>(
        '/orders/track',
        {
          method: 'POST',
          body: { orderNumber: cleanOrder, email: cleanEmail },
        }
      );
      setTrackingRecord(res.record);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError(
          'No matching order found. Please check your Order Number (e.g. IMP-...) and email address.'
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to verify order tracking at this moment. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrder = searchParams.get('order');
    const qEmail = searchParams.get('email');
    if (qOrder && qEmail) {
      performLookup(qOrder, qEmail);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(orderNumber, email);
  };

  const currentStageIdx = trackingRecord
    ? STANDARD_STAGES.indexOf(trackingRecord.status)
    : -1;
  const isExceptionStatus =
    trackingRecord &&
    ['Cancelled', 'Return Requested', 'Returned', 'Refunded'].includes(
      trackingRecord.status
    );

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">Track My Order</span>
      </nav>

      <div className="border-b border-[#E6DFD5] pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
          UAE Fulfillment Status
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
          Track My Order
        </h1>
        <p className="text-sm text-[#6B6258] mt-2">
          Enter your IMPRESSION order number and the email address used at checkout to view live status updates.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E6DFD5] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-8"
      >
        <div className="md:col-span-5">
          <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
            Order Number
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. IMP-261214-AB12C"
            className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-[#FAF8F5] border border-[#E6DFD5]"
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@example.com"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#1C1917] text-white text-xs font-semibold uppercase tracking-widest hover:bg-[#332E2A] cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? 'Checking' : 'Track'}
          </button>
        </div>
      </form>

      {/* Signed-in Quick Orders Shortcut */}
      {customerOrders.length > 0 && !trackingRecord && (
        <div className="bg-[#F3EFE9] border border-[#E6DFD5] p-5 mb-8">
          <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-3">
            Your Recent Orders
          </p>
          <div className="flex flex-wrap gap-2">
            {customerOrders.slice(0, 5).map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => {
                  setOrderNumber(ord.orderNumber);
                  setEmail(ord.email);
                  performLookup(ord.orderNumber, ord.email);
                }}
                className="px-3.5 py-2 bg-white border border-[#E6DFD5] hover:border-[#1C1917] text-xs font-mono cursor-pointer"
              >
                {ord.orderNumber} · {ord.status}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#7F1D1D] p-4 text-sm mb-8">
          {error}
        </div>
      )}

      {/* Tracking Result */}
      {trackingRecord && (
        <div className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E6DFD5]">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#6B6258]">
                Order Number
              </p>
              <h2 className="font-mono text-2xl font-semibold text-[#1C1917] mt-0.5">
                {trackingRecord.orderNumber}
              </h2>
              <p className="text-xs text-[#6B6258] mt-1">
                Destination: {trackingRecord.emirate} · {trackingRecord.paymentMethod}
                {trackingRecord.estimatedDelivery
                  ? ` · Est. ${trackingRecord.estimatedDelivery}`
                  : ''}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3.5 py-1.5 bg-[#1C1917] text-white text-xs uppercase tracking-widest">
                {trackingRecord.status}
              </span>
              <p className="text-sm font-semibold text-[#1C1917] tabular-nums mt-2">
                Total: AED {trackingRecord.totalAed.toLocaleString()}
              </p>
            </div>
          </div>

          {/* 7-Stage Progress Stepper */}
          {!isExceptionStatus ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {STANDARD_STAGES.map((stage, idx) => {
                const completed = currentStageIdx >= idx;
                return (
                  <div
                    key={stage}
                    className={`p-3 border text-center ${
                      completed
                        ? 'border-[#1C1917] bg-[#FAF8F5]'
                        : 'border-[#E6DFD5] opacity-55'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 mx-auto mb-2 flex items-center justify-center text-xs ${
                        completed
                          ? 'bg-[#1C1917] text-white'
                          : 'border border-[#D6CEC2] text-[#6B6258]'
                      }`}
                    >
                      {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </div>
                    <p className="text-[11px] font-medium text-[#1C1917] leading-tight">
                      {stage}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#FAF8F5] border border-[#7F1D1D]/40 p-4 text-sm text-[#7F1D1D] flex items-center gap-3">
              <Package className="w-5 h-5 shrink-0" />
              <span>
                Order status is currently <strong>{trackingRecord.status}</strong>. See latest status history below.
              </span>
            </div>
          )}

          {/* Real Courier Dispatch Details (Only when entered by Admin) */}
          {(trackingRecord.courierName || trackingRecord.courierTrackingNumber) && (
            <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-4 text-xs flex flex-wrap gap-6">
              {trackingRecord.courierName && (
                <div>
                  <span className="text-[#6B6258] block">Assigned Courier</span>
                  <span className="font-semibold text-[#1C1917]">
                    {trackingRecord.courierName}
                  </span>
                </div>
              )}
              {trackingRecord.courierTrackingNumber && (
                <div>
                  <span className="text-[#6B6258] block">Courier Tracking Number</span>
                  <span className="font-mono font-semibold text-[#1C1917]">
                    {trackingRecord.courierTrackingNumber}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Status History & Ordered Products */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
            <div>
              <h3 className="text-xs uppercase tracking-widest text-[#6B6258] mb-4">
                Status History
              </h3>
              <div className="space-y-4 border-l border-[#E6DFD5] pl-4">
                {[...trackingRecord.statusHistory].reverse().map((ev, idx) => (
                  <div key={idx} className="text-xs">
                    <p className="font-semibold text-[#1C1917]">{ev.status}</p>
                    <p className="text-[#6B6258] mt-0.5">{ev.note}</p>
                    <p className="text-[11px] text-[#9A9086] mt-0.5 font-mono">
                      {new Date(ev.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs uppercase tracking-widest text-[#6B6258] mb-4">
                Items in This Order
              </h3>
              <div className="divide-y divide-[#F3EFE9] border border-[#E6DFD5]">
                {trackingRecord.itemsSummary.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex justify-between gap-3 text-xs">
                    <div>
                      <p className="font-medium text-[#1C1917]">
                        {item.brandName} — {item.title}
                      </p>
                      <p className="text-[#6B6258] mt-0.5">
                        {item.selectedVariant} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">
                      AED {item.lineTotalAed.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
