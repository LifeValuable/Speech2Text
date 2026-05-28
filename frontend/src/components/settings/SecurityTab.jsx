import Input from '../ui/Input';
import Button from '../ui/Button';

const SecurityTab = ({
  currentPassword, setCurrentPassword,
  newPassword, setNewPassword,
  confirmPassword, setConfirmPassword,
  onChangePassword, changingPassword,
  onSignOutAll, signingOutAll,
}) => (
  <div className="space-y-8 max-w-md">
    <form onSubmit={onChangePassword} className="space-y-4">
      <h2 className="text-lg font-semibold text-text-primary">Изменить пароль</h2>
      <Input
        label="Текущий пароль"
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        required
      />
      <Input
        label="Новый пароль"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        required
        placeholder="Не менее 8 символов"
      />
      <Input
        label="Подтвердите новый пароль"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
      />
      <Button type="submit" loading={changingPassword}>Обновить пароль</Button>
    </form>

    <div className="pt-6 border-t border-border-secondary">
      <h3 className="text-sm font-semibold text-text-primary mb-1">Сессии</h3>
      <p className="text-sm text-text-secondary mb-3">
        Выйти со всех устройств. После этого потребуется повторный вход.
      </p>
      <Button variant="secondary" loading={signingOutAll} onClick={onSignOutAll}>
        Выйти со всех устройств
      </Button>
    </div>
  </div>
);

export default SecurityTab;
