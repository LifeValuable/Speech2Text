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
  { id: 'profile', label: 'Профиль', icon: User },
  { id: 'security', label: 'Безопасность', icon: Shield },
  { id: 'sessions', label: 'Сессии', icon: Laptop },
  { id: 'subscription', label: 'Подписка', icon: CreditCard },
  { id: 'notifications', label: 'Уведомления', icon: Bell },
  { id: 'glossary', label: 'Глоссарий', icon: BookOpen },
  { id: 'danger', label: 'Опасная зона', icon: AlertTriangle },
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
      addToast('Профиль обновлён', 'success');
    } catch {
      addToast('Не удалось обновить профиль', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestEmailChange = async (newEmail) => {
    try {
      await requestEmailChange(newEmail);
      addToast('Ссылка подтверждения отправлена на ' + newEmail, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Не удалось отправить ссылку', 'error');
      throw err;
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) { addToast('Новый пароль должен содержать не менее 8 символов', 'error'); return; }
    if (newPassword !== confirmPassword) { addToast('Пароли не совпадают', 'error'); return; }
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      addToast('Пароль изменён', 'success');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      addToast(err.response?.data?.error || 'Не удалось изменить пароль', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOutAll = async () => {
    setSigningOutAll(true);
    try {
      await logoutAll();
      addToast('Выход выполнен на всех устройствах', 'success');
      logout();
      navigate('/login');
    } catch {
      addToast('Не удалось завершить сессии', 'error');
      setSigningOutAll(false);
    }
  };

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      const res = await createCheckout('PRO');
      if (res.data.redirectUrl) window.location.href = res.data.redirectUrl;
      else addToast('Оплата начата', 'success');
    } catch {
      addToast('Не удалось начать оплату', 'error');
    } finally {
      setUpgrading(false);
    }
  };

  const handleSubscriptionCancelled = () => {
    getSubscription().then((res) => setSubscription(res.data)).catch(() => {});
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== profile?.email) return;
    setDeleting(true);
    try {
      await deleteAccount();
      logout();
      navigate('/account-deleted');
    } catch {
      addToast('Не удалось удалить аккаунт', 'error');
      setDeleting(false);
    }
  };

  const handleToggleNotifications = async () => {
    setTogglingNotifications(true);
    const newVal = !emailNotifications;
    try {
      await updateNotificationPreferences(newVal);
      setEmailNotifications(newVal);
      addToast(newVal ? 'Email-уведомления включены' : 'Email-уведомления отключены', 'success');
    } catch {
      addToast('Не удалось обновить настройки', 'error');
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
      addToast('Данные экспортированы', 'success');
    } catch {
      addToast('Не удалось экспортировать данные', 'error');
    } finally {
      setExportingData(false);
    }
  };

  const plan = subscription?.plan || profile?.plan || 'FREE';
  const isPro = plan !== 'FREE';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Настройки — Transcriber Pro</title>
        <meta name="description" content="Управляйте аккаунтом, безопасностью и подпиской Transcriber Pro." />
      </Helmet>
      <Nav />

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Настройки</h1>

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
              <DangerTab confirmText={confirmText} setConfirmText={setConfirmText} onDelete={handleDeleteAccount} deleting={deleting} email={profile?.email ?? ''} />
            )}
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Settings;
