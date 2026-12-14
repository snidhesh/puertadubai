import {describe, expect, it} from 'vitest';
import {contactSchema, expressionOfInterestSchema, leadInputSchema} from './schemas';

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

describe('expression of interest', () => {
  const eoi = {
    source: 'expression-of-interest',
    project: 'delano-residences',
    name: '  Jordan Blake ',
    email: 'jordan@example.com',
    phone: '+971 50 555 0173',
    uaeResident: 'yes',
    nationality: ' Brazilian ',
    budgetBand: '2m-5m',
    consent: true,
    consentVersion: 'v1',
    marketingOptIn: false,
    honeypot: '',
    turnstileToken: '',
    locale: 'en'
  };

  it('accepts a complete submission and trims the free text', () => {
    const parsed = leadInputSchema.parse(eoi);
    expect(parsed.source).toBe('expression-of-interest');
    expect(parsed.name).toBe('Jordan Blake');
    expect(expressionOfInterestSchema.parse(eoi).nationality).toBe('Brazilian');
  });

  it.each([
    ['an unknown project', {project: 'burj-khalifa'}],
    ['no project', {project: undefined}],
    ['an unknown budget', {budgetBand: '1b-plus'}],
    ['no budget', {budgetBand: ''}],
    ['a residency answer that is not yes or no', {uaeResident: 'maybe'}],
    ['no residency answer', {uaeResident: ''}],
    ['no nationality', {nationality: '   '}],
    ['no phone', {phone: ''}],
    ['a bad email', {email: 'not-an-email'}],
    ['no consent', {consent: false}],
    ['a filled honeypot', {honeypot: 'https://spam.example'}]
  ])('refuses %s', (_name, change) => {
    expect(leadInputSchema.safeParse({...eoi, ...change}).success).toBe(false);
  });
});
