import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { User, Shield, CreditCard, AlertTriangle } from 'lucide-react';
import {
  updateProfile, changePassword, logoutAll,
  getSubscription, createCheckout, deleteAccount,
} from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
];

const Settings = () => {
  const navigate = useNavigate();
  const addToast = useToast();
  const { profile, refreshProfile, logout } = useAuth();
  const [tab, setTab] = useState('profile');

  /* Profile */
  const [name, setName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  /* Security */
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  /* Subscription */
  const [subscription, setSubscription] = useState(null);
  const [upgrading, setUpgrading] = useState(false);

  /* Danger */
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) setName(profile.name || '');
  }, [profile]);

  useEffect(() => {
    getSubscription().then((res) => setSubscription(res.data)).catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(name);
      await refreshProfile();
      addToast('Profile updated', 'success');
    } catch {
      addToast('Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      addToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('Passwords do not match', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      addToast('Password changed', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to change password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOutAll = async () => {
    setSigningOutAll(true);
    try {
      await logoutAll();
      addToast('Signed out from all devices', 'success');
      logout();
      navigate('/login');
    } catch {
      addToast('Failed to sign out all devices', 'error');
      setSigningOutAll(false);
    }
  };

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      const res = await createCheckout('PRO');
      if (res.data.redirectUrl) {
        window.location.href = res.data.redirectUrl;
      } else {
        addToast('Checkout started', 'success');
      }
    } catch {
      addToast('Failed to start checkout', 'error');
    } finally {
      setUpgrading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteAccount();
      logout();
      navigate('/');
    } catch {
      addToast('Failed to delete account', 'error');
      setDeleting(false);
    }
  };

  const plan = subscription?.plan || profile?.plan || 'FREE';
  const isPro = plan !== 'FREE';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Settings — Transcriber Pro</title>
        <meta name="description" content="Manage your Transcriber Pro account, security and subscription." />
      </Helmet>
      <Nav />

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Settings</h1>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar tabs */}
          <nav className="md:w-52 shrink-0 flex md:flex-col gap-1 overflow-x-auto">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors text-left ${
                  tab === id
                    ? 'bg-accent-soft text-accent'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 bg-bg-secondary rounded-xl border border-border-secondary p-6"
          >
            {tab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
                <h2 className="text-lg font-semibold text-text-primary">Profile</h2>
                <Input
                  label="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
                <Input label="Email" value={profile?.email || ''} disabled readOnly />
                <Button type="submit" loading={savingProfile}>Save changes</Button>
              </form>
            )}

            {tab === 'security' && (
              <div className="space-y-8 max-w-md">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <h2 className="text-lg font-semibold text-text-primary">Change password</h2>
                  <Input
                    label="Current password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                  <Input
                    label="New password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Min. 8 characters"
                  />
                  <Input
                    label="Confirm new password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <Button type="submit" loading={changingPassword}>Update password</Button>
                </form>

                <div className="pt-6 border-t border-border-secondary">
                  <h3 className="text-sm font-semibold text-text-primary mb-1">Sessions</h3>
                  <p className="text-sm text-text-secondary mb-3">
                    Sign out from all devices. You'll need to sign in again.
                  </p>
                  <Button variant="secondary" loading={signingOutAll} onClick={handleSignOutAll}>
                    Sign out all devices
                  </Button>
                </div>
              </div>
            )}

            {tab === 'subscription' && (
              <div className="space-y-4 max-w-md">
                <h2 className="text-lg font-semibold text-text-primary">Subscription</h2>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-secondary">Current plan:</span>
                  <Badge variant={isPro ? 'success' : 'default'}>{plan}</Badge>
                </div>
                <div className="text-sm text-text-secondary">
                  Status: <span className="text-text-primary font-medium">{subscription?.status || 'INACTIVE'}</span>
                </div>
                {subscription?.currentPeriodEnd && subscription.currentPeriodEnd !== 'N/A' && (
                  <div className="text-sm text-text-secondary">
                    Renews / ends:{' '}
                    <span className="text-text-primary font-medium">
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                <div className="pt-2">
                  {isPro ? (
                    <Button variant="secondary" onClick={handleUpgrade} loading={upgrading}>
                      Manage subscription
                    </Button>
                  ) : (
                    <Button onClick={handleUpgrade} loading={upgrading}>
                      Upgrade to Pro
                    </Button>
                  )}
                </div>
              </div>
            )}

            {tab === 'danger' && (
              <div className="space-y-4 max-w-md">
                <h2 className="text-lg font-semibold text-error">Delete account</h2>
                <p className="text-sm text-text-secondary">
                  This permanently deletes your account, all transcriptions and audio files.
                  This action cannot be undone.
                </p>
                <div className="bg-error-soft border border-error/20 rounded-xl p-4 space-y-3">
                  <p className="text-sm text-text-primary">
                    Type <span className="font-mono font-bold">DELETE</span> to confirm.
                  </p>
                  <Input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                  />
                  <Button
                    variant="danger"
                    disabled={confirmText !== 'DELETE'}
                    loading={deleting}
                    onClick={handleDeleteAccount}
                  >
                    Delete my account
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Settings;
