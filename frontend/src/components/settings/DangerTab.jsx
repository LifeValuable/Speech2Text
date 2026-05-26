import Input from '../ui/Input';
import Button from '../ui/Button';

const DangerTab = ({ confirmText, setConfirmText, onDelete, deleting }) => (
  <div className="space-y-4 max-w-md">
    <h2 className="text-lg font-semibold text-error">Delete account</h2>
    <p className="text-sm text-text-secondary">
      This permanently deletes your account, all transcriptions and audio files.
      This action cannot be undone.
    </p>
    <div className="bg-error-soft border border-error/20 rounded-xl p-4 space-y-3">
      <p className="text-sm text-text-primary">
        Type <span className="font-mono font-bold">DELETE</span> to confirm.
      </p>
      <Input
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder="DELETE"
      />
      <Button
        variant="danger"
        disabled={confirmText !== 'DELETE'}
        loading={deleting}
        onClick={onDelete}
      >
        Delete my account
      </Button>
    </div>
  </div>
);

export default DangerTab;
