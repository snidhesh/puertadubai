import {describe, expect, it, vi} from 'vitest';
import {buildLeadDeskEnquiry, forwardToLeadDesk, leadDeskEndpoint} from './lead-desk';
import type {LeadInput} from './schemas';

const base = {
  consent: true as const,
  consentVersion: 'v1',
  marketingOptIn: false,
  honeypot: '',
  turnstileToken: 't',
  locale: 'en' as const
};

const contact: LeadInput = {
  ...base,
  source: 'contact',
  name: 'Jordan Blake',
  email: 'jordan@example.com',
  phone: '+971 50 555 0173',
  message: 'Looking for a two-bedroom in the Marina.'
};

const env = {
  LEAD_DESK_URL: 'https://desk.example.com/',
  LEAD_DESK_INTAKE_SECRET: 's'.repeat(40),
  NODE_ENV: 'production'
};

const ok = () => new Response('{"ok":true}', {status: 201});

describe('buildLeadDeskEnquiry', () => {
  it('maps a contact enquiry', () => {
    expect(buildLeadDeskEnquiry({id: 'abc-123456', input: contact, category: 'exploratory'})).toEqual({
      externalId: 'abc-123456',
      name: 'Jordan Blake',
      email: 'jordan@example.com',
      phone: '+971 50 555 0173',
      message: 'Looking for a two-bedroom in the Marina.',
      form: 'Contact form',
      details: [{label: 'Language', value: 'en'}]
    });
  });

  it('leaves out what the visitor did not give', () => {
    const built = buildLeadDeskEnquiry({
      id: 'abc-123456',
      input: {...base, source: 'golden-visa-inquiry', name: 'A', email: 'a@example.com', country: 'Brazil'},
      category: 'exploratory'
    });
    expect(built.phone).toBeUndefined();
  });

  it('carries the longer forms as labelled details', () => {
    const built = buildLeadDeskEnquiry({
      id: 'abc-123456',
      category: 'residency-led',
      input: {
        ...base,
        source: 'investment-readiness',
        name: 'A',
        email: 'a@example.com',
        country: 'Brazil',
        budgetBand: '1m-2.5m',
        targetEmirate: 'Dubai',
        timeline: '3-months',
        investmentObjective: 'residency',
        residencyGoal: 'golden-visa-priority',
        servicesNeeded: ['visa', 'banking']
      }
    });
    expect(built.form).toBe('Investment readiness');
    expect(built.message).toBeUndefined();
    expect(built.details).toEqual([
      {label: 'Country', value: 'Brazil'},
      {label: 'Budget', value: '1m-2.5m'},
      {label: 'Target emirate', value: 'Dubai'},
      {label: 'Timeline', value: '3-months'},
      {label: 'Objective', value: 'residency'},
      {label: 'Residency goal', value: 'golden-visa-priority'},
      {label: 'Services', value: 'visa, banking'},
      {label: 'Category', value: 'residency-led'},
      {label: 'Language', value: 'en'}
    ]);
    expect(built.details.length).toBeLessThanOrEqual(12);
  });

  it('files an expression of interest with readable project and budget labels', () => {
    const built = buildLeadDeskEnquiry({
      id: 'abc-123456',
      category: 'exploratory',
      input: {
        ...base,
        locale: 'pt',
        source: 'expression-of-interest',
        project: 'eagle-hills',
        name: 'Jordan Blake',
        email: 'jordan@example.com',
        phone: '+971 50 555 0173',
        uaeResident: 'no',
        nationality: 'Brazilian',
        budgetBand: '5m-10m'
      }
    });
    expect(built).toEqual({
      externalId: 'abc-123456',
      name: 'Jordan Blake',
      email: 'jordan@example.com',
      phone: '+971 50 555 0173',
      message: undefined,
      form: 'Expression of interest',
      details: [
        {label: 'Project', value: 'Eagle Hills'},
        {label: 'UAE resident', value: 'No'},
        {label: 'Nationality', value: 'Brazilian'},
        {label: 'Budget', value: 'AED 5M – 10M'},
        {label: 'Language', value: 'pt'}
      ]
    });
  });
});

describe('leadDeskEndpoint', () => {
  it('builds the intake address from the base URL', () => {
    expect(leadDeskEndpoint('https://desk.example.com', true)).toBe('https://desk.example.com/api/intake/website');
    expect(leadDeskEndpoint(' https://desk.example.com/some/path ', true)).toBe(
      'https://desk.example.com/api/intake/website'
    );
  });

  it('refuses anything that is not plain https', () => {
    for (const bad of [undefined, '', 'desk.example.com', 'http://desk.example.com', 'ftp://x', 'https://u:p@desk.example.com']) {
      expect(leadDeskEndpoint(bad, true)).toBeNull();
    }
  });

  it('allows a local http address outside production only', () => {
    expect(leadDeskEndpoint('http://localhost:3000', false)).toBe('http://localhost:3000/api/intake/website');
    expect(leadDeskEndpoint('http://localhost:3000', true)).toBeNull();
  });
});

describe('forwardToLeadDesk', () => {
  const args = {id: 'abc-123456', input: contact, category: 'exploratory' as const};

  it('does nothing until both settings are present', async () => {
    const fetchImpl = vi.fn(async () => ok());
    expect(await forwardToLeadDesk({...args, env: {}, fetchImpl})).toBe('skipped');
    expect(await forwardToLeadDesk({...args, env: {...env, LEAD_DESK_INTAKE_SECRET: ''}, fetchImpl})).toBe('skipped');
    expect(await forwardToLeadDesk({...args, env: {...env, LEAD_DESK_URL: 'http://desk.example.com'}, fetchImpl})).toBe('skipped');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('posts the enquiry with the secret', async () => {
    const fetchImpl = vi.fn(async () => ok());
    expect(await forwardToLeadDesk({...args, env, fetchImpl})).toBe('sent');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://desk.example.com/api/intake/website');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${env.LEAD_DESK_INTAKE_SECRET}`);
    expect(JSON.parse(init.body as string)).toMatchObject({externalId: 'abc-123456', name: 'Jordan Blake'});
  });

  it('retries once after a server error or a network failure', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const flaky = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', {status: 503}))
      .mockResolvedValueOnce(ok());
    expect(await forwardToLeadDesk({...args, env, fetchImpl: flaky})).toBe('sent');
    expect(flaky).toHaveBeenCalledTimes(2);

    const down = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
    expect(await forwardToLeadDesk({...args, env, fetchImpl: down})).toBe('failed');
    expect(down).toHaveBeenCalledTimes(2);
    quiet.mockRestore();
  });

  it('does not retry a refusal, and never logs personal details', async () => {
    const logged: string[] = [];
    const quiet = vi.spyOn(console, 'error').mockImplementation((...parts) => {
      logged.push(parts.join(' '));
    });
    const refused = vi.fn(async () => new Response('', {status: 401}));
    expect(await forwardToLeadDesk({...args, env, fetchImpl: refused})).toBe('failed');
    expect(refused).toHaveBeenCalledTimes(1);
    const all = logged.join('\n');
    for (const secretOrPii of ['Jordan', 'jordan@example.com', '555 0173', 'Marina', env.LEAD_DESK_INTAKE_SECRET]) {
      expect(all).not.toContain(secretOrPii);
    }
    quiet.mockRestore();
  });
});

describe('leadDeskConfigured', () => {
  it('needs both a usable address and the secret', async () => {
    const {leadDeskConfigured} = await import('./lead-desk');
    expect(leadDeskConfigured(env)).toBe(true);
    expect(leadDeskConfigured({})).toBe(false);
    expect(leadDeskConfigured({...env, LEAD_DESK_INTAKE_SECRET: undefined})).toBe(false);
    expect(leadDeskConfigured({...env, LEAD_DESK_URL: 'http://desk.example.com'})).toBe(false);
    expect(leadDeskConfigured({...env, LEAD_DESK_URL: 'http://localhost:3000', NODE_ENV: 'development'})).toBe(true);
  });
});

describe('leadDeskSignInUrl', () => {
  it("is the Lead Desk's front door, whatever path the setting carries", async () => {
    const {leadDeskSignInUrl} = await import('./lead-desk');
    expect(leadDeskSignInUrl({LEAD_DESK_URL: 'https://desk.example.com/some/path', NODE_ENV: 'production'})).toBe(
      'https://desk.example.com/'
    );
  });

  it('gives no address when the setting is missing or unsafe', async () => {
    const {leadDeskSignInUrl} = await import('./lead-desk');
    expect(leadDeskSignInUrl({})).toBeNull();
    expect(leadDeskSignInUrl({LEAD_DESK_URL: 'http://desk.example.com', NODE_ENV: 'production'})).toBeNull();
    expect(leadDeskSignInUrl({LEAD_DESK_URL: 'javascript:alert(1)', NODE_ENV: 'production'})).toBeNull();
    expect(leadDeskSignInUrl({LEAD_DESK_URL: 'https://user:pw@desk.example.com', NODE_ENV: 'production'})).toBeNull();
  });
});
