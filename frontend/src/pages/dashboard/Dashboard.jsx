import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wand2,
  TrendingUp,
  Users,
  Image,
  Coins,
  ArrowUpRight,
  Clock
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { generationService } from '../../api/services';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import { formatCurrency, formatRelativeTime } from '../../utils/formatters';
import { PLAN_FEATURES } from '../../constants';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentGenerations, setRecentGenerations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data } = await generationService.getAll({ page: 1, limit: 5 });
      setRecentGenerations(data.data.items || []);

      // Mock stats for now
      setStats({
        totalGenerations: data.data.pagination?.total || 0,
        thisMonth: 45,
        creditsUsed: (PLAN_FEATURES[user?.plan_type]?.credits || 300) - (user?.credits_remaining || 0),
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: 'Credits Remaining',
      value: user?.credits_remaining || 0,
      change: null,
      icon: Coins,
      color: 'text-primary-600',
      bgColor: 'bg-primary-100',
    },
    {
      label: 'Total Generations',
      value: stats?.totalGenerations || 0,
      change: null,
      icon: Image,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      label: 'This Month',
      value: stats?.thisMonth || 0,
      change: '+12%',
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      label: 'Credits Used',
      value: stats?.creditsUsed || 0,
      change: null,
      icon: Clock,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">
            Welcome back, {user?.name}!
          </p>
        </div>

        <button
          onClick={() => navigate('/dashboard/generate')}
          className="btn btn-primary"
        >
          <Wand2 className="w-4 h-4" />
          Generate Now
        </button>
      </div>

      {/* Plan Info */}
      <div className="card bg-gradient-to-br from-primary-600 to-secondary-600 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/80 mb-1">Current Plan</p>
            <h3 className="text-xl font-bold">{user?.plan_type}</h3>
            <p className="text-sm text-white/90 mt-2">
              {PLAN_FEATURES[user?.plan_type]?.credits} credits per month
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard/billing')}
            className="btn bg-white text-primary-600 hover:bg-white/90"
          >
            Upgrade Plan
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className="stat-card">
            <div className="flex items-center justify-between">
              <div className={`w-10 h-10 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              {stat.change && (
                <span className="text-xs font-medium text-green-600">
                  {stat.change}
                </span>
              )}
            </div>
            <p className="stat-card-label mt-3">{stat.label}</p>
            <p className="stat-card-value">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Generations */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Recent Generations</h3>
          <button
            onClick={() => navigate('/dashboard/generations')}
            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
          >
            View All →
          </button>
        </div>

        {recentGenerations.length === 0 ? (
          <div className="text-center py-8">
            <Image className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-600 mb-4">No generations yet</p>
            <button
              onClick={() => navigate('/dashboard/generate')}
              className="btn btn-primary text-sm"
            >
              <Wand2 className="w-4 h-4" />
              Create Your First Generation
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentGenerations.map((gen) => (
              <div
                key={gen.generation_id}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <img
                  src={gen.output_thumbnail_url || gen.output_image_url}
                  alt="Generation"
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {gen.customer_name || 'Customer'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatRelativeTime(gen.createdAt)}
                  </p>
                </div>
                <Badge variant={gen.status === 'Success' ? 'success' : 'error'}>
                  {gen.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button
          onClick={() => navigate('/dashboard/customers')}
          className="card hover:shadow-lg transition-shadow text-left"
        >
          <Users className="w-8 h-8 text-primary-600 mb-3" />
          <h4 className="font-semibold text-gray-900 mb-1">Manage Customers</h4>
          <p className="text-xs text-gray-600">Add and organize your customer database</p>
        </button>

        <button
          onClick={() => navigate('/dashboard/products')}
          className="card hover:shadow-lg transition-shadow text-left"
        >
          <Image className="w-8 h-8 text-blue-600 mb-3" />
          <h4 className="font-semibold text-gray-900 mb-1">Product Library</h4>
          <p className="text-xs text-gray-600">Manage your suit and garment collection</p>
        </button>

        <button
          onClick={() => navigate('/dashboard/billing')}
          className="card hover:shadow-lg transition-shadow text-left"
        >
          <Coins className="w-8 h-8 text-green-600 mb-3" />
          <h4 className="font-semibold text-gray-900 mb-1">Top-up Credits</h4>
          <p className="text-xs text-gray-600">Purchase additional credits anytime</p>
        </button>

        <button
          onClick={() => navigate('/dashboard/generations')}
          className="card hover:shadow-lg transition-shadow text-left"
        >
          <Image className="w-8 h-8 text-purple-600 mb-3" />
          <h4 className="font-semibold text-gray-900 mb-1">Generation History</h4>
          <p className="text-xs text-gray-600">Browse and manage past AI results</p>
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
