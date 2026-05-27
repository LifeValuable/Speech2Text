import React, { useState, useEffect } from 'react';
import { Loader2, Monitor, Smartphone, Globe, LogOut, RefreshCw } from 'lucide-react';
import { getSessions, revokeSession, revokeAllSessions } from '../../api/user';
import { useToast } from '../Toast';

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const DeviceIcon = ({ userAgent = '' }) => {
  const ua = userAgent.toLowerCase();
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return <Smartphone size={16} className="text-text-tertiary shrink-0" />;
  }
  return <Monitor size={16} className="text-text-tertiary shrink-0" />;
};

const SessionsTab = ({ onSignedOutAll }) => {
  const addToast = useToast();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const load = () => {
    setLoading(true);
    getSessions()
      .then((res) => setSessions(res.data ?? []))
      .catch(() => addToast('Failed to load sessions', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRevoke = async (sessionId) => {
    setRevoking(sessionId);
    try {
      await revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      addToast('Session revoked', 'success');
    } catch {
      addToast('Failed to revoke session', 'error');
    } finally {
      setRevoking(null);
    }
  };

  const handleRevokeAll = async () => {
    if (!window.confirm('Sign out all other devices? Your current session will remain active.')) return;
    setRevokingAll(true);
    try {
      await revokeAllSessions();
      addToast('All other sessions signed out', 'success');
      onSignedOutAll?.();
      load();
    } catch {
      addToast('Failed to sign out all sessions', 'error');
    } finally {
      setRevokingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 size={20} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Active Sessions</h2>
          <p className="text-xs text-text-tertiary mt-0.5">Devices and browsers currently signed in to your account.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="p-2 rounded-lg hover:bg-bg-tertiary text-text-tertiary transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={handleRevokeAll}
            disabled={revokingAll || sessions.length <= 1}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-error/40 text-error hover:bg-error/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {revokingAll ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />}
            Sign out all others
          </button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <p className="text-sm text-text-tertiary text-center py-8">No active sessions found.</p>
      ) : (
        <div className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className={`flex items-center gap-3 p-4 rounded-xl border transition-colors ${
                s.current
                  ? 'bg-accent-soft border-accent/20'
                  : 'bg-bg-secondary border-border-secondary hover:border-border-primary'
              }`}
            >
              <DeviceIcon userAgent={s.userAgent} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-text-primary truncate">
                    {s.deviceName || s.userAgent?.split('(')[0]?.trim() || 'Unknown device'}
                  </span>
                  {s.current && (
                    <span className="px-1.5 py-0.5 text-xs font-medium bg-accent text-white rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                  {s.ipAddress && (
                    <span className="flex items-center gap-1 text-xs text-text-tertiary">
                      <Globe size={10} />
                      {s.ipAddress}
                    </span>
                  )}
                  <span className="text-xs text-text-tertiary">
                    Last active: {formatDate(s.lastActiveAt || s.createdAt)}
                  </span>
                </div>
              </div>

              {!s.current && (
                <button
                  onClick={() => handleRevoke(s.id)}
                  disabled={revoking === s.id}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-text-tertiary hover:text-error hover:bg-error/10 disabled:opacity-40 transition-colors"
                  title="Sign out this device"
                >
                  {revoking === s.id ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />}
                  Sign out
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SessionsTab;
