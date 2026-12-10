'use server';

import {headers} from 'next/headers';
import {after} from 'next/server';
import {CURRENT_CONSENT_VERSION} from './consent';
import {pickClientIp} from './hash';
import {verifyTurnstile} from './turnstile';
import {recordSubmissionAttempt, ThrottleReject} from './throttle';
import {categoriseLead, type LeadCategory} from './score';
import {insertLead} from './db';
import {forwardToLeadDesk, leadDeskConfigured} from './lead-desk';
import {sendApplicantConfirmation, sendOpsNotification} from './resend';
import {leadInputSchema, type LeadInput} from './schemas';

type SubmitLeadResult =
  | {ok: true; id: string; category: LeadCategory}
  | {ok: false; code: 'validation' | 'consent' | 'rate-limit' | 'turnstile' | 'storage'};

export async function submitLead(rawInput: unknown): Promise<SubmitLeadResult> {
  const parsed = leadInputSchema.safeParse(rawInput);
  if (!parsed.success) return {ok: false, code: 'validation'};
  const input = parsed.data;

  if (!input.consent) return {ok: false, code: 'consent'};
  if (input.consentVersion !== CURRENT_CONSENT_VERSION) {
    return {ok: false, code: 'consent'};
  }

  // Where an accepted enquiry is kept. With no database of its own, this
  // site hands enquiries straight to the Lead Desk; with one, it saves them
  // here first and copies them across.
  const hasOwnStore = Boolean(process.env.DATABASE_URL);
  const hasLeadDesk = leadDeskConfigured();

  // Dev-mode no-op: when we're not in production and the backend services
  // aren't configured yet (Turnstile, plus somewhere to keep the enquiry),
  // log the submission and return success so the UX is testable locally
  // without standing up the whole infrastructure. Production behaviour
  // takes the normal path below.
  if (
    process.env.NODE_ENV !== 'production' &&
    (!process.env.TURNSTILE_SECRET_KEY || (!hasOwnStore && !hasLeadDesk))
  ) {
    const fakeId =
      `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const category = deriveCategory(input);
    const phone = 'phone' in input ? input.phone : undefined;
    const message = 'message' in input ? input.message : undefined;
    console.warn(
      '[lead][DEV-NOOP] form submission accepted without persistence — set TURNSTILE_SECRET_KEY + DATABASE_URL to run the real pipeline.\n',
      {
        id: fakeId,
        source: input.source,
        locale: input.locale,
        category,
        name: input.name,
        email: input.email,
        phone,
        message
      }
    );
    return {ok: true, id: fakeId, category};
  }

  // Server Actions don't receive a `req`. `headers()` is async in Next 16.
  const headerList = await headers();
  const rawIp = pickClientIp(headerList.get('x-forwarded-for'));

  // Turnstile first — fast-reject on garbage before any DB touch.
  const turnstile = await verifyTurnstile({
    token: input.turnstileToken,
    action: input.source,
    remoteIp: rawIp
  });
  if (!turnstile.ok) {
    // The reason only (never the visitor's details), so a misconfigured
    // bot check shows up in the logs instead of only as a failed form.
    console.error(`[lead] bot check failed: ${turnstile.reason}`);
    return {ok: false, code: 'turnstile'};
  }

  if (!hasOwnStore) {
    // No database here: the Lead Desk is where the enquiry is kept, so the
    // visitor is only told it went through once the Lead Desk has it. The
    // bot check above and the Lead Desk's own hourly cap limit abuse.
    const id = crypto.randomUUID();
    const category = deriveCategory(input);
    if (!hasLeadDesk) {
      console.error('[lead] nowhere to keep enquiries: set LEAD_DESK_URL and LEAD_DESK_INTAKE_SECRET');
      return {ok: false, code: 'storage'};
    }
    const delivered = await forwardToLeadDesk({id, input, category});
    if (delivered !== 'sent') return {ok: false, code: 'storage'};

    // Thank-you email, if email is set up. Best-effort.
    try {
      const apiKey = process.env.RESEND_API_KEY;
      const from = process.env.RESEND_FROM_EMAIL;
      if (apiKey && from && input.email) {
        await sendApplicantConfirmation({apiKey, from, to: input.email, locale: input.locale});
      }
    } catch (err) {
      console.error('[lead] confirmation email failed', err instanceof Error ? err.name : 'error');
    }
    return {ok: true, id, category};
  }

  // Atomic throttle (email + ip, single transaction, capped attempts
  // insert no rows so the sliding window decays naturally).
  try {
    await recordSubmissionAttempt({email: input.email, rawIp});
  } catch (err) {
    if (err instanceof ThrottleReject) return {ok: false, code: 'rate-limit'};
    throw err;
  }

  const category = deriveCategory(input);

  let id: string;
  try {
    const inserted = await insertLead({
      source: input.source,
      locale: input.locale,
      category,
      consentVersion: input.consentVersion,
      marketingOptIn: input.marketingOptIn ?? false,
      payload: input
    });
    id = inserted.id;
  } catch (err) {
    console.error('[lead] postgres insert failed', err);
    return {ok: false, code: 'storage'};
  }

  // Copy it to the Lead Desk too. Scheduled to run once the visitor has
  // their answer, so it can neither slow the form down nor fail it; the
  // enquiry is already saved above either way.
  after(() => forwardToLeadDesk({id, input, category}));

  // Email is best-effort — the lead is persisted regardless.
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    const to = process.env.LEADS_NOTIFICATION_EMAIL;
    const siteUrlBase =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? '';
    if (apiKey && from && to) {
      await sendOpsNotification({
        apiKey,
        from,
        to,
        notification: {
          source: input.source,
          locale: input.locale,
          category,
          leadId: id,
          siteUrlBase
        }
      });
      if (input.email) {
        await sendApplicantConfirmation({
          apiKey,
          from,
          to: input.email,
          locale: input.locale
        });
      }
    }
  } catch (err) {
    console.error('[lead] notification email failed', err);
  }

  return {ok: true, id, category};
}

function deriveCategory(input: LeadInput): LeadCategory {
  if (input.source === 'investment-readiness') {
    return categoriseLead({
      residencyGoal: input.residencyGoal,
      investmentObjective: input.investmentObjective,
      servicesNeeded: input.servicesNeeded
    });
  }
  // Top-of-funnel surfaces default to exploratory until a later submission
  // with the same email upgrades the category.
  return 'exploratory';
}
