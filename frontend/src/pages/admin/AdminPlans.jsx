import React, { useState, useEffect } from 'react';
import { Loader2, Save, Check, Info } from 'lucide-react';
import { getAdminPlans, updateAdminPlan, getAdminConfig, updateAdminConfig } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';

const FIELD_META = {
  monthlyMinutes:      { label: 'Minutes / month',      type: 'number', hint: '0 = unlimited.' },
  price:               { label: 'Price (USD/month)',     type: 'number', hint: 'Shown on the pricing page.' },
  maxFileSizeMb:       { label: 'Max file size (MB)',    type: 'number', hint: 'Maximum upload size per file.' },
  prodamusPaymentLink: { label: 'Prodamus payment link', type: 'text',   hint: 'Full URL of the Prodamus payment form for this plan.' },
};

const PLAN_BADGE = {
  FREE:      { label: 'Free',      cls: 'bg-bg-tertiary text-text-tertiary border-border-secondary' },
  BASIC:     { label: 'Basic',     cls: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  REPORTER:  { label: 'Reporter',  cls: 'bg-accent/15 text-accent border-accent/20' },
  EDITORIAL: { label: 'Editorial', cls: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  BUREAU:    { label: 'Bureau',    cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
};

const PlanCard = ({ plan, onSave }) => {
  const addToast = useToast();
  const [fields, setFields] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFields({
      monthlyMinutes:      plan.monthlyMinutes      ?? '',
      price:               plan.price               ?? '',
      maxFileSizeMb:       plan.maxFileSizeMb       ?? '',
      prodamusPaymentLink: plan.prodamusPaymentLink ?? '',
    });
  }, [plan]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateAdminPlan(plan.id, {
        monthlyMinutes:      Number(fields.monthlyMinutes)  || 0,
        price:               Number(fields.price)           || 0,
        maxFileSizeMb:       Number(fields.maxFileSizeMb)   || 0,
        prodamusPaymentLink: fields.prodamusPaymentLink || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSave?.();
      addToast(`Plan "${plan.name}" updated — takes effect immediately`, 'success');
    } catch {
      addToast('Failed to update plan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const badge = PLAN_BADGE[plan.id] ?? { label: plan.id, cls: 'bg-bg-tertiary text-text-tertiary border-border-secondary' };

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6">
      <div className="flex items-center gap-3 mb-5">
        <h3 className="text-base font-semibold text-text-primary">{plan.name}</h3>
        <span className={`px-2 py-0.5 text-xs rounded-full border ${badge.cls}`}>{badge.label}</span>
        {plan.monthlyMinutes > 0 && (
          <span className="text-xs text-text-tertiary ml-auto">{plan.monthlyMinutes} min/mo</span>
        )}
        {plan.monthlyMinutes === 0 && (
          <span className="text-xs text-text-tertiary ml-auto">Unlimited</span>
        )}
      </div>

      <div className="space-y-4">
        {Object.entries(FIELD_META).map(([key, meta]) => (
          <div key={key} className="space-y-1">
            <label className="block text-sm font-medium text-text-primary">{meta.label}</label>
            {meta.hint && <p className="text-xs text-text-tertiary">{meta.hint}</p>}
            <input
              type={meta.type}
              value={fields[key] ?? ''}
              onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))}
              className="w-full max-w-xs bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-border-secondary">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : <Save size={14} />}
          {saved ? 'Saved!' : 'Save plan'}
        </button>
      </div>
    </div>
  );
};

const ConfigSection = () => {
  const addToast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);

  useEffect(() => {
    getAdminConfig()
      .then((res) => {
        setRegistrationEnabled(res.data.registrationEnabled ?? true);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateAdminConfig({ registrationEnabled });
      addToast('Configuration saved', 'success');
    } catch {
      addToast('Failed to save config', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex py-8"><Loader2 size={18} className="text-text-tertiary animate-spin" /></div>;
  }

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-primary">User registration</label>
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

      <Button icon={Save} onClick={handleSave} loading={saving}>
        Save configuration
      </Button>
    </div>
  );
};

const AdminPlans = () => {
  const addToast = useToast();
  const [plans, setPlans] = useState(null);
  const [loading, setLoading] = useState(true);

  const DEFAULT_PLANS = [
    { id: 'FREE',      name: 'Free',      monthlyMinutes: 30,   maxFileSizeMb: 100, price: 0,  prodamusPaymentLink: null },
    { id: 'BASIC',     name: 'Basic',     monthlyMinutes: 300,  maxFileSizeMb: 200, price: 4,  prodamusPaymentLink: null },
    { id: 'REPORTER',  name: 'Reporter',  monthlyMinutes: 1000, maxFileSizeMb: 500, price: 12, prodamusPaymentLink: null },
    { id: 'EDITORIAL', name: 'Editorial', monthlyMinutes: 2900, maxFileSizeMb: 500, price: 29, prodamusPaymentLink: null },
    { id: 'BUREAU',    name: 'Bureau',    monthlyMinutes: 5400, maxFileSizeMb: 500, price: 49, prodamusPaymentLink: null },
  ];

  const load = () => {
    setLoading(true);
    getAdminPlans()
      .then((res) => setPlans(res.data ?? DEFAULT_PLANS))
      .catch(() => {
        addToast('Could not load plans from server — showing defaults', 'warning');
        setPlans(DEFAULT_PLANS);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 size={24} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Plans */}
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Plans & Configuration</h1>
          <p className="text-sm text-text-tertiary mt-1">
            Changes to plans apply immediately for all users — no restart needed.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onSave={load} />
          ))}
        </div>

        <div className="mt-6 p-4 bg-bg-secondary border border-border-secondary rounded-xl flex gap-3">
          <Info size={14} className="text-text-tertiary shrink-0 mt-0.5" />
          <ul className="text-xs text-text-tertiary space-y-1">
            <li>Monthly minutes = 0 means unlimited. The limit is checked against completed transcriptions.</li>
            <li>Prodamus payment link — full URL of the payment form. Backend appends HMAC-signed params at checkout time.</li>
            <li>To override limits for a specific user, use <strong className="text-text-secondary">Admin → Users → user detail</strong>.</li>
          </ul>
        </div>
      </div>

      {/* Global config */}
      <div>
        <h2 className="text-lg font-semibold text-text-primary mb-4">Global configuration</h2>
        <ConfigSection />
        <p className="text-xs text-text-tertiary mt-3">
          Registration toggle is in-memory and resets on server restart.
        </p>
      </div>
    </div>
  );
};

export default AdminPlans;
