import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Video, Users, Image, CheckCircle } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-clan-dark to-clan-purple p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-clan-dark mb-2">Clan Creator Studio</h1>
          <p className="text-gray-600">منصة إدارة محتوى الكلانات</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-clan-purple focus:border-transparent"
              placeholder="example@clan.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              كلمة المرور
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-clan-purple focus:border-transparent"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-clan-purple hover:bg-clan-purple/90 text-white font-bold py-3 rounded-lg transition duration-200 disabled:opacity-50"
          >
            {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            ليس لديك حساب؟{' '}
            <Link to="/register" className="text-clan-purple hover:underline font-medium">
              إنشاء حساب جديد
            </Link>
          </p>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-4 gap-4 text-center text-xs text-gray-500">
            <div className="flex flex-col items-center">
              <Video className="w-6 h-6 mb-1 text-clan-purple" />
              <span>ستريمرز</span>
            </div>
            <div className="flex flex-col items-center">
              <Users className="w-6 h-6 mb-1 text-clan-purple" />
              <span>مونتيرز</span>
            </div>
            <div className="flex flex-col items-center">
              <Image className="w-6 h-6 mb-1 text-clan-purple" />
              <span>ثامنيل</span>
            </div>
            <div className="flex flex-col items-center">
              <CheckCircle className="w-6 h-6 mb-1 text-clan-purple" />
              <span>مشرفين</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
