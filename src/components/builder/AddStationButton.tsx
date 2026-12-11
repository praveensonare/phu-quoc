export default function AddStationButton({ onClick, connector }: { onClick?: () => void; connector?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2 pl-4">
      <div className="h-8 w-px bg-slate-300" />
      {onClick && (
        <button
          onClick={onClick}
          className="rounded-full border border-dashed border-teal-500 px-4 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50"
        >
          + station
        </button>
      )}
      {connector}
    </div>
  );
}
