import {
  emailError,
  formatPhone,
  isCompleteCode,
  maskPhone,
  nameError,
  normaliseEmail,
  passwordChecks,
  passwordError,
  phoneError,
  toE164,
} from './rules';

describe('formatPhone', () => {
  it('spaces a stored number the international way', () => {
    expect(formatPhone('+2348031234567')).toBe('+234 803 123 4567');
  });

  it('leaves something it cannot read as it is', () => {
    expect(formatPhone('not a number')).toBe('not a number');
  });
});

describe('maskPhone', () => {
  it('hides the middle digits of a stored number', () => {
    expect(maskPhone('+2348031234567')).toBe('+234 803 ••• 4567');
  });

  it('leaves something it cannot read as it is', () => {
    expect(maskPhone('not a phone')).toBe('not a phone');
  });
});

describe('toE164', () => {
  it.each(['08031234567', '8031234567', '0803 123 4567', '+234 803 123 4567', '2348031234567', ' 08031234567 '])(
    'reads %p as +2348031234567',
    (input) => {
      expect(toE164(input)).toBe('+2348031234567');
    },
  );

  it.each(['', '0803123', '0803123456789012', '+447911123456', 'abc', '+1 415 555 0172'])(
    'refuses %p',
    (input) => {
      expect(toE164(input)).toBeNull();
      expect(phoneError(input)).toBe('Enter a valid Nigerian phone number.');
    },
  );
});

describe('code', () => {
  it('needs exactly 6 digits', () => {
    expect(isCompleteCode('123456')).toBe(true);
    expect(isCompleteCode('12345')).toBe(false);
    expect(isCompleteCode('12345a')).toBe(false);
  });
});

describe('names', () => {
  it('needs something after trimming, at most 50 characters', () => {
    expect(nameError('  ', 'first name')).toBe('Enter your first name.');
    expect(nameError(' Ada ', 'first name')).toBeNull();
    expect(nameError('x'.repeat(51), 'last name')).toBe('Your last name can be at most 50 characters.');
  });
});

describe('email', () => {
  it('is trimmed and lowercased', () => {
    expect(normaliseEmail('  Ada@Mail.COM ')).toBe('ada@mail.com');
  });

  it('accepts a normal address and refuses broken ones', () => {
    expect(emailError(' Ada@Mail.com ')).toBeNull();
    expect(emailError('')).toBe('Enter your email address.');
    expect(emailError('ada@mail')).toBe('Enter a valid email address.');
    expect(emailError('ada mail.com')).toBe('Enter a valid email address.');
  });
});

describe('password', () => {
  it('needs 8 characters, an uppercase letter and a number', () => {
    expect(passwordError('Password1')).toBeNull();
    expect(passwordError('Pass1')).toBe('Your password needs at least 8 characters.');
    expect(passwordError('password1')).toBe('Your password needs at least 1 uppercase letter.');
    expect(passwordError('Password')).toBe('Your password needs at least 1 number.');
  });

  it('is trimmed before checking, like the backend', () => {
    expect(passwordError('  Pass1   ')).toBe('Your password needs at least 8 characters.');
  });

  it('reports each rule for the live checklist', () => {
    expect(passwordChecks('passw')).toEqual([
      { id: 'length', label: 'At least 8 characters', met: false },
      { id: 'uppercase', label: 'One uppercase letter', met: false },
      { id: 'number', label: 'One number', met: false },
    ]);
    expect(passwordChecks('Password1').every((check) => check.met)).toBe(true);
  });
});
