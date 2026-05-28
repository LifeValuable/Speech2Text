import { useState } from 'react';
import { Mail } from 'lucide-react';
import Input from '../ui/Input';
import Button from '../ui/Button';

const ProfileTab = ({ profile, name, setName, onSave, saving, onRequestEmailChange }) => {
  const [newEmail, setNewEmail] = useState('');
  const [emailChanging, setEmailChanging] = useState(false);

  const handleEmailChange = async (e) => {
    e.preventDefault();
    if (!newEmail || !newEmail.includes('@')) return;
    setEmailChanging(true);
    try {
      await onRequestEmailChange(newEmail);
      setNewEmail('');
    } finally {
      setEmailChanging(false);
    }
  };

  return (
    <div className="space-y-6 max-w-md">
      <form onSubmit={onSave} className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Профиль</h2>
        <Input
          label="Имя"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ваше имя"
        />
        <Input label="Текущий email" value={profile?.email || ''} disabled readOnly />
        <Button type="submit" loading={saving}>Сохранить</Button>
      </form>

      <div className="border-t border-border-secondary pt-6">
        <form onSubmit={handleEmailChange} className="space-y-4">
          <h3 className="text-base font-semibold text-text-primary">Изменить email</h3>
          <p className="text-sm text-text-secondary">
            На новый адрес будет отправлена ссылка для подтверждения.
          </p>
          <Input
            icon={Mail}
            label="Новый email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="новый@example.com"
          />
          <Button type="submit" variant="secondary" loading={emailChanging} disabled={!newEmail}>
            Отправить ссылку
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ProfileTab;
