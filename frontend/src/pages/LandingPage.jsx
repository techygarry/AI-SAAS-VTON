import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Zap,
  Shield,
  TrendingUp,
  Check,
  ArrowRight,
  Users,
  Image,
  Clock
} from 'lucide-react';
import { PLAN_TYPES, PLAN_FEATURES } from '../constants';
import { formatCurrency } from '../utils/formatters';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Zap,
      title: 'AI-Powered Virtual Try-On',
      description: 'Generate realistic suit visualizations in seconds using cutting-edge AI technology',
    },
    {
      icon: Users,
      title: 'Customer Management',
      description: 'Organize and manage your customer database with photos and preferences',
    },
    {
      icon: Image,
      title: 'Custom Libraries',
      description: 'Build your own product, fabric, and style libraries for unlimited creativity',
    },
    {
      icon: Clock,
      title: 'Save Time & Money',
      description: 'Reduce sample costs and close deals faster with instant visualizations',
    },
  ];

  const stats = [
    { value: '10k+', label: 'Generations' },
    { value: '500+', label: 'Tailors' },
    { value: '98%', label: 'Satisfaction' },
    { value: '<60s', label: 'Generation Time' },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-gray-200 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">AI</span>
              </div>
              <span className="font-bold text-lg">AI VTON Platform</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/login')}
                className="btn btn-outline text-sm"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="btn btn-primary text-sm"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Fashion Technology
            </div>

            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Transform Your Tailoring Business with{' '}
              <span className="bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
                AI Virtual Try-On
              </span>
            </h1>

            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Show customers how they'll look in your suits before stitching. Generate realistic visualizations in seconds,
              close deals faster, and reduce sample costs.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/signup')}
                className="btn btn-primary text-base px-8 py-3"
              >
                Start Free Trial
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' })}
                className="btn btn-outline text-base px-8 py-3"
              >
                View Pricing
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</div>
                <div className="text-sm text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Everything You Need to Grow Your Business
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Powerful features designed specifically for tailors and fashion businesses
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="card hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Choose the plan that best fits your business needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {Object.entries(PLAN_FEATURES).map(([planType, details]) => (
              <div
                key={planType}
                className={`card ${
                  planType === PLAN_TYPES.PRO
                    ? 'border-2 border-primary-500 shadow-xl'
                    : ''
                }`}
              >
                {planType === PLAN_TYPES.PRO && (
                  <div className="absolute -top-3 left-0 right-0 text-center">
                    <span className="inline-block bg-primary-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-4">
                  <h3 className="font-bold text-lg text-gray-900 mb-1">{planType}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-gray-900">
                      {formatCurrency(details.price)}
                    </span>
                    <span className="text-sm text-gray-600">/month</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {details.credits} credits/month
                  </p>
                </div>

                <div className="space-y-2 mb-6">
                  {details.features.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-xs text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate('/signup', { state: { plan: planType } })}
                  className={`w-full btn ${
                    planType === PLAN_TYPES.PRO ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  Get Started
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary-600 to-secondary-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Transform Your Business?
          </h2>
          <p className="text-lg text-white/90 mb-8">
            Join hundreds of tailors using AI to grow their business
          </p>
          <button
            onClick={() => navigate('/signup')}
            className="btn bg-white text-primary-600 hover:bg-gray-50 text-base px-8 py-3"
          >
            Start Your Free Trial
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto text-center text-sm text-gray-600">
          <p>&copy; 2025 AI VTON Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
