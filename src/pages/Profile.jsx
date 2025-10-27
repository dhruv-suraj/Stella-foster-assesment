import { useState, useEffect } from 'react';
import { User, Mail, Phone, Lock, Camera, Loader, AlertCircle, CheckCircle } from 'lucide-react';
import { API_URL } from '../config/api';
import styles from './Profile.module.css';

export default function Profile({ token, organizationId, userEmail }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('info'); // 'info' or 'password'

  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    avatar_url: '',
  });

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`${API_URL}/api/users/profile/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setProfile(data);
          setFormData({
            full_name: data.full_name || '',
            phone_number: data.phone_number || '',
            avatar_url: data.avatar_url || '',
          });
        } else {
          throw new Error('Failed to load profile');
        }
      } catch (err) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      fetchProfile();
    }
  }, [token]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError('');
    setSuccess('');
  };

  const handlePasswordChange = (field, value) => {
    setPasswordData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError('');
    setSuccess('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/api/users/profile/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update profile');
      }

      const data = await response.json();
      setProfile(data.user);
      setSuccess('Profile updated successfully');

      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    setSuccess('');

    // Validation
    if (!passwordData.old_password || !passwordData.new_password || !passwordData.confirm_password) {
      setError('All password fields are required');
      setIsSaving(false);
      return;
    }

    if (passwordData.new_password !== passwordData.confirm_password) {
      setError('New passwords do not match');
      setIsSaving(false);
      return;
    }

    if (passwordData.new_password.length < 8) {
      setError('Password must be at least 8 characters');
      setIsSaving(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/users/profile/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          old_password: passwordData.old_password,
          new_password: passwordData.new_password,
          confirm_password: passwordData.confirm_password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to change password');
      }

      setSuccess('Password changed successfully');
      setPasswordData({
        old_password: '',
        new_password: '',
        confirm_password: '',
      });

      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <Loader size={32} className={styles.spinner} />
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <AlertCircle size={32} />
          <p>Failed to load profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>My Profile</h1>
        <p className={styles.subtitle}>Manage your account information and security</p>
      </div>

      {error && (
        <div className={styles.errorAlert}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className={styles.successAlert}>
          <CheckCircle size={20} />
          <span>{success}</span>
        </div>
      )}

      <div className={styles.card}>
        {/* Tab Navigation */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'info' ? styles.active : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <User size={18} />
            Account Information
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'password' ? styles.active : ''}`}
            onClick={() => setActiveTab('password')}
          >
            <Lock size={18} />
            Change Password
          </button>
        </div>

        {/* Account Information Tab */}
        {activeTab === 'info' && (
          <form onSubmit={handleSaveProfile} className={styles.form}>
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Personal Information</h2>

              <div className={styles.formGroup}>
                <label className={styles.label}>Email Address</label>
                <div className={styles.readOnlyField}>
                  <Mail size={18} />
                  <span>{profile.email}</span>
                </div>
                <p className={styles.hint}>Email cannot be changed</p>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="full_name">
                  Full Name
                </label>
                <input
                  id="full_name"
                  type="text"
                  className={styles.input}
                  value={formData.full_name}
                  onChange={(e) => handleInputChange('full_name', e.target.value)}
                  placeholder="Your full name"
                  disabled={isSaving}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="phone_number">
                  Phone Number
                </label>
                <div className={styles.inputWrapper}>
                  <Phone size={18} />
                  <input
                    id="phone_number"
                    type="tel"
                    className={styles.input}
                    value={formData.phone_number}
                    onChange={(e) => handleInputChange('phone_number', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="avatar_url">
                  Avatar URL
                </label>
                <div className={styles.inputWrapper}>
                  <Camera size={18} />
                  <input
                    id="avatar_url"
                    type="url"
                    className={styles.input}
                    value={formData.avatar_url}
                    onChange={(e) => handleInputChange('avatar_url', e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>

            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Account Details</h2>

              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Role</span>
                  <span className={styles.infoValue}>{profile.role}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Account Status</span>
                  <span className={`${styles.infoValue} ${profile.is_active ? styles.active : styles.inactive}`}>
                    {profile.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Email Verified</span>
                  <span className={`${styles.infoValue} ${profile.email_verified ? styles.verified : styles.unverified}`}>
                    {profile.email_verified ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Last Login</span>
                  <span className={styles.infoValue}>
                    {profile.last_login_at
                      ? new Date(profile.last_login_at).toLocaleDateString()
                      : 'Never'}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.submitButton}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader size={18} className={styles.spinner} />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </form>
        )}

        {/* Change Password Tab */}
        {activeTab === 'password' && (
          <form onSubmit={handleChangePassword} className={styles.form}>
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Change Password</h2>
              <p className={styles.sectionDescription}>
                Enter your current password and then choose a new password
              </p>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="old_password">
                  Current Password
                </label>
                <div className={styles.inputWrapper}>
                  <Lock size={18} />
                  <input
                    id="old_password"
                    type="password"
                    className={styles.input}
                    value={passwordData.old_password}
                    onChange={(e) => handlePasswordChange('old_password', e.target.value)}
                    placeholder="Enter current password"
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="new_password">
                  New Password
                </label>
                <div className={styles.inputWrapper}>
                  <Lock size={18} />
                  <input
                    id="new_password"
                    type="password"
                    className={styles.input}
                    value={passwordData.new_password}
                    onChange={(e) => handlePasswordChange('new_password', e.target.value)}
                    placeholder="Enter new password (min 8 characters)"
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="confirm_password">
                  Confirm New Password
                </label>
                <div className={styles.inputWrapper}>
                  <Lock size={18} />
                  <input
                    id="confirm_password"
                    type="password"
                    className={styles.input}
                    value={passwordData.confirm_password}
                    onChange={(e) => handlePasswordChange('confirm_password', e.target.value)}
                    placeholder="Confirm new password"
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.submitButton}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader size={18} className={styles.spinner} />
                    Updating...
                  </>
                ) : (
                  'Update Password'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
