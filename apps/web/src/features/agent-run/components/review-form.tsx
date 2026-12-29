import type {FormEvent} from 'react';

import {useId} from 'react';

type ReviewFormProps = {
  rows: number;
  label: string;
  isSaving: boolean;
  maxLength: number;
  submitLabel: string;
  defaultValue: string;
  isRequired?: boolean;
  onCancel: () => void;
  onSubmit: (text: string) => void;
};

export function ReviewForm({
  rows,
  label,
  isSaving,
  maxLength,
  submitLabel,
  defaultValue,
  isRequired = false,
  onCancel,
  onSubmit,
}: ReviewFormProps) {
  const id = useId();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const text = String(new FormData(event.currentTarget).get('text'));

    // Forms send line breaks as two characters. Keep one, as in the agent's own draft.
    onSubmit(text.replaceAll('\r\n', '\n').trim());
  };

  return (
    <form className="mt-6 border-t border-rule pt-6" onSubmit={submit}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>

      <textarea
        id={id}
        autoFocus
        name="text"
        rows={rows}
        maxLength={maxLength}
        required={isRequired}
        defaultValue={defaultValue}
        className="mt-1.5 block w-full rounded-md border border-rule bg-paper/50 px-3 py-2.5"
      />

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-action px-5 py-2.5 font-semibold text-on-action disabled:opacity-60"
        >
          {isSaving ? 'Saving…' : submitLabel}
        </button>

        <button
          type="button"
          disabled={isSaving}
          className="rounded-md border border-rule px-5 py-2.5 font-semibold disabled:opacity-60"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
