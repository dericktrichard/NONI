/** Runs once when the server starts. Today it only switches on the development read meter. */
export async function register(): Promise<void> {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "development" &&
    process.env.READ_METER === "1"
  ) {
    const { startReadMeter } = await import("@/lib/firebase/read-meter");
    startReadMeter();
  }
}
