export function Avatar({
  initials,
  size = "sm",
}: {
  initials: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-6 w-6 text-[10px]",
    md: "h-9 w-9 text-xs",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <div
      className={`${sizes[size]} flex items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600`}
    >
      {initials}
    </div>
  );
}
