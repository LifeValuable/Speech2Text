import Input from '../ui/Input';
import Button from '../ui/Button';

const DangerTab = ({ confirmText, setConfirmText, onDelete, deleting }) => (
  <div className="space-y-4 max-w-md">
    <h2 className="text-lg font-semibold text-error">Delete account</h2>
    <p className="text-sm text-text-secondary">
      This permanently deletes your account, all transcriptions and audio files.
      This action cannot be undone.
    </p>

    <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 text-sm text-text-secondary space-y-1">
      <p className="font-semibold text-text-primary">⚠ Re-registration note</p>
      <p>
        If you delete your account and sign up again with the same email, your free usage quota
        will <span className="font-semibold">not</span> reset — the system tracks previously used
        email addresses and applies the same lifetime limits. Your transcription history will not be recoverable.
      </p>
    </div>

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
