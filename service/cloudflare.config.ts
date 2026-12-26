import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "overtime-esplay",
    entrypoint,
    compatibilityDate: "2026-12-17",
    workersDev: true,
    previewUrls: false,
    observability: { enabled: true, headSamplingRate: 0.02, redactQueryString: true,
      logs: { enabled: true, invocationLogs: false }, traces: { enabled: true, headSamplingRate: 0.01 } },
    env: {
      DB: bindings.d1({ id: "28e5b277-75d7-47f5-b154-47da43645474" })
    }
  }
});

