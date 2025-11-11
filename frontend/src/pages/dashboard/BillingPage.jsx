import { useState, useEffect } from 'react';
import { CreditCard, Download, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { subscriptionService } from '../../api/services';
import { PLAN_FEATURES, TOPUP_PACKAGES } from '../../constants';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const PaymentSheet = ({ clientSecret, onSuccess, onCancel }) => {
  const PaymentSheetInner = () => {
    const stripe = useStripe();
    const elements = useElements();
    const [submitting, setSubmitting] = useState(false);

    const handleConfirm = async () => {
      if (!stripe || !elements) return;
      setSubmitting(true);
      try {
        const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: 'if_required' });
        if (error) throw new Error(error.message || 'Payment failed');
        if (paymentIntent?.status !== 'succeeded') throw new Error('Payment not completed');
        onSuccess?.();
      } catch (e) {
        toast.error(e.message || 'Payment failed');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Complete Payment</h3>
        <div className="border rounded-lg p-3 mb-3">
          <PaymentElement />
        </div>
        <div className="flex gap-2 justify-end">
          <button className="btn btn-outline" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button className="btn btn-primary" onClick={handleConfirm} disabled={submitting}>
            {submitting ? 'Processing...' : 'Pay Now'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <PaymentSheetInner />
    </Elements>
  );
};

const BillingPage = () => {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [clientSecret, setClientSecret] = useState(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'success'|'error'|'info', text: string }
  const [gstNumber, setGstNumber] = useState('');
  const [editingGST, setEditingGST] = useState(false);
  const [savingGST, setSavingGST] = useState(false);

  useEffect(() => {
    fetchInvoices();
    fetchPayments();
    // Initialize GST number from user data
    if (user?.gst_tax_id) {
      setGstNumber(user.gst_tax_id);
    }
  }, [user]);

  const fetchInvoices = async () => {
    try {
      const { data } = await subscriptionService.getInvoices({ page: 1, limit: 10 });
      setInvoices(data.data?.invoices || []);
    } catch (error) {
      console.error('Failed to load invoices', error);
      toast.error('Failed to load invoices');
    }
  };

  const fetchPayments = async () => {
    try {
      const { data } = await subscriptionService.getPayments({ page: 1, limit: 10 });
      setPayments(data.data?.payments || []);
    } catch (error) {
      console.error('Failed to load payments', error);
      toast.error('Failed to load payments');
    }
  };

  const handleTopUp = async (credits) => {
    setLoading(true);
    try {
      const { data } = await subscriptionService.topUp(credits);
      const cs = data?.data?.clientSecret || data?.data?.client_secret || data?.clientSecret || data?.client_secret;
      if (!cs) throw new Error('Payment initialization failed');
      setClientSecret(cs);
      setSheetVisible(true);
    } catch (error) {
      toast.error('Failed to initiate top-up');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planType) => {
    setLoading(true);
    try {
      if (user?.plan_type === planType) {
        toast.error(`You are already on ${planType}`);
        setLoading(false);
        return;
      }
      const { data } = await subscriptionService.create(planType);
      const cs = data?.data?.clientSecret
        || data?.data?.client_secret
        || data?.clientSecret
        || data?.client_secret
        || data?.payment?.client_secret;
      if (!import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) {
        toast.error('Stripe key missing. Set VITE_STRIPE_PUBLISHABLE_KEY');
        return;
      }
      if (!cs) throw new Error('Payment initialization failed');
      setClientSecret(cs);
      setSheetVisible(true);
    } catch (error) {
      toast.error('Failed to initiate upgrade');
      console.error('Upgrade error payload:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGST = async () => {
    setSavingGST(true);
    try {
      // Validate GST number format
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (gstNumber && !gstRegex.test(gstNumber)) {
        toast.error('Invalid GST number format. Please provide a valid 15-character GST number.');
        return;
      }

      await subscriptionService.updateGSTNumber(gstNumber);
      toast.success('GST number updated successfully');
      setEditingGST(false);
      await refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update GST number');
      console.error('GST update error:', error);
    } finally {
      setSavingGST(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Billing & Subscription</h1>

      {notice && (
        <div className={`p-3 rounded ${notice.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : notice.type === 'error' ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-blue-50 text-blue-800 border border-blue-200'}`}>
          {notice.text}
        </div>
      )}

      {/* Current Plan */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Current Plan</h3>
          <Badge variant="primary">{user?.plan_type}</Badge>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Monthly Credits:</span>
            <span className="font-medium">{PLAN_FEATURES[user?.plan_type]?.credits}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Credits Remaining:</span>
            <span className="font-medium text-primary-600">{user?.credits_remaining}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Next Billing Date:</span>
            <span className="font-medium">{formatDate(user?.subscription_end_date)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {user?.plan_type === 'Pro Plus' && (
            <p className="text-xs text-gray-600">You are already on the highest plan.</p>
          )}
          <button
            className="btn btn-primary w-full"
            disabled={user?.plan_type === 'Pro' || user?.plan_type === 'Pro Plus'}
            onClick={() => handleUpgrade('Pro')}
          >
            <ArrowUpRight className="w-4 h-4" />
            Upgrade to Pro
          </button>
          <button
            className="btn btn-primary w-full"
            disabled={user?.plan_type === 'Pro Plus'}
            onClick={() => handleUpgrade('Pro Plus')}
          >
            <ArrowUpRight className="w-4 h-4" />
            Upgrade to Pro Plus
          </button>
        </div>
      </div>

      {/* GST Number Management */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">GST Information</h3>
        <p className="text-xs text-gray-600 mb-4">Add your GST number to receive GST-compliant invoices from Stripe</p>

        {!editingGST ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">GST Number:</p>
              <p className="text-base font-medium text-gray-900">
                {gstNumber || 'Not provided'}
              </p>
            </div>
            <button
              onClick={() => setEditingGST(true)}
              className="btn btn-outline text-sm"
            >
              {gstNumber ? 'Update' : 'Add GST Number'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                GST Number (15 characters)
              </label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Format: 2 digits + 5 letters + 4 digits + 1 letter + 1 alphanumeric + Z + 1 alphanumeric
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSaveGST}
                disabled={savingGST}
                className="btn btn-primary text-sm"
              >
                {savingGST ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setEditingGST(false);
                  setGstNumber(user?.gst_tax_id || '');
                }}
                disabled={savingGST}
                className="btn btn-outline text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Top-up Credits */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Top-up Credits</h3>
        <p className="text-xs text-gray-600 mb-4">Purchase additional credits anytime</p>

        <div className="grid grid-cols-2 gap-4">
          {Object.entries(TOPUP_PACKAGES).map(([key, pkg]) => (
            <div key={key} className="border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {pkg.credits}
              </div>
              <div className="text-xs text-gray-600 mb-3">credits</div>
              <div className="text-lg font-semibold text-primary-600 mb-3">
                {formatCurrency(pkg.price)}
              </div>
              <button
                onClick={() => handleTopUp(pkg.credits)}
                disabled={loading}
                className="btn btn-outline w-full text-xs"
              >
                Purchase
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Invoice History */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Invoice History</h3>

        {invoices.length === 0 ? (
          <p className="text-sm text-gray-600 text-center py-8">No invoices yet</p>
        ) : (
          <div className="space-y-2">
            {invoices.map((invoice) => (
              <div
                key={invoice.invoice_id || invoice.stripe_invoice_id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {invoice.invoice_number || invoice.stripe_invoice_id}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(invoice.createdAt || invoice.created_at)}
                  </p>
                </div>
                <div className="text-right mr-4">
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency((invoice.total || invoice.amount_paid || 0) / 100)}
                  </p>
                  <Badge variant={(invoice.status || '').includes('paid') ? 'success' : 'warning'}>
                    {invoice.status || 'open'}
                  </Badge>
                </div>
                {invoice.invoice_pdf_url && (
                  <a className="btn btn-outline text-xs" href={invoice.invoice_pdf_url} target="_blank" rel="noreferrer" download>
                    <Download className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment History (Top-ups, Upgrades, Subscription charges) */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Payment History</h3>

        {payments.length === 0 ? (
          <p className="text-sm text-gray-600 text-center py-8">No payments yet</p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p.payment_id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {p.payment_type === 'top_up'
                      ? `${p.credits_purchased} Credits Top-up`
                      : p.payment_type === 'subscription'
                        ? `${p.plan_type} Plan Subscription`
                        : p.payment_type === 'upgrade'
                          ? `Upgrade to ${p.plan_type}`
                          : (p.payment_type || 'Payment')}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(p.paid_at || p.created_at)}
                  </p>
                </div>
                <div className="text-right mr-4">
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency((p.amount || 0) / 100)}
                  </p>
                  <Badge variant={p.status === 'succeeded' ? 'success' : p.status === 'failed' ? 'danger' : 'warning'}>
                    {p.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {sheetVisible && clientSecret && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => { setSheetVisible(false); setClientSecret(null); }} />
          <div className="relative w-full max-w-md mx-auto">
            <PaymentSheet
              clientSecret={clientSecret}
              onSuccess={async () => {
                setSheetVisible(false);
                setClientSecret(null);
                setNotice({ type: 'success', text: 'Payment successful. Your subscription/credits have been updated.' });
                toast.success('Payment successful');
                await refreshUser();
                fetchInvoices();
                fetchPayments();
              }}
              onCancel={() => { setSheetVisible(false); setClientSecret(null); }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingPage;
