// How long a launch waits for one Keychain read. A read that takes longer, or fails,
// rejects for the launch alone: the read itself goes on, and nothing stored changes.
export const LAUNCH_READ_MS = 1_000;

export function withinLaunchLimit<T>(read: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Keychain read too slow')), LAUNCH_READ_MS);
  });
  return Promise.race([read, limit]).finally(() => clearTimeout(timer));
}
