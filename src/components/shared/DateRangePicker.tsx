interface DateRangePickerProps {
  start: string;
  end: string;
  onChange: (range: { start: string; end: string }) => void;
}

export function DateRangePicker({ start, end, onChange }: DateRangePickerProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="block">
        <span className="section-label mb-1 block">Dari</span>
        <input
          type="date"
          className="control num w-[148px]"
          value={start}
          onChange={(event) => onChange({ start: event.target.value, end })}
        />
      </label>
      <label className="block">
        <span className="section-label mb-1 block">Sampai</span>
        <input
          type="date"
          className="control num w-[148px]"
          value={end}
          onChange={(event) => onChange({ start, end: event.target.value })}
        />
      </label>
    </div>
  );
}
