import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, Building, Phone, Eye, EyeOff, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../api/services';
import { validateEmail, validatePassword, validatePhone, getPasswordStrength } from '../utils/validators';
import { PLAN_TYPES } from '../constants';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const PaymentStep = ({ clientSecret, subscriptionId, formData, onSuccess, onBack }) => {
  const PaymentForm = () => {
    const stripe = useStripe();
    const elements = useElements();
    const [submitting, setSubmitting] = useState(false);

    const handleConfirm = async () => {
      if (!stripe || !elements) return;
      setSubmitting(true);
      try {
        const { error, paymentIntent } = await stripe.confirmPayment({ elements, confirmParams: {}, redirect: 'if_required' });
        if (error) throw new Error(error.message || 'Payment failed');
        if (paymentIntent?.status !== 'succeeded') throw new Error('Payment not completed');

        const { confirmPassword, ...signupData } = formData;
        const complete = await authService.completeSignup({ ...signupData, password: formData.password, subscription_id: subscriptionId });
        onSuccess(complete.data);
      } catch (err) {
        console.error('Payment/Signup completion failed:', err);
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="space-y-4">
        <div>
          <label className="label">Payment</label>
          <div className="border rounded-lg p-3">
            <PaymentElement />
          </div>
          <p className="text-xs text-gray-500 mt-1">Choose your preferred payment method to start your subscription.</p>
        </div>

        <button type="button" disabled={submitting} className="w-full btn btn-primary" onClick={handleConfirm}>
          {submitting ? <LoadingSpinner size="sm" /> : 'Pay and Create Account'}
        </button>

        <button type="button" className="w-full btn btn-outline" onClick={onBack} disabled={submitting}>
          Back
        </button>
      </div>
    );
  };

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <PaymentForm />
    </Elements>
  );
};

const SignupInner = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { applyAuthResponse } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    business_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    plan_type: location.state?.plan || PLAN_TYPES.BASIC,
    gst_tax_id: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState(null);
  const [subscriptionId, setSubscriptionId] = useState(null);

  const passwordStrength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name) newErrors.name = 'Name is required';
    if (!formData.business_name) newErrors.business_name = 'Business name is required';

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Invalid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.phone) {
      newErrors.phone = 'Phone number is required';
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Invalid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);

    try {
      // 1) Pre-signup: get client_secret for Payment Element
      const { confirmPassword, ...signupData } = formData;
      const pre = await authService.preSignup(signupData);
      const payload = pre?.data?.payment || pre?.data?.data || pre?.data || {};
      const client_secret = payload?.client_secret;
      const subscription_id = payload?.subscription_id;

      if (!client_secret || !subscription_id) {
        console.error('Pre-signup response:', pre.data);
        throw new Error('Payment initialization failed');
      }

      setClientSecret(client_secret);
      setSubscriptionId(subscription_id);
    } catch (err) {
      console.error('Pre-signup failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = ({ token, user }) => {
    applyAuthResponse({ token, user });
    navigate('/dashboard');
  };

  const strengthColors = {
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    blue: 'bg-blue-500',
    green: 'bg-green-500',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-600 to-secondary-600 items-center justify-center mb-4 shadow-lg">
            <span className="text-white font-bold text-2xl">AI</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Create Your Account
          </h1>
          <p className="text-sm text-gray-600">
            Start your journey with AI Virtual Try-On
          </p>
        </div>

        {/* Signup Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Personal Information */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">
                  <User className="w-3.5 h-3.5 inline mr-1" />
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  className={`input ${errors.name ? 'border-red-500' : ''}`}
                />
                {errors.name && (
                  <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="label">
                  <Building className="w-3.5 h-3.5 inline mr-1" />
                  Business Name
                </label>
                <input
                  type="text"
                  name="business_name"
                  value={formData.business_name}
                  onChange={handleChange}
                  placeholder="Royal Tailors"
                  className={`input ${errors.business_name ? 'border-red-500' : ''}`}
                />
                {errors.business_name && (
                  <p className="text-xs text-red-600 mt-1">{errors.business_name}</p>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">
                  <Mail className="w-3.5 h-3.5 inline mr-1" />
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className={`input ${errors.email ? 'border-red-500' : ''}`}
                  autoComplete="email"
                />
                {errors.email && (
                  <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="label">
                  <Phone className="w-3.5 h-3.5 inline mr-1" />
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={`input ${errors.phone ? 'border-red-500' : ''}`}
                />
                {errors.phone && (
                  <p className="text-xs text-red-600 mt-1">{errors.phone}</p>
                )}
              </div>
            </div>

            {/* Password */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">
                  <Lock className="w-3.5 h-3.5 inline mr-1" />
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a strong password"
                    className={`input pr-10 ${errors.password ? 'border-red-500' : ''}`}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full ${
                            level <= passwordStrength.score
                              ? strengthColors[passwordStrength.color]
                              : 'bg-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs text-${passwordStrength.color}-600`}>
                      {passwordStrength.label}
                    </p>
                  </div>
                )}
                {errors.password && (
                  <p className="text-xs text-red-600 mt-1">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="label">
                  <Lock className="w-3.5 h-3.5 inline mr-1" />
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className={`input pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Optional Fields */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">
                  <FileText className="w-3.5 h-3.5 inline mr-1" />
                  GST Number (Optional)
                </label>
                <input
                  type="text"
                  name="gst_tax_id"
                  value={formData.gst_tax_id}
                  onChange={handleChange}
                  placeholder="22AAAAA0000A1Z5"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Plan Type</label>
                <select
                  name="plan_type"
                  value={formData.plan_type}
                  onChange={handleChange}
                  className="input"
                >
                  {Object.values(PLAN_TYPES).map((plan) => (
                    <option key={plan} value={plan}>
                      {plan}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Payment Section (Payment Element appears after pre-signup) */}
            {clientSecret ? (
              <PaymentStep
                clientSecret={clientSecret}
                subscriptionId={subscriptionId}
                formData={formData}
                onSuccess={handlePaymentSuccess}
                onBack={() => { setClientSecret(null); setSubscriptionId(null); }}
              />
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="w-full btn btn-primary mt-6"
              >
                {loading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Continue to Payment
                  </>
                )}
              </button>
            )}
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white text-gray-500">
                Already have an account?
              </span>
            </div>
          </div>

          {/* Login Link */}
          <Link to="/login" className="block">
            <button type="button" className="w-full btn btn-outline">
              Login to Your Account
            </button>
          </Link>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link
            to="/"
            className="text-xs text-gray-600 hover:text-gray-900 font-medium"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignupInner;
