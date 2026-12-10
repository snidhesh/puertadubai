import {describe, expect, it} from 'vitest';
import {contactSchema, leadInputSchema} from './schemas';

const contact = {
  source: 'contact',
  name: 'Jordan Blake',
  email: 'jordan@example.com',
  phone: '+971 50 555 0173',
  message: 'Hello',
  consent: true,
  consentVersion: 'v1',
  marketingOptIn: false,
  honeypot: '',
  turnstileToken: '',
  locale: 'en'
};

describe('contact form: phone is required', () => {
  it.each(['+971 50 555 0173', '050 555 0173', '(04) 555-0101', '+44.7700.900321', '  0505550173  '])(
    'accepts %s',
    (phone) => {
      expect(contactSchema.safeParse({...contact, phone}).success).toBe(true);
    }
  );

  it('trims it', () => {
    expect(contactSchema.parse({...contact, phone: '  0505550173  '}).phone).toBe('0505550173');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['spaces only', '   '],
    ['too few digits', '12345'],
    ['too many digits', '+971 50 555 0173 0000 00'],
    ['words', 'call me after six'],
    ['a number with words', '0505550173 ext 4'],
    ['over the length cap', `${'1 '.repeat(25)}`]
  ])('refuses %s', (_name, phone) => {
    expect(contactSchema.safeParse({...contact, phone}).success).toBe(false);
    expect(leadInputSchema.safeParse({...contact, phone}).success).toBe(false);
  });
});
