const mockGet = jest.fn();
const mockAll = jest.fn();
const mockPrepare = jest.fn();
jest.mock('../../backend/db/database', () => ({ prepare: (...args) => mockPrepare(...args) }));
const router = require('../../backend/routes/jobs');
const handler = router.stack.find(layer => layer.route.methods.get).route.stack.at(-1).handle;
const row = { id: 7, title: 'Dev', company: 'A', address: null, lat: null, lng: 25, salary_min: 0,
  salary_max: 2000, job_type: 'contract', url: 'https://example.test/7', scraped_at: '2026-01-01' };
function call(query = {}) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  handler({ query }, res);
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}
beforeEach(() => {
  jest.resetAllMocks();
  mockGet.mockReturnValue({ count: 21 });
  mockAll.mockReturnValue([row]);
  mockPrepare.mockReturnValue({ get: mockGet, all: mockAll });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());
test('default pagination and complete field mapping retain null location', () => {
  expect(call()).toEqual({ status: 200, body: { jobs: [{ id: 7, title: 'Dev', company: 'A', location: null,
    lat: null, lng: 25, salaryMin: 0, salaryMax: 2000, jobType: 'contract', url: row.url, scrapedAt: row.scraped_at }],
    pagination: { total: 21, page: 1, pageSize: 20, totalPages: 2 } } });
  expect(mockGet).toHaveBeenCalledWith();
  expect(mockAll).toHaveBeenCalledWith(20, 0);
  expect(mockPrepare.mock.calls[0][0]).toBe('SELECT COUNT(*) as count FROM jobs');
  expect(mockPrepare.mock.calls[1][0]).toContain('ORDER BY datetime(scraped_at) DESC, id DESC');
});
test('combined filter ordering, trimming, salary zero, LIMIT and OFFSET', () => {
  expect(call({ jobType: ' contract ', location: ' Vilnius ', salaryMin: '0', salaryMax: '2000', page: '3', pageSize: '10' }).status).toBe(200);
  expect(mockGet).toHaveBeenCalledWith('contract', '%Vilnius%', 0, 2000);
  expect(mockAll).toHaveBeenCalledWith('contract', '%Vilnius%', 0, 2000, 10, 20);
  expect(mockPrepare.mock.calls[0][0]).toBe("SELECT COUNT(*) as count FROM jobs WHERE LOWER(COALESCE(job_type, '')) = LOWER(?) AND LOWER(COALESCE(address, '')) LIKE LOWER(?) AND (COALESCE(salary_min, salary_max) IS NOT NULL AND COALESCE(salary_min, salary_max) >= ?) AND (COALESCE(salary_max, salary_min) IS NOT NULL AND COALESCE(salary_max, salary_min) <= ?)");
});
test.each([
  [{ salaryMin: 'bad', salaryMax: 'bad', page: 0 }, 'salaryMin turi būti skaičius'],
  [{ salaryMax: 'Infinity' }, 'salaryMax turi būti skaičius'],
  [{ salaryMin: Infinity }, 'salaryMin turi būti skaičius'],
  [{ salaryMin: '2', salaryMax: '1' }, 'salaryMin negali būti didesnis už salaryMax'],
  ...[0, -1, 1.5, 'bad', null].map(page => [{ page }, 'page turi būti teigiamas sveikas skaičius']),
  ...[0, -1, 1.5, 101, 'bad', null].map(pageSize => [{ pageSize }, 'pageSize turi būti sveikas skaičius nuo 1 iki 100'])
])('rejects query %p with existing error precedence', (query, error) => {
  expect(call(query)).toEqual({ status: 400, body: { error } });
  expect(mockPrepare).not.toHaveBeenCalled();
});
test.each(['', '  '])('blank optional values %p retain defaults', value => {
  expect(call({ jobType: value, location: value, salaryMin: value, salaryMax: value, page: value, pageSize: value }).body.pagination.pageSize).toBe(20);
  expect(mockAll).toHaveBeenCalledWith(20, 0);
});
test.each([{ salaryMin: null }, { salaryMin: '0x10' }, { salaryMax: '2000' }, { jobType: 0, location: false }])('preserves JS coercion %p', query => {
  expect(call(query).status).toBe(200);
});
test('upper page-size boundary and no data', () => {
  mockAll.mockReturnValue([]); mockGet.mockReturnValue({ count: 0 });
  expect(call({ pageSize: 100 }).body).toEqual({ jobs: [], pagination: { total: 0, page: 1, pageSize: 100, totalPages: 0 } });
});
test.each(['prepare', 'count', 'all'])('DB failure at %s stays HTTP 500', stage => {
  const fail = () => { throw new Error('test DB failure'); };
  ({ prepare: mockPrepare, count: mockGet, all: mockAll })[stage].mockImplementation(fail);
  expect(call()).toEqual({ status: 500, body: { error: 'Serverio klaida' } });
});
