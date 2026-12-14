import {EOI_BUDGET_LABELS, EOI_PROJECT_NAMES} from './eoi';
import type {LeadCategory} from './score';
import type {LeadInput} from './schemas';

/**
 * Forwards an accepted enquiry to the Lead Desk (the private lead tracker),
 * where it is filed as a new lead with the visitor's message as its first
 * note.
 *
 * Two ways it is used (see the adapter):
 *  - This site has no database of its own (the normal setup): the Lead Desk
 *    is where enquiries are kept, so the form waits for the delivery and
 *    tells the visitor if it failed.
 *  - This site has its own database (DATABASE_URL): the enquiry is saved
 *    here first and copied across after the visitor has their answer, so the
 *    Lead Desk can neither lose an enquiry nor hold up the form.
 *
 * Configure both to switch it on (server-only, never NEXT_PUBLIC_):
 *   LEAD_DESK_URL            e.g. https://<the lead desk host>
 *   LEAD_DESK_INTAKE_SECRET  the same value as INTAKE_SECRET on the Lead Desk
 * With either missing, nothing is sent.
 *
 * LEAD_DESK_URL also feeds the footer's sign-in button (`leadDeskSignInUrl`),
 * so the address is public. The secret never leaves the server.
 *
 * The request carries the enquiry's id, so the Lead Desk ignores a repeat
 * and one retry is safe. Nothing personal is ever logged from here.
 */

export type LeadDeskEnquiry = {
  externalId: string;
  name: string;
  email?: string;
  phone?: string;
  message?: string;
  form: string;
  details: {label: string; value: string}[];
};

const FORM_LABEL: Record<LeadInput['source'], string> = {
  contact: 'Contact form',
  'private-circle': 'Private Circle',
  'golden-visa-inquiry': 'Golden Visa enquiry',
  'investment-readiness': 'Investment readiness',
  'expression-of-interest': 'Expression of interest'
};

const TIMEOUT_MS = 8000;

export function buildLeadDeskEnquiry(opts: {
  id: string;
  input: LeadInput;
  category: LeadCategory;
}): LeadDeskEnquiry {
  const {id, input, category} = opts;
  const p = input as Record<string, unknown>;
  const text = (key: string) =>
    typeof p[key] === 'string' && (p[key] as string).trim() ? (p[key] as string).trim() : undefined;

  const details: {label: string; value: string}[] = [];
  const add = (label: string, value: string | undefined) => {
    if (value) details.push({label, value: value.slice(0, 200)});
  };
  if (input.source === 'expression-of-interest') {
    // Labels the Lead Desk can show as they are, in English whatever the
    // visitor's language, not the form's internal ids.
    add('Project', EOI_PROJECT_NAMES[input.project]);
    add('UAE resident', input.uaeResident === 'yes' ? 'Yes' : 'No');
    add('Nationality', input.nationality);
    add('Budget', EOI_BUDGET_LABELS[input.budgetBand]);
  }
  add('Country', text('country'));
  add('Interest', text('interest'));
  if (input.source !== 'expression-of-interest') add('Budget', text('budgetBand'));
  add('Target emirate', text('targetEmirate'));
  add('Timeline', text('timeline'));
  add('Objective', text('investmentObjective'));
  add('Residency goal', text('residencyGoal'));
  if (Array.isArray(p.servicesNeeded) && p.servicesNeeded.length > 0) {
    add('Services', p.servicesNeeded.map(String).join(', '));
  }
  if (category !== 'exploratory') add('Category', category);
  add('Language', input.locale);

  return {
    externalId: id,
    name: input.name,
    email: text('email'),
    phone: text('phone'),
    message: text('message'),
    form: FORM_LABEL[input.source],
    details
  };
}

/** The Lead Desk's origin, or null when the setting is missing or not safe to use. */
function leadDeskOrigin(baseUrl: string | undefined, production: boolean): string | null {
  if (!baseUrl) return null;
  let url: URL;
  try {
    url = new URL(baseUrl.trim());
  } catch {
    return null;
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  // The secret and the visitor's details only ever travel over TLS.
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local && !production)) return null;
  if (url.username || url.password) return null;
  return url.origin;
}

/** The intake address, or null when the setting is missing or not safe to use. */
export function leadDeskEndpoint(
  baseUrl: string | undefined,
  production: boolean
): string | null {
  const origin = leadDeskOrigin(baseUrl, production);
  return origin ? `${origin}/api/intake/website` : null;
}

/**
 * Where the footer's "Lead Desk" button goes: the Lead Desk's front door,
 * which asks for the PIN. Null (no button) when LEAD_DESK_URL is not set.
 */
export function leadDeskSignInUrl(
  env: Record<string, string | undefined> = process.env
): string | null {
  const origin = leadDeskOrigin(env.LEAD_DESK_URL, env.NODE_ENV === 'production');
  return origin ? `${origin}/` : null;
}

/** True when both settings are present and usable. */
export function leadDeskConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(
    leadDeskEndpoint(env.LEAD_DESK_URL, env.NODE_ENV === 'production') && env.LEAD_DESK_INTAKE_SECRET
  );
}

type ForwardResult = 'sent' | 'skipped' | 'failed';

export async function forwardToLeadDesk(opts: {
  id: string;
  input: LeadInput;
  category: LeadCategory;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<ForwardResult> {
  const env = opts.env ?? process.env;
  const endpoint = leadDeskEndpoint(env.LEAD_DESK_URL, env.NODE_ENV === 'production');
  const secret = env.LEAD_DESK_INTAKE_SECRET;
  if (!endpoint || !secret) return 'skipped';

  const doFetch = opts.fetchImpl ?? fetch;
  const body = JSON.stringify(buildLeadDeskEnquiry(opts));

  // One retry: the first call may land on a cold start or a blip.
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await doFetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${secret}`},
        body,
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS)
      });
      if (response.ok) return 'sent';
      // A refusal (wrong secret, rejected body) will not improve on a retry.
      if (response.status < 500 && response.status !== 429) {
        console.error(`[lead-desk] enquiry ${opts.id} refused: HTTP ${response.status}`);
        return 'failed';
      }
      console.error(`[lead-desk] enquiry ${opts.id} attempt ${attempt}: HTTP ${response.status}`);
    } catch (err) {
      console.error(
        `[lead-desk] enquiry ${opts.id} attempt ${attempt}: ${err instanceof Error ? err.name : 'error'}`
      );
    }
  }
  return 'failed';
}
