import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { User, Shield, CreditCard, AlertTriangle, Bell, BookOpen, Laptop } from 'lucide-react';
import {
  updateProfile, changePassword,
  getSubscription, createCheckout, deleteAccount,
  requestEmailChange, getNotificationPreferences,
  updateNotificationPreferences, exportUserData,
} from '../api';
import { logoutAll } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import ProfileTab from '../components/settings/ProfileTab';
import SecurityTab from '../components/settings/SecurityTab';
import SubscriptionTab from '../components/settings/SubscriptionTab';
import DangerTab from '../components/settings/DangerTab';
import NotificationsTab from '../components/settings/NotificationsTab';
import GlossaryTab from '../components/settings/GlossaryTab';
import SessionsTab from '../components/settings/SessionsTab';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'sessions', label: 'Sessions', icon: Laptop },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'glossary', label: 'Glossary', icon: BookOpen },
  { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
];

const Settings = () => {
  const navigate = useNavigate();
  const addToast = useToast();
  const { profile, refreshProfile, logout } = useAuth();
  const [tab, setTab] = useState('profile');

  const [name, setName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const [subscription, setSubscription] = useState(null);
  const [upgrading, setUpgrading] = useState(false);

  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [togglingNotifications, setTogglingNotifications] = useState(false);
  const [exportingData, setExportingData] = useState(false);

  useEffect(() => {
    if (profile) setName(profile.name || '');
  }, [profile]);

  useEffect(() => {
    getSubscription().then((res) => setSubscription(res.data)).catch(() => {});
    getNotificationPreferences()
      .then((res) => setEmailNotifications(res.data?.emailNotificationsEnabled ?? true))
      .catch(() => {});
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

  const handleRequestEmailChange = async (newEmail) => {
    try {
      await requestEmailChange(newEmail);
      addToast('Verification link sent to ' + newEmail, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to send verification', 'error');
      throw err;
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) { addToast('New password must be at least 8 characters', 'error'); return; }
    if (newPassword !== confirmPassword) { addToast('Passwords do not match', 'error'); return; }
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      addToast('Password changed', 'success');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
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
      if (res.data.redirectUrl) window.location.href = res.data.redirectUrl;
      else addToast('Checkout started', 'success');
    } catch {
      addToast('Failed to start checkout', 'error');
    } finally {
      setUpgrading(false);
    }
  };

  const handleSubscriptionCancelled = () => {
    getSubscription().then((res) => setSubscription(res.data)).catch(() => {});
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteAccount();
      logout();
      navigate('/account-deleted');
    } catch {
      addToast('Failed to delete account', 'error');
      setDeleting(false);
    }
  };

  const handleToggleNotifications = async () => {
    setTogglingNotifications(true);
    const newVal = !emailNotifications;
    try {
      await updateNotificationPreferences(newVal);
      setEmailNotifications(newVal);
      addToast(newVal ? 'Email notifications enabled' : 'Email notifications disabled', 'success');
    } catch {
      addToast('Failed to update preferences', 'error');
    } finally {
      setTogglingNotifications(false);
    }
  };

  const handleExportData = async () => {
    setExportingData(true);
    try {
      const res = await exportUserData();
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-transcriberpro-data.json';
      a.click();
      URL.revokeObjectURL(url);
      addToast('Data exported', 'success');
    } catch {
      addToast('Failed to export data', 'error');
    } finally {
      setExportingData(false);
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

          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 bg-bg-secondary rounded-xl border border-border-secondary p-6"
          >
            {tab === 'profile' && (
              <ProfileTab
                profile={profile}
                name={name}
                setName={setName}
                onSave={handleSaveProfile}
                saving={savingProfile}
                onRequestEmailChange={handleRequestEmailChange}
              />
            )}
            {tab === 'security' && (
              <SecurityTab
                currentPassword={currentPassword} setCurrentPassword={setCurrentPassword}
                newPassword={newPassword} setNewPassword={setNewPassword}
                confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword}
                onChangePassword={handleChangePassword} changingPassword={changingPassword}
                onSignOutAll={handleSignOutAll} signingOutAll={signingOutAll}
              />
            )}
            {tab === 'subscription' && (
              <SubscriptionTab subscription={subscription} plan={plan} isPro={isPro} onUpgrade={handleUpgrade} upgrading={upgrading} onCancelled={handleSubscriptionCancelled} />
            )}
            {tab === 'notifications' && (
              <NotificationsTab
                emailNotificationsEnabled={emailNotifications}
                onToggle={handleToggleNotifications}
                toggling={togglingNotifications}
                onExport={handleExportData}
                exporting={exportingData}
              />
            )}
            {tab === 'sessions' && <SessionsTab />}
            {tab === 'glossary' && <GlossaryTab />}
            {tab === 'danger' && (
              <DangerTab confirmText={confirmText} setConfirmText={setConfirmText} onDelete={handleDeleteAccount} deleting={deleting} />
            )}
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Settings;
