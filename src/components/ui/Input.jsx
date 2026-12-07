export default function Input({ label, id, className = "", ...props }) {
  return (
    <label htmlFor={id} className="block text-sm">
      {label && (
        <span className="mb-1 block font-medium text-stone-600 dark:text-stone-300">{label}</span>
      )}
      <input
        id={id}
        className={`h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-3 text-stone-900 outline-none ring-1 ring-transparent focus:border-brand focus:ring-brand/20 dark:border-white/10 dark:bg-[#1e2330] dark:text-stone-100 dark:placeholder:text-stone-500 ${className}`}
        {...props}
      />
    </label>
  );
}
