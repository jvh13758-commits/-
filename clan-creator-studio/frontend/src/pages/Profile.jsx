import { useAuth } from '../context/AuthContext';
const Profile = () => {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold mb-6">الملف الشخصي</h1>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p><strong>الاسم:</strong> {user?.username}</p>
        <p><strong>البريد:</strong> {user?.email}</p>
        <p><strong>الدور:</strong> {user?.role}</p>
      </div>
    </div>
  );
};
export default Profile;
