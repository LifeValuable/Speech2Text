import { useState, useEffect } from 'react';
import { Loader2, Save } from 'lucide-react';
import { getAdminConfig, updateAdminConfig } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';

const AdminConfig = () => {
  const addToast = useToast();
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [freeLimit, setFreeLimit] = useState('');
  const [registrationEnabled, setRegistrationEnabled] = useState(true);

  useEffect(() => {
    getAdminConfig()
      .then((res) => {
        setConfig(res.data);
        setFreeLimit(String(res.data.freeMonthlyLimit));
        setRegistrationEnabled(res.data.registrationEnabled);
      })
      .catch(() => addToast('Failed to load config', 'error'))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    const limit = parseInt(freeLimit, 10);
    if (isNaN(limit) || limit < 1) {
      addToast('Free monthly limit must be a positive number', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await updateAdminConfig({
        freeMonthlyLimit: limit,
        registrationEnabled,
      });
      setConfig(res.data);
      addToast('Configuration saved', 'success');
    } catch {
      addToast('Failed to save config', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 size={24} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Configuration</h1>

      <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-text-primary">
            Free plan monthly limit
          </label>
          <p className="text-xs text-text-tertiary">
            Maximum number of transcriptions per month for FREE users. Takes effect immediately.
          </p>
          <input
            type="number"
            min="1"
            value={freeLimit}
            onChange={(e) => setFreeLimit(e.target.value)}
            className="w-32 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-text-primary">
            User registration
          </label>
          <p className="text-xs text-text-tertiary">
            When disabled, new users cannot sign up. Existing accounts are not affected.
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setRegistrationEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 ${
                registrationEnabled ? 'bg-accent' : 'bg-bg-tertiary border border-border-primary'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition duration-200 ease-in-out ${
                  registrationEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-sm text-text-secondary">
              {registrationEnabled ? 'Registration open' : 'Registration closed'}
            </span>
          </div>
        </div>

        <div className="pt-2">
          <Button icon={Save} onClick={handleSave} loading={saving}>
            Save configuration
          </Button>
        </div>
      </div>

      {config && (
        <p className="text-xs text-text-tertiary mt-4">
          Note: Configuration is stored in memory and resets on server restart.
          For persistent config, update application.properties.
        </p>
      )}
    </div>
  );
};

export default AdminConfig;
