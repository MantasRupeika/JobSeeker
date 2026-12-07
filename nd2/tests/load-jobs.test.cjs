const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const parser = require('@babel/parser');
const { createInstrumenter } = require('istanbul-lib-instrument');

// Test-only seam: extract the REAL function declarations by AST range. No copy of
// loadJobs, no production export, no IIFE/startup/network/DOM code is executed.
// Preserve line positions for Istanbul; include every new helper in this scope.
const filename = path.resolve(__dirname, '../../frontend/job-search.js');
const source = fs.readFileSync(filename, 'utf8');
const names = new Set(['loadJobs', 'fetchAllJobs']);
const ranges = [];
function walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'FunctionDeclaration' && names.has(node.id.name)) { ranges.push([node.start, node.end]); return; }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') walk(value);
  }
}
walk(parser.parse(source, { sourceType: 'script' }));
if (!ranges.length) throw new Error('loadJobs seam could not locate production code');
const isolated = source.split('').map((ch, i) => ranges.some(([a, b]) => i >= a && i < b) ? ch : ch === '\n' ? '\n' : ' ').join('');
const instrumented = createInstrumenter({ compact: false, produceSourceMap: true }).instrumentSync(isolated, filename);
function environment(options = {}) {
  const env = {
    __coverage__: global.__coverage__ || (global.__coverage__ = {}),
    activeRequestId: 0, mapUpdateToken: 0, renderedJobs: ['old'], jobGrid: { innerHTML: 'old' },
    markerLayer: { clearLayers: jest.fn() }, jobsCount: { textContent: 'old' },
    getFilterState: jest.fn(() => ({ location: 'Vilnius' })),
    validateFilterState: jest.fn(() => ''),
    setStatus: jest.fn(), setMapStatus: jest.fn(), renderJobs: jest.fn(), updateJobTypeFilterOptions: jest.fn(),
    fetchJobsPage: jest.fn().mockResolvedValue({ jobs: [{ id: 1, location: 'Vilnius' }], pagination: { totalPages: 1 } }),
    hasValidLocation: job => String((job && job.location) || '').trim().length > 0,
    ...options
  };
  vm.createContext(env); vm.runInContext(instrumented, env, { filename });
  return env;
}
const job = id => ({ id, location: 'Vilnius' });
test('one page: statuses, filters, rendering and input copying', async () => {
  const env = environment(); const first = [job(1)];
  env.fetchJobsPage.mockResolvedValue({ jobs: first, pagination: { totalPages: 1 } });
  await env.loadJobs();
  expect(env.fetchJobsPage).toHaveBeenCalledWith({ location: 'Vilnius' }, 1);
  expect(env.renderedJobs).toEqual(first); expect(env.renderedJobs).not.toBe(first);
  expect(env.setStatus).toHaveBeenCalledWith('Loading jobs...', false, true);
  expect(env.setMapStatus).toHaveBeenCalledWith('Loading map data...', false);
  expect(env.updateJobTypeFilterOptions).toHaveBeenCalledWith(first); expect(env.renderJobs).toHaveBeenCalledTimes(1);
});
test('pages fetched sequentially, ordered results, invalid locations still removed', async () => {
  const env = environment();
  env.fetchJobsPage.mockImplementation(async (_filter, page) => {
    if (page === 1) return { jobs: [job(1), { location: '' }, { location: '  ' }, {}], pagination: { totalPages: 4 } };
    if (page === 2) return { jobs: [job(2)] };
    if (page === 3) return { jobs: null };
    return { jobs: [job(4)] };
  });
  await env.loadJobs();
  expect(env.fetchJobsPage.mock.calls.map(args => args[1])).toEqual([1, 2, 3, 4]);
  expect(env.renderedJobs).toEqual([job(1), job(2), job(4)]);
});
test.each([undefined, null, {}, { totalPages: 0 }])('missing/falsey pagination %p means one page', async pagination => {
  const env = environment(); env.fetchJobsPage.mockResolvedValue({ jobs: 'not-an-array', pagination });
  await env.loadJobs(); expect(env.fetchJobsPage).toHaveBeenCalledTimes(1); expect(env.renderedJobs).toEqual([]);
});
test('invalid filter clears and renders before displaying error, without a new request ID', async () => {
  const env = environment(); env.validateFilterState.mockReturnValue('bad range');
  await env.loadJobs(); expect(env.renderedJobs).toEqual([]); expect(env.renderJobs).toHaveBeenCalledTimes(1);
  expect(env.fetchJobsPage).not.toHaveBeenCalled(); expect(env.activeRequestId).toBe(0);
  expect(env.setStatus).toHaveBeenLastCalledWith('bad range', true, false);
});
test.each([new Error('offline'), {}])('current failure %p clears UI and invalidates map', async error => {
  const env = environment(); env.fetchJobsPage.mockRejectedValue(error);
  await env.loadJobs(); expect(env.renderedJobs).toEqual([]); expect(env.jobGrid.innerHTML).toBe('');
  expect(env.mapUpdateToken).toBe(1); expect(env.markerLayer.clearLayers).toHaveBeenCalledTimes(1);
  expect(env.jobsCount.textContent).toBe('0 jobs found');
  expect(env.setStatus).toHaveBeenLastCalledWith(error.message || 'Failed to load jobs.', true, false);
  expect(env.setMapStatus).toHaveBeenLastCalledWith('Map data could not be loaded.', true);
});
test('failure works without map or count DOM nodes', async () => {
  const env = environment({ markerLayer: null, jobsCount: null }); env.fetchJobsPage.mockRejectedValue(new Error('offline'));
  await env.loadJobs(); expect(env.jobGrid.innerHTML).toBe('');
});
test.each([false, true])('stale request success/rejection %p cannot overwrite newer result', async rejectOld => {
  const env = environment(); let resolveOld, failOld;
  const pending = new Promise((resolve, reject) => { resolveOld = resolve; failOld = reject; });
  env.fetchJobsPage.mockReturnValueOnce(pending).mockResolvedValueOnce({ jobs: [job(2)] });
  const old = env.loadJobs(); await env.loadJobs();
  if (rejectOld) failOld(new Error('old error')); else resolveOld({ jobs: [job(1)] });
  await old;
  expect(env.renderedJobs).toEqual([job(2)]); expect(env.renderJobs).toHaveBeenCalledTimes(1);
  expect(env.setStatus).not.toHaveBeenCalledWith('old error', true, false);
});
test('later page error does not render a partial result', async () => {
  const env = environment(); env.fetchJobsPage.mockResolvedValueOnce({ jobs: [job(1)], pagination: { totalPages: 2 } }).mockRejectedValueOnce(new Error('page 2'));
  await env.loadJobs(); expect(env.renderedJobs).toEqual([]); expect(env.updateJobTypeFilterOptions).not.toHaveBeenCalled();
});
