import { Workspace, type WorkspaceState } from '../../src/workspace';
import type { BuildRequest, BuildResult, Plan, PlanLayout } from '../../src/engine';
import { defaultOptions, questionNRuleSet } from './ruleSets';

export const paper = (name: string, size = 10) => ({
  name,
  size,
  arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer,
});

const QUESTION_HEIGHT_PT = 100;

export const onePageLayout: PlanLayout = { pageSize: [595, 842], printed: [[{ top: 0, bottom: 842 }]], bands: [{ top: 0, bottom: 842 }] };

export const okPlan = (count = 2): Plan => {
  const questions = Array.from({ length: count }, (_, i) => ({
    id: `d${i + 1}`,
    number: String(i + 1),
    labelText: `Question ${i + 1}`,
    regions: [{ page: 1, top: QUESTION_HEIGHT_PT * i, bottom: QUESTION_HEIGHT_PT * (i + 1) }],
    kind: 'plain' as const,
    subParts: [],
    discarded: false,
  }));
  return {
    status: 'ok',
    pageCount: 1,
    ignoreZones: { mode: 'auto', zones: [] },
    frontMatter: null,
    endMarker: null,
    questions,
    detected: questions,
    rejectedCandidates: [],
    nearMisses: [],
    warnings: [],
    layout: onePageLayout,
  };
};

export function gatedBuild() {
  const waiting = new Map<string, { resolve: (r: BuildResult) => void; reject: (e: Error) => void }[]>();
  const requests: { name: string; request: BuildRequest }[] = [];
  const build = (bytes: Uint8Array, request: BuildRequest) =>
    new Promise<BuildResult>((resolve, reject) => {
      const name = new TextDecoder().decode(bytes);
      requests.push({ name, request });
      waiting.set(name, [...(waiting.get(name) ?? []), { resolve, reject }]);
    });
  const settle = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
  };
  return {
    build,
    requests,
    settle,
    async finish(name: string, result: BuildResult = { plan: okPlan(), worksheetPdf: new TextEncoder().encode(`worksheet ${name}`) }) {
      await settle();
      waiting.get(name)!.shift()!.resolve(result);
      await settle();
    },
    async fail(name: string, message: string) {
      await settle();
      waiting.get(name)!.shift()!.reject(new Error(message));
      await settle();
    },
  };
}

export function workspaceWith(build: ReturnType<typeof gatedBuild>) {
  const saved: { name: string; type: string; bytes: Uint8Array }[] = [];
  const workspace = new Workspace({
    build: build.build,
    save: (file) => saved.push(file),
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  let state!: WorkspaceState;
  workspace.subscribe((s) => (state = s));
  return { workspace, saved, current: () => state };
}
