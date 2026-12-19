import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { TELEGRAM_URL, TURNSTILE_SITE_KEY, WICKMASTERS_DEMO_WEBHOOK_URL } from '../components/utils/links';
import type { TurnstileRenderOptions } from '../components/utils/turnstile';

// Fake Turnstile: by default the invisible challenge passes at once.
let passChallenge = true;
let widgetOptions: TurnstileRenderOptions | undefined;
const turnstile = {
  render: vi.fn((_el: HTMLElement, options: TurnstileRenderOptions) => {
    widgetOptions = options;
    if (passChallenge) options.callback?.('turnstile-token');
    return 'widget-1';
  }),
  reset: vi.fn(),
  remove: vi.fn(),
};

async function openDemoForm(path = '/academy') {
  window.history.pushState({}, '', path);
  render(<App />);
  const user = userEvent.setup();
  const toggle = screen.getByRole('button', { name: /send me the free cheat sheet/i });
  await user.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('textbox')).toHaveFocus();
  return user;
}

beforeEach(() => {
  passChallenge = true;
  widgetOptions = undefined;
  vi.clearAllMocks();
  window.turnstile = turnstile;
});

afterEach(() => {
  delete window.turnstile;
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('Wick Masters free demo form', () => {
  it('posts the email to the Airtable webhook and confirms', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    await user.type(screen.getByLabelText(/email address for the free cheat sheet/i), ' trader@example.com ');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/check your inbox/i);
    // No email? Same Telegram fallback as the full guide thank-you page.
    const help = within(screen.getByRole('status')).getByRole('link', { name: /^telegram$/i });
    expect(help).toHaveAttribute('href', TELEGRAM_URL);
    expect(help).toHaveAttribute('target', '_blank');
    expect(help).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('status')).toHaveTextContent(/spam folder first/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(WICKMASTERS_DEMO_WEBHOOK_URL);
    expect(WICKMASTERS_DEMO_WEBHOOK_URL).toMatch(/^https:\/\/hooks\.airtable\.com\/workflows\/v1\/genericWebhook\//);
    // Simple request: no custom headers, so the browser sends no preflight.
    expect(init).toMatchObject({ method: 'POST', mode: 'no-cors' });
    expect(init.headers).toBeUndefined();
    // Form-urlencoded: a CORS-safelisted type that Airtable parses (it rejects text/plain).
    expect(init.body).toBeInstanceOf(URLSearchParams);
    expect(Object.fromEntries(init.body)).toEqual({
      email: 'trader@example.com',
      website: '',
      source: 'academy',
      token: 'turnstile-token',
      marketing_consent: 'no',
    });
    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(widgetOptions).toMatchObject({ sitekey: TURNSTILE_SITE_KEY, action: 'free-demo' });
  });

  it('asks for marketing consent separately, unticked by default', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    const consent = screen.getByRole('checkbox', { name: /free chart-reading lessons and wick masters offers/i });
    // Never pre-ticked: a pre-ticked box is not valid consent (GDPR, CPCE L.34-5).
    expect(consent).not.toBeChecked();
    expect(consent).toHaveAccessibleName(/unsubscribe anytime/i);
    // Read before submitting: the box comes before the Send button.
    const send = screen.getByRole('button', { name: /send me the free cheat sheet/i });
    expect(consent.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.click(consent);
    expect(consent).toBeChecked();

    await user.type(screen.getByLabelText(/email address for the free cheat sheet/i), 'trader@example.com');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));

    // The demo is sent either way; the choice rides along for the automation.
    await screen.findByText(/check your inbox/i);
    expect(fetchMock.mock.calls[0][1].body.get('marketing_consent')).toBe('yes');
  });

  it('rejects an invalid email without calling the webhook', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    const input = screen.getByLabelText(/email address for the free cheat sheet/i);
    await user.type(input, 'not-an-email');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));

    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('can retry with a new token after a network error', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    await user.type(screen.getByLabelText(/email address for the free cheat sheet/i), 'trader@example.com');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not request your free cheat sheet/i);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    // The token may be spent: the widget is reset for the retry.
    expect(turnstile.reset).toHaveBeenCalledWith('widget-1');
    act(() => widgetOptions?.callback?.('retry-token'));
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/free cheat sheet requested/i);
    expect(fetchMock.mock.calls[1][1].body.get('token')).toBe('retry-token');
  });

  it('keeps social attribution and counts only visits and submissions in the browser', async () => {
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    const request = Promise.withResolvers<Response>();
    const fetchMock = vi.fn().mockReturnValue(request.promise);
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm('/academy?utm_source=tiktok&source=bio&marketing_consent=yes&token=fake#cheat-sheet');
    expect(gtag.mock.calls).toEqual([['event', 'academy_view']]);
    await user.type(screen.getByRole('textbox'), 'trader@example.com');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));
    expect(screen.getByRole('button', { name: /requesting your free cheat sheet/i })).toBeDisabled();
    expect(Object.fromEntries(fetchMock.mock.calls[0][1].body)).toMatchObject({
      source: 'academy', referral_source: 'bio', utm_source: 'tiktok',
      marketing_consent: 'no', token: 'turnstile-token',
    });
    request.resolve(new Response(null));
    await screen.findByRole('status');
    expect(gtag.mock.calls).toEqual([['event', 'academy_view'], ['event', 'academy_cheat_sheet_submit']]);
    expect(window.location.search).toContain('utm_source=tiktok');
  });

  it('waits for the Turnstile check before sending', async () => {
    passChallenge = false;
    const fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    await user.type(screen.getByLabelText(/email address for the free cheat sheet/i), 'trader@example.com');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));
    expect(screen.getByText(/checking that you are human/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // An expired token is dropped too.
    act(() => widgetOptions?.callback?.('late-token'));
    act(() => widgetOptions?.['expired-callback']?.());
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => widgetOptions?.callback?.('fresh-token'));
    expect(screen.queryByText(/checking that you are human/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));
    await screen.findByText(/check your inbox/i);
    expect(fetchMock.mock.calls[0][1].body.get('token')).toBe('fresh-token');
  });

  it('removes the widget when the form closes', async () => {
    const user = await openDemoForm();
    await user.click(screen.getByRole('button', { name: /close form/i }));
    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
  });

  it('sends the honeypot value so the automation can drop bots', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const user = await openDemoForm();

    await user.type(screen.getByLabelText(/^website$/i), 'spam.example');
    await user.type(screen.getByLabelText(/email address for the free cheat sheet/i), 'bot@example.com');
    await user.click(screen.getByRole('button', { name: /send me the free cheat sheet/i }));

    await screen.findByRole('status');
    expect(fetchMock.mock.calls[0][1].body.get('website')).toBe('spam.example');
  });
});
