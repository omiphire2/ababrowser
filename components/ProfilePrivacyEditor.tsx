'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PRIVACY_FIELDS, PrivacyFieldKey } from '@/lib/profilePrivacy';

type Props = {
  userId: string;
  initialHidden: string[];
  onSaved?: (nextHidden: string[]) => void;
};

export default function ProfilePrivacyEditor({ userId, initialHidden, onSaved }: Props) {
  const [hidden, setHidden] = useState<string[]>(initialHidden || []);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const toggle = (key: PrivacyFieldKey) => {
    setHidden((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const save = async () => {
    setSaving(true);
    setStatus(null);
    const { error } = await supabase
      .from('profiles')
      .update({ hidden_profile_fields: hidden })
      .eq('id', userId);
    setSaving(false);
    if (error) {
      setStatus(error.message);
      return;
    }
    setStatus('Privacy settings saved.');
    onSaved?.(hidden);
  };

  return (
    <section className="rounded-2xl border border-[#3a522c] bg-[#0b1308] p-4 space-y-3 text-xs text-white">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#c5de9d]">Hide From Public</h3>
          <p className="text-slate-400">
            Username and Full Name are always public. Face Verification Photo is always private.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="px-3 py-1.5 rounded-xl bg-[#364b2b] hover:bg-[#466138] border border-[#9bb572]/70 font-semibold disabled:opacity-50 shrink-0"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {PRIVACY_FIELDS.map((field) => {
          const checked = hidden.includes(field.key);
          return (
            <label
              key={field.key}
              className="flex items-center gap-2 rounded-xl bg-black/50 border border-white/10 px-3 py-2 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(field.key)}
                className="accent-[#9bb572]"
              />
              <span>Hide {field.label}</span>
            </label>
          );
        })}
      </div>

      {status && <div className="text-emerald-300">{status}</div>}
    </section>
  );
}
