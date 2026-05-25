import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

/**
 * TimeInput — специализированный инпут для времени в формате mm:ss.ms
 * Принимает время в секундах (число), возвращает onChange(seconds).
 */
const TimeInput = ({
  value = 0,
  onChange,
  min,
  max,
  className = '',
  disabled = false,
}) => {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  // Форматирование секунд в mm:ss.ms
  const formatValue = useCallback((sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec % 1) * 1000);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }, []);

  // Парсинг mm:ss.ms в секунды
  const parseValue = useCallback((str) => {
    const match = str.match(/^(\d{1,2}):(\d{1,2})\.(\d{1,3})$/);
    if (!match) return null;
    const m = parseInt(match[1], 10);
    const s = parseInt(match[2], 10);
    const ms = parseInt(match[3].padEnd(3, '0'), 10);
    const total = m * 60 + s + ms / 1000;
    if (min !== undefined && total < min) return null;
    if (max !== undefined && total > max) return null;
    return total;
  }, [min, max]);

  useEffect(() => {
    if (!focused) {
      setText(formatValue(value));
    }
  }, [value, focused, formatValue]);

  useEffect(() => {
    if (focused) {
      setText(formatValue(value));
    }
  }, [focused]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseValue(text);
    if (parsed !== null && parsed !== value) {
      onChange?.(parsed);
    } else {
      setText(formatValue(value));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      inputRef.current?.blur();
    }
    if (e.key === 'Escape') {
      setText(formatValue(value));
      inputRef.current?.blur();
    }
    // Arrow keys для тонкой настройки
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 0.1;
      const newVal = Math.min(max ?? Infinity, value + step);
      onChange?.(newVal);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 0.1;
      const newVal = Math.max(min ?? 0, value - step);
      onChange?.(newVal);
    }
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <input
        ref={inputRef}
        type="text"
        value={focused ? text : formatValue(value)}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="00:00.000"
        className={`
          w-[100px] bg-bg-tertiary border rounded-lg px-2.5 py-1.5
          text-sm font-mono text-text-primary
          focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-150
          ${focused ? 'border-accent shadow-glow' : 'border-border-primary'}
        `}
        aria-label="Time in mm:ss.ms format"
      />
      {/* Stepper buttons */}
      <div className="flex flex-col absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || (max !== undefined && value >= max)}
          onClick={() => {
            const step = 0.1;
            const newVal = Math.min(max ?? Infinity, value + step);
            onChange?.(newVal);
          }}
          className="p-0.5 hover:bg-bg-tertiary rounded text-text-tertiary disabled:opacity-30"
        >
          <ChevronUp size={10} />
        </button>
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || (min !== undefined && value <= min)}
          onClick={() => {
            const step = 0.1;
            const newVal = Math.max(min ?? 0, value - step);
            onChange?.(newVal);
          }}
          className="p-0.5 hover:bg-bg-tertiary rounded text-text-tertiary disabled:opacity-30"
        >
          <ChevronDown size={10} />
        </button>
      </div>
    </div>
  );
};

export default TimeInput;