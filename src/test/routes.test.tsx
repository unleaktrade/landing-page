import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { RISK_NOTICE } from '../components/AcademyPage';
import { TELEGRAM_URL, TIKTOK_URL, WICKMASTERS_CHECKOUT_URL } from '../components/utils/links';

const VALID_SOLANA = 'GhTppHPoSppnBurco1sPuYWyn3mejhsaRdRbt3dHtFyc';

function renderAt(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

afterEach(() => {
  window.history.pushState({}, '', '/');
  localStorage.clear();
});

describe('App routing', () => {
  it('renders the home page with Hero CTA', () => {
    renderAt('/');
    expect(screen.getAllByRole('button', { name: /request access/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/live in beta on solana devnet/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /learn unleaktrade in 60 seconds/i })
    ).toBeInTheDocument();
  });

  it('renders the roadmap page', () => {
    renderAt('/roadmap');
    expect(
      screen.getByRole('heading', { name: /building solana's private market infrastructure/i })
    ).toBeInTheDocument();
  });

  it('renders the team page without member param', () => {
    renderAt('/team');
    expect(screen.getAllByText(/julien sie/i).length).toBeGreaterThan(0);
  });

  it('renders the team page scrolled to a member', () => {
    renderAt('/team/julien-sie');
    expect(screen.getAllByText(/julien sie/i).length).toBeGreaterThan(0);
  });

  it('renders the FAQ page', () => {
    renderAt('/faq');
    expect(screen.getByPlaceholderText(/search questions/i)).toBeInTheDocument();
  });

  it('deep-links to a FAQ entry via hash', async () => {
    renderAt('/faq#devnet-usdc');
    expect(
      await screen.findByText(/testing allowance, not a trade-size guideline/i)
    ).toBeInTheDocument();
    expect(document.getElementById('devnet-usdc')).not.toBeNull();
  });

  it('renders the waitlist page', () => {
    renderAt('/waitlist');
    expect(screen.getByLabelText(/your solana wallet address/i)).toBeInTheDocument();
    expect(screen.getByText(/beta live on solana devnet/i)).toBeInTheDocument();
  });

  it('renders the waitlist page with a valid sponsor locked', () => {
    renderAt(`/waitlist/${VALID_SOLANA}`);
    expect(screen.getByText(/fast pass active/i)).toBeInTheDocument();
  });

  it('short-circuits render when sponsor is invalid', () => {
    renderAt('/waitlist/not-a-valid-sponsor');
    expect(screen.queryByText(/fast pass active/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/your solana wallet address/i)).not.toBeInTheDocument();
  });

  it('renders /app as the waitlist page', () => {
    renderAt('/app');
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
  });

  it('renders the builder page', () => {
    renderAt('/builder');
    expect(screen.getAllByText(/julien sie/i).length).toBeGreaterThan(0);
  });

  it('renders the academy page with the free cheat sheet, the paid checkout link and the risk notice', () => {
    renderAt('/academy');
    expect(screen.getByRole('heading', { level: 1, name: /get the free candlestick cheat sheet/i })).toBeInTheDocument();
    // The demo PDF is only sent by email (tracked in Airtable), never linked here.
    const demo = screen.getByRole('button', { name: /send me the free cheat sheet/i });
    expect(demo).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('a[href*="cloudfront.net"]')).toBeNull();
    const buy = screen.getByRole('link', { name: /get the full guide/i });
    expect(buy).toHaveAttribute('href', WICKMASTERS_CHECKOUT_URL);
    // Same tab: Stripe brings the buyer back to /academy/thanks.
    expect(buy).not.toHaveAttribute('target');
    expect(WICKMASTERS_CHECKOUT_URL).toMatch(/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/);
    expect(screen.getByText('9 candle shapes. One illustrated reference. Plus Levels 0 and 1 of Wick Masters.')).toBeVisible();
    expect(screen.getByText(/email you a link to the free PDF/i)).toBeVisible();
    const preview = screen.getByRole('link', { name: /enlarge preview/i });
    const sheet = within(preview).getByRole('img', { name: /nine single candles/i });
    expect(sheet).toHaveAttribute('src', '/academy/wickmasters-cheatsheet-01.webp');
    expect(preview).toHaveAttribute('href', sheet.getAttribute('src'));
    expect(preview.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(demo.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The price lives only on the Stripe checkout, never on the landing page.
    expect(document.body.textContent).not.toMatch(/eur|€|\$\d/i);
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: /risk notice/i })).toHaveTextContent(RISK_NOTICE);
    expect(screen.getAllByRole('link', { name: /tiktok/i })[0]).toHaveAttribute('href', TIKTOK_URL);
  });

  it('renders the post-checkout thank-you page with the session id in the URL', () => {
    renderAt('/academy/thanks?session_id=cs_live_example');
    expect(screen.getByRole('heading', { level: 1, name: /guide is on its way/i })).toBeInTheDocument();
    expect(screen.getByText(/email address you used at checkout/i)).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: /^telegram$/i })).toHaveAttribute('href', TELEGRAM_URL);
    expect(screen.getByRole('link', { name: /back to the academy/i })).toHaveAttribute('href', '/academy');
    expect(screen.getByRole('complementary', { name: /risk notice/i })).toHaveTextContent(RISK_NOTICE);
    expect(document.body.textContent).not.toMatch(/eur|€|\$\d/i);
  });

  it('links to the academy from the navigation', async () => {
    renderAt('/');
    const user = userEvent.setup();
    await user.click(screen.getAllByRole('link', { name: /^academy$/i })[0]);
    expect(screen.getByRole('heading', { level: 1, name: /get the free candlestick cheat sheet/i })).toBeInTheDocument();
  });

  it('promotes Wick Masters under the hero CTA and in the closing call to action', async () => {
    renderAt('/?utm_source=youtube&utm_medium=shorts&ref=profile&session_id=private');
    const promos = screen.getAllByRole('link', { name: /get the free candlestick cheat sheet/i });
    expect(promos).toHaveLength(2);
    const destination = '/academy?utm_source=youtube&utm_medium=shorts&ref=profile#cheat-sheet';
    promos.forEach((link) => expect(link).toHaveAttribute('href', destination));
    // First in reading order: right after the hero Request Access button.
    const heroCta = screen.getAllByRole('button', { name: /request access/i })[0];
    expect(heroCta.compareDocumentPosition(promos[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const user = userEvent.setup();
    await user.click(promos[0]);
    expect(window.location.href.endsWith(destination)).toBe(true);
    expect(document.getElementById('cheat-sheet')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /get the free candlestick cheat sheet/i })).toBeInTheDocument();
  });

  it('redirects unknown routes to home', () => {
    renderAt('/totally-made-up-path');
    expect(screen.getAllByRole('button', { name: /request access/i }).length).toBeGreaterThan(0);
  });

  it('opens the waitlist dialog when the hero CTA is clicked', async () => {
    renderAt('/');
    const user = userEvent.setup();
    const buttons = screen.getAllByRole('button', { name: /request access/i });
    const before = screen.getAllByText(/request access/i).length;
    await user.click(buttons[0]);
    // The dialog is lazy-loaded on first open; its title and submit add more
    // "Request Access" text inside a real dialog.
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText(/request access/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/request access/i).length).toBeGreaterThan(before);
  });

  it('opens the CommunityCTA-triggered waitlist dialog too', async () => {
    renderAt('/');
    const user = userEvent.setup();
    const buttons = screen.getAllByRole('button', { name: /request access/i });
    // last one is CommunityCTA's
    await user.click(buttons[buttons.length - 1]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText(/request access/i).length).toBeGreaterThanOrEqual(1);
  });

  it('calls window.scrollTo on route change via ScrollToTop', async () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderAt('/');
    scrollSpy.mockClear();
    const user = userEvent.setup();
    const faqLinks = screen.getAllByRole('link', { name: /^faq$/i });
    await user.click(faqLinks[0]);
    expect(scrollSpy).toHaveBeenCalled();
    scrollSpy.mockRestore();
  });
});
