// Browser geometry/lifecycle APIs are not provided by JSDOM. Measurements are
// deliberately inert in unit tests; real geometry is checked in the browser.
if (typeof window !== "undefined") {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.requestAnimationFrame ??= callback => setTimeout(() => callback(performance.now()), 0) as unknown as number;
  globalThis.cancelAnimationFrame ??= id => clearTimeout(id);
}
