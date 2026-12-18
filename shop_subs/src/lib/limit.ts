// Returns a function that runs async tasks at most `max` at a time, in the
// order they were added, so a long list doesn't flood the API.
export function createLimiter(max: number) {
  let running = 0;
  const waiting: (() => void)[] = [];

  return async function run<T>(task: () => Promise<T>): Promise<T> {
    if (running >= max) {
      // The finishing task hands its place over, so `running` stays the same.
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      running++;
    }
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}
