import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { statsAPI } from '../services/api';
import { 
  Video, Users, CheckCircle, TrendingUp, 
  Upload, Edit, Image, Eye 
} from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await statsAPI.getDashboard();
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-clan-purple"></div>
      </div>
    );
  }

  const getRoleIcon = () => {
    switch (user?.role) {
      case 'streamer': return <Upload className="w-6 h-6" />;
      case 'editor': return <Edit className="w-6 h-6" />;
      case 'thumbnail_designer': return <Image className="w-6 h-6" />;
      case 'supervisor': return <CheckCircle className="w-6 h-6" />;
      default: return <Users className="w-6 h-6" />;
    }
  };

  const getRoleName = () => {
    const roles = {
      streamer: 'ستريمر',
      editor: 'مونتير',
      thumbnail_designer: 'مصمم ثامنيل',
      supervisor: 'مشرف',
      admin: 'مدير'
    };
    return roles[user?.role] || user?.role;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-clan-purple text-white p-2 rounded-lg">
              {getRoleIcon()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-clan-dark">Clan Creator Studio</h1>
              <p className="text-sm text-gray-600">مرحباً، {user?.username} ({getRoleName()})</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Link to="/profile" className="text-gray-600 hover:text-clan-purple">
              الملف الشخصي
            </Link>
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats?.personal && (
            <>
              {user?.role === 'streamer' && (
                <>
                  <StatCard
                    title="مقاطع مرفوعة"
                    value={stats.personal.videosUploaded}
                    icon={<Upload className="w-6 h-6" />}
                    color="bg-blue-500"
                  />
                  <StatCard
                    title="بانتظار المراجعة"
                    value={stats.videos?.pendingReview || 0}
                    icon={<Eye className="w-6 h-6" />}
                    color="bg-yellow-500"
                  />
                  <StatCard
                    title="مقاطع منشورة"
                    value={stats.videos?.published || 0}
                    icon={<CheckCircle className="w-6 h-6" />}
                    color="bg-green-500"
                  />
                </>
              )}

              {user?.role === 'editor' && (
                <>
                  <StatCard
                    title="مهام معلقة"
                    value={stats.tasks?.pending || 0}
                    icon={<Edit className="w-6 h-6" />}
                    color="bg-purple-500"
                  />
                  <StatCard
                    title="قيد العمل"
                    value={stats.tasks?.inProgress || 0}
                    icon={<Video className="w-6 h-6" />}
                    color="bg-blue-500"
                  />
                  <StatCard
                    title="مكتملة"
                    value={stats.tasks?.completed || 0}
                    icon={<CheckCircle className="w-6 h-6" />}
                    color="bg-green-500"
                  />
                </>
              )}

              {user?.role === 'thumbnail_designer' && (
                <>
                  <StatCard
                    title="ثامنيل مطلوبة"
                    value={stats.tasks?.pending || 0}
                    icon={<Image className="w-6 h-6" />}
                    color="bg-pink-500"
                  />
                  <StatCard
                    title="مكتملة"
                    value={stats.tasks?.completed || 0}
                    icon={<CheckCircle className="w-6 h-6" />}
                    color="bg-green-500"
                  />
                </>
              )}

              {user?.role === 'supervisor' && (
                <>
                  <StatCard
                    title="بانتظار المراجعة"
                    value={stats.videos?.awaitingReview || 0}
                    icon={<Eye className="w-6 h-6" />}
                    color="bg-yellow-500"
                  />
                  <StatCard
                    title="موافق عليها"
                    value={stats.videos?.approved || 0}
                    icon={<CheckCircle className="w-6 h-6" />}
                    color="bg-green-500"
                  />
                  <StatCard
                    title="مرفوضة"
                    value={stats.videos?.rejected || 0}
                    icon={<Video className="w-6 h-6" />}
                    color="bg-red-500"
                  />
                </>
              )}
            </>
          )}
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/videos"
            className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="bg-clan-purple text-white p-3 rounded-lg">
                <Video className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-clan-dark">المقاطع</h3>
                <p className="text-gray-600">إدارة جميع المقاطع</p>
              </div>
            </div>
          </Link>

          <Link
            to="/tasks"
            className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="bg-clan-purple text-white p-3 rounded-lg">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-clan-dark">المهام</h3>
                <p className="text-gray-600">متابعة المهام المكلفة بها</p>
              </div>
            </div>
          </Link>

          <Link
            to="/stats"
            className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="bg-clan-purple text-white p-3 rounded-lg">
                <TrendingUp className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-clan-dark">الإحصائيات</h3>
                <p className="text-gray-600">تحليل الأداء والتفاعل</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Recent Activity */}
        {stats?.recentVideos && stats.recentVideos.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-clan-dark mb-4">آخر المقاطع</h2>
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">العنوان</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الإحصائيات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {stats.recentVideos.map((video) => (
                    <tr key={video._id}>
                      <td className="px-6 py-4 text-sm text-gray-900">{video.title}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={video.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {video.stats?.views || 0} مشاهدة
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-xl shadow-md">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-600 text-sm">{title}</p>
        <p className="text-3xl font-bold text-clan-dark mt-1">{value}</p>
      </div>
      <div className={`${color} text-white p-3 rounded-lg`}>
        {icon}
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const statusStyles = {
    pending: 'bg-yellow-100 text-yellow-800',
    assigned: 'bg-blue-100 text-blue-800',
    editing: 'bg-purple-100 text-purple-800',
    thumbnail_needed: 'bg-pink-100 text-pink-800',
    review: 'bg-orange-100 text-orange-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    published: 'bg-emerald-100 text-emerald-800'
  };

  const statusLabels = {
    pending: 'معلق',
    assigned: 'مكلف',
    editing: 'قيد المونتاج',
    thumbnail_needed: 'بانتظار الثامنيل',
    review: 'قيد المراجعة',
    approved: 'موافق عليه',
    rejected: 'مرفوض',
    published: 'منشور'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusStyles[status] || 'bg-gray-100 text-gray-800'}`}>
      {statusLabels[status] || status}
    </span>
  );
};

export default Dashboard;
