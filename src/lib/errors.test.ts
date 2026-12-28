import { ApiError } from './api-error';
import { errorMessages, getErrorMessage, getFieldErrors, isRetryableError } from './errors';

const timeout = Object.assign(new Error('signal timed out'), { name: 'TimeoutError' });
const aborted = Object.assign(new Error('Aborted'), { name: 'AbortError' });

describe('getErrorMessage', () => {
  it.each([
    ['offline (fetch TypeError)', new TypeError('Network request failed'), errorMessages.offline],
    ['timeout', timeout, errorMessages.timeout],
    ['aborted request', aborted, errorMessages.timeout],
    ['400', new ApiError(400), errorMessages.badRequest],
    ['401', new ApiError(401), errorMessages.unauthorized],
    ['403', new ApiError(403), errorMessages.forbidden],
    ['404', new ApiError(404), errorMessages.notFound],
    ['409', new ApiError(409), errorMessages.conflict],
    ['429', new ApiError(429), errorMessages.tooManyRequests],
    ['500', new ApiError(500), errorMessages.server],
    ['413 (file over the upload limit)', new ApiError(413, { statusCode: 413, message: 'File too large' }), errorMessages.tooLarge],
    ['503 with no message', new ApiError(503), errorMessages.unavailable],
    ['503 with only Nest\'s default text', new ApiError(503, { statusCode: 503, message: 'Service Unavailable' }), errorMessages.unavailable],
    ['other 4xx', new ApiError(418), errorMessages.unknown],
    ['plain Error', new Error('Cannot read properties of undefined'), errorMessages.unknown],
    ['non-error value', 'boom', errorMessages.unknown],
    ['undefined', undefined, errorMessages.unknown],
  ])('maps %s', (_case, error, expected) => {
    expect(getErrorMessage(error)).toBe(expected);
  });

  it('shows the first field message from a NestJS 422 response', () => {
    const error = new ApiError(422, {
      statusCode: 422,
      message: ['budget must be a positive number', 'title should not be empty'],
      error: 'Unprocessable Entity',
    });
    expect(getErrorMessage(error)).toBe('Budget must be a positive number.');
  });

  it('accepts a single string message on 422', () => {
    expect(getErrorMessage(new ApiError(422, { message: 'Price is too low.' }))).toBe('Price is too low.');
  });

  it('falls back when a 422 has no usable message', () => {
    expect(getErrorMessage(new ApiError(422, { message: [] }))).toBe(errorMessages.validation);
    expect(getErrorMessage(new ApiError(422, 'not json'))).toBe(errorMessages.validation);
    expect(getErrorMessage(new ApiError(422, { message: 'x'.repeat(300) }))).toBe(errorMessages.validation);
  });

  it('never shows raw error text', () => {
    const raw = new Error('ECONNRESET at socket.js:42');
    expect(getErrorMessage(raw)).not.toContain('ECONNRESET');
  });
});

describe('isRetryableError', () => {
  it.each([
    ['network', new TypeError('Network request failed'), true],
    ['timeout', timeout, true],
    ['500', new ApiError(500), true],
    ['502', new ApiError(502), true],
    ['400', new ApiError(400), false],
    ['401', new ApiError(401), false],
    ['404', new ApiError(404), false],
    ['409', new ApiError(409), false],
    ['422', new ApiError(422), false],
    ['unknown', new Error('bug'), false],
  ])('%s → %s', (_case, error, expected) => {
    expect(isRetryableError(error)).toBe(expected);
  });
});

describe('server-written messages', () => {
  it.each([
    [400, { message: ['Enter a valid Nigerian phone number.'] }, 'Enter a valid Nigerian phone number.'],
    [401, { message: 'Phone number or password is incorrect.' }, 'Phone number or password is incorrect.'],
    [409, { message: 'This email address already has an account.' }, 'This email address already has an account.'],
  ])('shows the API message for %i', (status, body, expected) => {
    expect(getErrorMessage(new ApiError(status, body))).toBe(expected);
  });

  it('falls back when the message is missing or too long to be for people', () => {
    expect(getErrorMessage(new ApiError(409, { message: 'x'.repeat(200) }))).toBe(errorMessages.conflict);
    expect(getErrorMessage(new ApiError(400, {}))).toBe(errorMessages.badRequest);
  });

  it('reads per-field messages', () => {
    const error = new ApiError(409, { fields: { email: 'This email address already has an account.', bad: 3 } });
    expect(getFieldErrors(error)).toEqual({ email: 'This email address already has an account.' });
    expect(getFieldErrors(new Error('x'))).toEqual({});
  });
});

describe('messages for less common answers', () => {
  it("shows the API's own sentence on a 503 (e.g. a failed photo upload)", () => {
    const error = new ApiError(503, { statusCode: 503, message: "We couldn't upload your photo. Please try again." });
    expect(getErrorMessage(error)).toBe("We couldn't upload your photo. Please try again.");
  });

  it("shows the API's own sentence on any other 4xx, or the general fallback", () => {
    expect(getErrorMessage(new ApiError(415, { statusCode: 415, message: 'Choose a PNG or JPEG image.' }))).toBe(
      'Choose a PNG or JPEG image.',
    );
    expect(getErrorMessage(new ApiError(418))).toBe(errorMessages.unknown);
  });
});

