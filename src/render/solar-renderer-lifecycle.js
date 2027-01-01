/** Own lazy creation and activation state for the optional WebGL renderer. */
export function createSolarRendererLifecycle({
  container,
  loadRenderer,
  onProgress = () => {},
  onLoading = () => {},
  onReady = () => {},
  onError = () => {},
  onDeactivate = () => {}
} = {}) {
  if (!container) throw new TypeError('WebGL renderer container is required');
  if (typeof loadRenderer !== 'function') throw new TypeError('Renderer loader is required');

  let renderer = null;
  let rendererPromise = null;
  let generation = 0;
  let activationVersion = 0;
  let active = false;
  let disposed = false;

  function getRenderer() {
    return renderer;
  }

  async function ensure() {
    if (disposed) throw new Error('WebGL renderer lifecycle has been disposed');
    if (renderer) return renderer;
    if (rendererPromise) return rendererPromise;

    const requestGeneration = generation;
    rendererPromise = (async () => {
      const Renderer = await loadRenderer();
      if (disposed || requestGeneration !== generation) return null;
      const instance = new Renderer(container, progress => {
        if (!disposed && requestGeneration === generation) onProgress(progress);
      });
      if (disposed || requestGeneration !== generation) {
        instance.dispose?.();
        return null;
      }
      renderer = instance;
      return renderer;
    })();

    try {
      return await rendererPromise;
    } catch (error) {
      if (requestGeneration === generation) rendererPromise = null;
      throw error;
    } finally {
      if (requestGeneration === generation && renderer) rendererPromise = null;
    }
  }

  async function activate() {
    if (disposed) return null;
    active = true;
    const currentActivation = ++activationVersion;
    onLoading();
    try {
      const instance = await ensure();
      if (active && currentActivation === activationVersion && !disposed && instance?.ready) onReady(instance);
      return instance;
    } catch (error) {
      if (active && !disposed) onError(error);
      return null;
    }
  }

  function deactivate() {
    active = false;
    activationVersion += 1;
    if (!disposed) onDeactivate(renderer);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    activationVersion += 1;
    generation += 1;
    rendererPromise = null;
    const instance = renderer;
    renderer = null;
    if (instance) instance.dispose?.();
    onDeactivate(null);
  }

  return Object.freeze({ ensure, activate, deactivate, dispose, getRenderer });
}
