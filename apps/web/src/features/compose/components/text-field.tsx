type TextFieldProps = {
  name: string;
  label: string;
  rows?: number;
  error?: string;
  maxLength: number;
  defaultValue: string;
};

export function TextField({name, rows, error, label, maxLength, defaultValue}: TextFieldProps) {
  const errorId = `${name}-error`;
  const shared = {
    id: name,
    name,
    required: true,
    maxLength,
    defaultValue,
    className:
      'mt-1.5 block w-full rounded-md border border-rule bg-paper/50 px-3 py-2.5 aria-invalid:border-alert',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <div>
      <label htmlFor={name} className="font-medium">
        {label}
      </label>

      {rows ? <textarea {...shared} rows={rows} /> : <input {...shared} type="text" />}

      {error ? (
        <p id={errorId} className="mt-1.5 text-sm text-alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
