// The page's shape: one rounded panel inside a black frame
export function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col p-2 md:p-3">
      <div className="relative flex flex-1 flex-col rounded-[1.75rem] bg-panel">{children}</div>
    </div>
  );
}
