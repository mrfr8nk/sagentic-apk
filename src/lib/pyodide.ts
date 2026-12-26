// Loads the bundled Pyodide (WASM Python) exactly once.
// Files live in public/pyodide/ and are served from the app base URL.

let loaderPromise: Promise<any> | null = null

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Failed to load Pyodide runtime'))
    document.head.appendChild(s)
  })
}

// Returns the loadPyodide factory (creates the interpreter on call).
export function loadPyodideFactory(): Promise<() => Promise<any>> {
  if (!loaderPromise) {
    loaderPromise = (async () => {
      const base = `${import.meta.env.BASE_URL}pyodide/`
      await injectScript(base + 'pyodide.js')
      const loadPyodide = (window as any).loadPyodide
      if (!loadPyodide) throw new Error('loadPyodide unavailable after script load')
      return loadPyodide as () => Promise<any>
    })()
  }
  return loaderPromise
}
