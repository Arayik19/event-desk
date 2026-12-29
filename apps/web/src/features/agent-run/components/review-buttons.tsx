type ReviewButtonsProps = {
  isSaving: boolean;
  onEdit: () => void;
  onReject: () => void;
  onApprove: () => void;
};

const SECONDARY = 'rounded-md border border-rule px-5 py-2.5 font-semibold disabled:opacity-60';

export function ReviewButtons({isSaving, onEdit, onReject, onApprove}: ReviewButtonsProps) {
  return (
    <div className="mt-6 flex flex-wrap gap-3 border-t border-rule pt-6">
      <button
        type="button"
        disabled={isSaving}
        className="rounded-md bg-action px-5 py-2.5 font-semibold text-on-action disabled:opacity-60"
        onClick={onApprove}
      >
        {isSaving ? 'Saving…' : 'Approve'}
      </button>

      <button type="button" disabled={isSaving} className={SECONDARY} onClick={onEdit}>
        Edit
      </button>

      <button type="button" disabled={isSaving} className={SECONDARY} onClick={onReject}>
        Reject
      </button>
    </div>
  );
}
