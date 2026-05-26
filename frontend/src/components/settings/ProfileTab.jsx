import Input from '../ui/Input';
import Button from '../ui/Button';

const ProfileTab = ({ profile, name, setName, onSave, saving }) => (
  <form onSubmit={onSave} className="space-y-4 max-w-md">
    <h2 className="text-lg font-semibold text-text-primary">Profile</h2>
    <Input
      label="Name"
      value={name}
      onChange={(e) => setName(e.target.value)}
      placeholder="Your name"
    />
    <Input label="Email" value={profile?.email || ''} disabled readOnly />
    <Button type="submit" loading={saving}>Save changes</Button>
  </form>
);

export default ProfileTab;
