import { useAuth } from '../context/AuthContext';

const VideoUpload = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold mb-6">رفع مقطع جديد</h1>
      <p className="text-gray-600">صفحة رفع المقاطع - قيد التطوير</p>
    </div>
  );
};

export default VideoUpload;
