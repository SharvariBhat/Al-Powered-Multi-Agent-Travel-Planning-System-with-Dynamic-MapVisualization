// MapLibre v6 parses vector tiles in a worker. Vite cannot resolve
// that worker from import.meta.url, so we register it once at startup.
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

setWorkerUrl(workerUrl);
