const mockGet = jest.fn(), mockAll = jest.fn(), mockRun = jest.fn(), mockPrepare = jest.fn();
jest.mock('../../backend/db/database', () => ({ prepare: (...args) => mockPrepare(...args) }));
jest.mock('../../backend/middleware/auth', () => (_req, _res, next) => next());
const router = require('../../backend/routes/cv');
const handlers = Object.fromEntries(router.stack.map(layer => [Object.keys(layer.route.methods)[0], layer.route.stack.at(-1).handle]));
const cv = { id: 7, user_id: 1, name: 'Mantas', email: 'm@x.lt', phone: '+37060000000',
  experience: '["Dev"]', education: '"VU"', skills: '["JS"]', created_at: '2026-01-01', updated_at: '2026-02-01' };
const expected = { ...cv, experience: ['Dev'], education: 'VU', skills: ['JS'] };
function call(method, body = { name: ' Mantas ' }, id = '7', userId = 1) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  handlers[method]({ body, params: { id }, user: { id: userId } }, res);
  return { status: res.status.mock.calls.at(-1)[0], body: res.json.mock.calls[0][0] };
}
beforeEach(() => {
  jest.resetAllMocks();
  mockGet.mockReturnValue(cv); mockAll.mockReturnValue([cv]); mockRun.mockReturnValue({ lastInsertRowid: 7 });
  mockPrepare.mockReturnValue({ get: mockGet, all: mockAll, run: mockRun });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());
test('GET has updated_at and scopes list to current user', () => {
  expect(call('get')).toEqual({ status: 200, body: [expected] });
  expect(mockAll).toHaveBeenCalledWith(1);
  expect(mockPrepare.mock.calls[0][0]).toContain('WHERE user_id = ? ORDER BY datetime(created_at) DESC, id DESC');
});
test('GET empty list', () => { mockAll.mockReturnValue([]); expect(call('get').body).toEqual([]); });
test.each(['post', 'put'])('%s keeps updated_at absent and serialization unchanged', method => {
  const { updated_at, ...withoutUpdatedAt } = expected;
  expect(call(method, { name: ' Mantas ', email: 'm@x.lt', phone: '+37060000000', experience: ['Dev'], education: 'VU', skills: ['JS'] })).toEqual({ status: method === 'post' ? 201 : 200, body: withoutUpdatedAt });
  const payload = ['Mantas', 'm@x.lt', '+37060000000', '["Dev"]', '"VU"', '["JS"]'];
  expect(mockRun).toHaveBeenCalledWith(...(method === 'post' ? [1, ...payload] : [...payload, 7]));
  if (method === 'put') expect(mockPrepare.mock.calls.find(([sql]) => sql.includes('UPDATE'))[0]).not.toContain('updated_at');
});
test.each(['get', 'post', 'put'])('%s maps falsey DB fields to null', method => {
  const empty = { ...cv, experience: '', education: null, skills: '' };
  mockGet.mockReturnValue(empty); mockAll.mockReturnValue([empty]);
  const result = call(method).body;
  expect(method === 'get' ? result[0] : result).toMatchObject({ experience: null, education: null, skills: null });
});
test.each(['post', 'put'])('%s missing optional input writes SQL null', method => {
  expect(call(method).status).toBe(method === 'post' ? 201 : 200);
  const payload = ['Mantas', null, null, null, null, null];
  expect(mockRun).toHaveBeenCalledWith(...(method === 'post' ? [1, ...payload] : [...payload, 7]));
});
test.each(['post', 'put'])('%s invalid body fails before any DB access', method => {
  expect(call(method, {}).body).toEqual({ errors: ['name yra privalomas'] });
  expect(mockPrepare).not.toHaveBeenCalled();
});
test.each(['put', 'delete'])('%s invalid ID, missing CV, forbidden user', method => {
  expect(call(method, undefined, 'no-id')).toEqual({ status: 400, body: { error: 'Neteisingas CV id' } });
  mockGet.mockReturnValueOnce(undefined);
  expect(call(method)).toEqual({ status: 404, body: { error: 'CV nerastas' } });
  expect(call(method, undefined, '7', 99)).toEqual({ status: 403, body: { error: method === 'put' ? 'Neturite teisės redaguoti šio CV' : 'Neturite teisės ištrinti šio CV' } });
});
test('DELETE success and parseInt prefix acceptance are retained', () => {
  expect(call('delete', undefined, '7abc')).toEqual({ status: 200, body: { message: 'CV ištrintas' } });
  expect(mockRun).toHaveBeenCalledWith(7);
});
test.each(['get', 'post', 'put', 'delete'])('%s DB exception stays HTTP 500', method => {
  mockPrepare.mockImplementation(() => { throw new Error('test DB failure'); });
  expect(call(method)).toEqual({ status: 500, body: { error: 'Serverio klaida' } });
});
test.each(['get', 'post', 'put'])('%s malformed stored JSON stays HTTP 500', method => {
  const bad = { ...cv, experience: 'not-json' };
  mockGet.mockReturnValue(bad); mockAll.mockReturnValue([bad]);
  expect(call(method)).toEqual({ status: 500, body: { error: 'Serverio klaida' } });
});
