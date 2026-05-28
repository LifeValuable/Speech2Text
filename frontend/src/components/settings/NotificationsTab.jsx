import { Download, Bell } from 'lucide-react';
import Button from '../ui/Button';

const NotificationsTab = ({
  emailNotificationsEnabled,
  onToggle,
  toggling,
  onExport,
  exporting,
}) => (
  <div className="space-y-6 max-w-md">
    <div>
      <h2 className="text-lg font-semibold text-text-primary mb-1">Уведомления</h2>
      <p className="text-sm text-text-secondary">
        Управляйте email-уведомлениями от Transcriber Pro.
      </p>
    </div>

    <div className="flex items-start justify-between gap-4 p-4 bg-bg-tertiary rounded-xl border border-border-secondary">
      <div className="flex items-start gap-3">
        <Bell size={18} className="text-accent mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-text-primary">Email о транскрипциях</p>
          <p className="text-xs text-text-secondary mt-0.5">
            Получайте уведомления о завершении транскрипции и приближении к лимиту.
          </p>
        </div>
      </div>
      <button
        onClick={onToggle}
        disabled={toggling}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 ${
          emailNotificationsEnabled ? 'bg-accent' : 'bg-bg-secondary border border-border-primary'
        }`}
        aria-label="Переключить email-уведомления"
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            emailNotificationsEnabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>

    <div className="border-t border-border-secondary pt-6">
      <h3 className="text-base font-semibold text-text-primary mb-1">Экспорт данных (ФЗ-152)</h3>
      <p className="text-sm text-text-secondary mb-4">
        Скачайте JSON-файл со всеми персональными данными, которые мы о вас храним.
      </p>
      <Button
        variant="secondary"
        icon={Download}
        onClick={onExport}
        loading={exporting}
      >
        Экспортировать мои данные
      </Button>
    </div>
  </div>
);

export default NotificationsTab;
