/**
 * A text field for one number. The student may type Arabic-Indic digits or a comma; the value is read
 * with parseNumber (src/lib/readingsInput.ts) and committed on blur or Enter. Invalid text is kept
 * visible with a message, never silently replaced.
 */
import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { digits } from '../../i18n/format';
import { parseNumber } from '../../lib/readingsInput';

export interface NumberFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: number | null;
  onCommit: (v: number | null) => void;
  /** decimals shown for the stored value */
  shownDigits?: number;
  allowEmpty?: boolean;
  invalidLabel?: string;
  validate?: (v: number) => boolean;
}

export const show = (v: number | null, d: number) => (v == null ? '' : digits(v, { digits: d }).replace('−', '-'));

export function NumberField({ value, onCommit, shownDigits = 3, allowEmpty = true, invalidLabel, validate, className = '', ...rest }: NumberFieldProps) {
  const [draft, setDraft] = useState(show(value, shownDigits));
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setDraft(show(value, shownDigits));
    setBad(false);
  }, [value, shownDigits]);

  const commit = () => {
    if (draft.trim() === '') {
      if (allowEmpty) {
        setBad(false);
        if (value !== null) onCommit(null);
      } else setBad(true);
      return;
    }
    const v = parseNumber(draft);
    if (v == null || (validate && !validate(v))) {
      setBad(true);
      return;
    }
    setBad(false);
    if (v !== value) onCommit(v);
    else setDraft(show(value, shownDigits));
  };

  return (
    <>
      <input
        {...rest}
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        value={draft}
        aria-invalid={bad || undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
          rest.onKeyDown?.(e);
        }}
        className={`num rounded-lg border bg-surface px-2.5 py-1.5 text-start transition-colors duration-300 outline-none focus:border-action ${bad ? 'border-warn' : 'border-hairline'} ${className}`}
      />
      {bad && invalidLabel && (
        <span role="alert" className="text-xs text-warn">
          {invalidLabel}
        </span>
      )}
    </>
  );
}
