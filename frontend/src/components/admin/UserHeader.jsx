import { motion } from 'motion/react';
import { User, Shield, ShieldCheck, Trash2 } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

const UserHeader = ({ user, busy, onRole, onDelete }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
  >
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
          <User size={22} className="text-accent" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-text-primary">{user.name || user.email}</h1>
          {user.name && <p className="text-sm text-text-tertiary">{user.email}</p>}
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant={user.role === 'ADMIN' ? 'success' : 'default'}>{user.role}</Badge>
            <Badge variant={user.plan === 'PRO' ? 'success' : 'default'}>{user.plan}</Badge>
            <Badge variant={user.emailVerified ? 'success' : 'warning'}>
              {user.emailVerified ? 'Verified' : 'Unverified'}
            </Badge>
            {user.blocked && <Badge variant="error">Blocked</Badge>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          size="sm"
          variant="secondary"
          icon={user.role === 'ADMIN' ? Shield : ShieldCheck}
          disabled={busy}
          onClick={onRole}
        >
          {user.role === 'ADMIN' ? 'Demote' : 'Make Admin'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={Trash2}
          disabled={busy}
          onClick={onDelete}
          className="text-text-tertiary hover:text-error hover:bg-error-soft"
        >
          Delete
        </Button>
      </div>
    </div>
  </motion.div>
);

export default UserHeader;
