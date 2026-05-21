import { Loader2 } from 'lucide-react';

const Spinner = ({ size = 24, className = '' }) => (
  <Loader2 size={size} className={`animate-spin text-blue-600 ${className}`} />
);

export default Spinner;