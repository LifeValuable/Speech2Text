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
      <Button variant="secondary" loading={signingOutAll} onClick={onSignOutAll}>
        Sign out all devices
      </Button>
    </div>
  </div>
);

export default SecurityTab;
