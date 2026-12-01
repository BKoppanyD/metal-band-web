import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, Shield, User } from 'lucide-react';
import { getAdminProfile, loginAdmin } from '../services/api';

function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) return;

    let active = true;
    getAdminProfile()
      .then(() => {
        if (active) {
          navigate('/admin', { replace: true });
        }
      })
      .catch(() => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_username');
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Add meg a felhasználónevet és a jelszót.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await loginAdmin({
        username: username.trim(),
        password
      });

      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_username', data.admin.username);
      navigate('/admin', { replace: true });
    } catch (err) {
      const apiMessage =
        err.response?.data?.message ||
        'Sikertelen bejelentkezés. Ellenőrizd az adatokat és a szervert.';
      setError(apiMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-auth-screen">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-login-icon">
            <Shield size={26} />
          </div>
          <span className="section-eyebrow">VÉDETT FELÜLET</span>
          <h1 className="admin-login-title">
            ASHEN <span className="accent-text">VEIL</span> ADMIN
          </h1>
          <p className="muted-text">
            Jelentkezz be a koncertek és a beérkezett booking üzenetek kezeléséhez.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="form-group">
            <label htmlFor="admin-username">Felhasználónév</label>
            <div className="input-with-icon">
              <User size={16} className="input-icon" />
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Jelszó</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className="form-feedback feedback-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Belépés...' : 'Bejelentkezés'}
          </button>
        </form>

        <div className="admin-login-footer">
          <Link to="/" className="back-home-link">
            <ArrowLeft size={16} />
            <span>Vissza a publikus oldalra</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;