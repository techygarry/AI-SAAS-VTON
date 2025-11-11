import { useState, useEffect } from 'react';
import {
  Users,
  Wand2,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Activity,
  Calendar,
  BarChart3,
  Zap,
  AlertCircle,
  UserCheck,
  UserX
} from 'lucide-react';
import { adminService } from '../../api/services';
import { PLAN_TYPES } from '../../constants';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data } = await adminService.getStats();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      toast.error('Failed to load statistics');
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12 text-gray-500">
        <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>Failed to load statistics</p>
        <button onClick={fetchStats} className="btn btn-outline mt-4">
          Retry
        </button>
      </div>
    );
  }

  const successRate = stats.generations.total > 0
    ? ((stats.generations.successful / stats.generations.total) * 100).toFixed(1)
    : 0;

  const activeRate = stats.owners.total > 0
    ? ((stats.owners.active / stats.owners.total) * 100).toFixed(1)
    : 0;

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-600 mt-1">Platform statistics and overview</p>
      </div>

      {/* User Stats */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" />
          User Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {stats.owners.total}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Users</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {stats.owners.active}
                </p>
                <p className="text-xs text-gray-500 mt-1">{activeRate}% of total</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Paused Users</p>
                <p className="text-3xl font-bold text-yellow-600 mt-1">
                  {stats.owners.paused}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Deleted Users</p>
                <p className="text-3xl font-bold text-red-600 mt-1">
                  {stats.owners.deleted}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <UserX className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Generation Stats */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Wand2 className="w-5 h-5" />
          Generation Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Generations</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {stats.generations.total.toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Successful</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {stats.generations.successful.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1">{successRate}% success rate</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Failed</p>
                <p className="text-3xl font-bold text-red-600 mt-1">
                  {stats.generations.failed.toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg. Generation Time</p>
                <p className="text-3xl font-bold text-purple-600 mt-1">
                  {stats.average_ttgi.toFixed(1)}s
                </p>
                <p className="text-xs text-gray-500 mt-1">Time to Generate Image</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                <Zap className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Recent Activity
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Today</p>
              <Calendar className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {stats.generations.today.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">Generations today</p>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">This Week</p>
              <TrendingUp className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {stats.generations.this_week.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">Generations this week</p>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <BarChart3 className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {stats.generations.this_month.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">Generations this month</p>
          </div>
        </div>
      </div>

      {/* Generations by Plan */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          Generations by Plan Type
        </h2>
        <div className="card">
          <div className="space-y-4">
            {stats.generations_by_plan && stats.generations_by_plan.length > 0 ? (
              stats.generations_by_plan.map((plan) => {
                const percentage = ((plan.count / stats.generations.total) * 100).toFixed(1);
                const planType = plan._id || 'Unknown';

                let badgeVariant = 'default';
                if (planType === PLAN_TYPES.PRO_PLUS) badgeVariant = 'primary';
                else if (planType === PLAN_TYPES.PRO) badgeVariant = 'info';

                return (
                  <div key={plan._id || 'unknown'}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={badgeVariant}>{planType}</Badge>
                        <span className="text-sm text-gray-600">
                          {plan.count.toLocaleString()} generations
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          planType === PLAN_TYPES.PRO_PLUS
                            ? 'bg-primary-600'
                            : planType === PLAN_TYPES.PRO
                            ? 'bg-blue-600'
                            : 'bg-gray-600'
                        }`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center text-gray-500 py-8">No generation data available</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <a href="/admin/users" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Manage Users</p>
                <p className="text-xs text-gray-500">View and edit users</p>
              </div>
            </div>
          </a>

          <a href="/admin/subscriptions" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Activity className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Subscriptions</p>
                <p className="text-xs text-gray-500">Manage subscriptions</p>
              </div>
            </div>
          </a>

          <a href="/admin/categories" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Categories</p>
                <p className="text-xs text-gray-500">Manage defaults</p>
              </div>
            </div>
          </a>

          {/* Analytics tile removed (not implemented yet) */}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
