import Input from '../ui/Input';
import Button from '../ui/Button';

const DangerTab = ({ confirmText, setConfirmText, onDelete, deleting, email }) => (
  <div className="space-y-4 max-w-md">
    <h2 className="text-lg font-semibold text-error">Удалить аккаунт</h2>
    <p className="text-sm text-text-secondary">
      Это безвозвратно удалит ваш аккаунт, все транскрипции и аудиофайлы.
      Действие невозможно отменить.
    </p>

    <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 text-sm text-text-secondary space-y-1">
      <p className="font-semibold text-text-primary">⚠ Повторная регистрация</p>
      <p>
        Если вы удалите аккаунт и снова зарегистрируетесь с тем же email, бесплатный лимит{' '}
        <span className="font-semibold">не</span> будет сброшен — система отслеживает
        использованные адреса и применяет те же ограничения. История транскрипций не восстанавливается.
      </p>
    </div>

    <div className="bg-error-soft border border-error/20 rounded-xl p-4 space-y-3">
      <p className="text-sm text-text-primary">
        Введите ваш email <span className="font-mono font-bold">{email}</span> для подтверждения.
      </p>
      <Input
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder={email}
      />
      <Button
        variant="danger"
        disabled={confirmText !== email}
        loading={deleting}
        onClick={onDelete}
      >
        Удалить мой аккаунт
      </Button>
    </div>
  </div>
);

export default DangerTab;
