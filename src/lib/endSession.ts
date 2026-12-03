type Step = () => void | Promise<void>;

/** Cleanup must not keep an offline user signed in. Calls share one in-flight logout. */
export function createSessionEnder({
  revoke, signOut, cleanup, report, timeoutMs = 750,
}: {
  revoke: (cid: string) => Promise<void>;
  signOut: () => Promise<void>;
  cleanup: Step[];
  report: (error: unknown) => void;
  timeoutMs?: number;
}) {
  let current: Promise<void> | undefined;

  const end = (cid?: string | null) => {
    if (current) return current;
    current = Promise.resolve().then(async () => {
      if (cid) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            Promise.resolve().then(() => revoke(cid)),
            new Promise<void>((resolve) => { timer = setTimeout(resolve, timeoutMs); }),
          ]);
        } catch (error) { report(error); }
        finally { clearTimeout(timer); }
      }
      await signOut();
      // All cleanup starts independently. A native failure cannot stop the other steps.
      for (const step of cleanup) void Promise.resolve().then(step).catch(report);
    }).finally(() => { current = undefined; });
    return current;
  };

  return { end, isEnding: () => !!current };
}
