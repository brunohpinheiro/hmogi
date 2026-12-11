/** Local completion time, derived from the shared countdown deadline. */
export function TimerEndTime({ endAt, className = "" }: { endAt: number | null; className?: string }) {
  if (endAt === null) return null;
  const end = new Date(endAt);
  return (
    <span className={`whitespace-nowrap tabular-nums text-muted-foreground ${className}`}>
      Encerra às <time dateTime={end.toISOString()}>{end.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", hour12: false })}</time>
    </span>
  );
}