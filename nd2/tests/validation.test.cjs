const { validateCvInput } = require('../../backend/validation/cv');

describe('CV validation characterization (public export, no database)', () => {
  test.each([undefined, null, '', '  ', 0, false, 12, [], {}])('rejects name %p', name => {
    expect(validateCvInput({ name })).toEqual(['name yra privalomas']);
  });
  test.each(['Mantas', 'x'.repeat(100), '  ' + 'x'.repeat(100) + '  '])('accepts trimmed name boundary', name => {
    expect(validateCvInput({ name })).toEqual([]);
  });
  test('rejects 101 trimmed characters', () => {
    expect(validateCvInput({ name: ' x'.trim().repeat(101) })).toEqual(['name negali būti ilgesnis nei 100 simbolių']);
  });
  test.each([
    ['email', '  a@b.lt  '], ['phone', ' +370 600 00000 '], ['phone', '1234567'],
    ['phone', '1'.repeat(20)], ['email', null], ['phone', null]
  ])('accepts optional %s = %p', (field, value) => {
    expect(validateCvInput({ name: 'Mantas', [field]: value })).toEqual([]);
  });
  test.each([
    ['email', '', 'email formatas neteisingas'], ['email', 12, 'email formatas neteisingas'],
    ['email', 'a@', 'email formatas neteisingas'], ['email', 'a b@c.lt', 'email formatas neteisingas'],
    ['phone', '', 'phone formatas neteisingas (pvz. +370 600 00000)'],
    ['phone', 1234567, 'phone formatas neteisingas (pvz. +370 600 00000)'],
    ['phone', '123456', 'phone formatas neteisingas (pvz. +370 600 00000)'],
    ['phone', '1'.repeat(21), 'phone formatas neteisingas (pvz. +370 600 00000)'],
    ['phone', 'abcdefg', 'phone formatas neteisingas (pvz. +370 600 00000)']
  ])('rejects optional %s = %p', (field, value, error) => {
    expect(validateCvInput({ name: 'Mantas', [field]: value })).toEqual([error]);
  });
  describe.each(['experience', 'education', 'skills'])('%s text-or-array contract', field => {
    test.each([undefined, null, '', 'x'.repeat(5000), [], [null, 1, { a: 2 }]])('accepts %p', value => {
      expect(validateCvInput({ name: 'Mantas', [field]: value })).toEqual([]);
    });
    test.each([false, 0, 3, {}])('rejects non-text non-array %p', value => {
      expect(validateCvInput({ name: 'Mantas', [field]: value })).toEqual([`${field} turi būti tekstas arba masyvas`]);
    });
    test('rejects 5001 chars without trimming', () => {
      expect(validateCvInput({ name: 'Mantas', [field]: ' '.repeat(5001) })).toEqual([`${field} negali viršyti 5000 simbolių`]);
    });
  });
  test('preserves all error messages and their order', () => {
    expect(validateCvInput({ name: '', email: false, phone: false, experience: false, education: false, skills: false })).toEqual([
      'name yra privalomas', 'email formatas neteisingas', 'phone formatas neteisingas (pvz. +370 600 00000)',
      'experience turi būti tekstas arba masyvas', 'education turi būti tekstas arba masyvas', 'skills turi būti tekstas arba masyvas'
    ]);
  });
  test('does not silently add defaults for absent whole argument', () => {
    expect(() => validateCvInput()).toThrow(TypeError);
    expect(() => validateCvInput(null)).toThrow(TypeError);
  });
});
