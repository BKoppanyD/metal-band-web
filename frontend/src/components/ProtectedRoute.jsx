import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getAdminProfile } from '../services/api';

function ProtectedRoute({ children }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('admin_token');

    if (!token) {
      setStatus('unauthorized');
      return undefined;
    }

    async function verifySession() {
      try {
        const data = await getAdminProfile();
        if (active) {
          if (data?.admin?.username) {
            localStorage.setItem('admin_username', data.admin.username);
          }
          setStatus('authorized');
        }
      } catch (err) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_username');
        if (active) {
          setStatus('unauthorized');
        }
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="admin-auth-screen">
        <div className="state-box">Munkamenet ellenőrzése...</div>
      </div>
    );
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

export default ProtectedRoute;