import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { AppProvider } from '../context/AppContext'
import { detectLanguage } from '../lib/detectLanguage'
import { buildSummary } from '../components/ShareActions'
import { STRINGS } from '../lib/i18n'
import { SCAM_RESULT } from './fixtures'

const MESSAGE = 'Congratulations! You won Tk 50,000. Call 01812345678 now.'

function renderApp() {
  return render(
    <AppProvider>
      <App />
    </AppProvider>,
  )
}

describe('Scanner', () => {
  it('sends the message to the API and shows the verdict, reasons and highlights', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(SCAM_RESULT), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
    const user = userEvent.setup()
    renderApp()

    await user.type(screen.getByLabelText('Message to check'), MESSAGE)
    await user.click(screen.getByRole('button', { name: /check message/i }))

    await waitFor(() => expect(screen.getAllByText('High Risk Scam').length).toBeGreaterThan(0))
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/analyze$/), expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ message: MESSAGE })
    expect(screen.getAllByText('Promises a prize, lottery win or free money').length).toBeGreaterThan(0)
    expect(document.querySelector('mark.hl').textContent).toBe('Congratulations')
    expect(screen.getAllByText('16247').length).toBeGreaterThan(0)
  })

  it('saves the check to local history only', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(SCAM_RESULT), { status: 200 }))
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByLabelText('Message to check'), MESSAGE)
    await user.click(screen.getByRole('button', { name: /check message/i }))
    await waitFor(() => expect(JSON.parse(localStorage.getItem('sss-history-v1'))).toHaveLength(1))
    const history = screen.getAllByRole('complementary')[0]
    expect(within(history).getByText(MESSAGE)).toBeTruthy()
  })

  it('shows a friendly error when the API is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByLabelText('Message to check'), 'hello')
    await user.click(screen.getByRole('button', { name: /check message/i }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Could not check the message'))
  })

  it('asks the user to wait when the API is busy', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 429 }))
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByLabelText('Message to check'), 'hello')
    await user.click(screen.getByRole('button', { name: /check message/i }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('wait a moment'))
  })

  it('switches the whole interface to Bangla', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /switch the interface to bangla/i }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(STRINGS.bn.heroTitle)
    expect(document.documentElement.lang).toBe('bn')
  })

  it('toggles dark and light mode', async () => {
    document.documentElement.classList.add('dark')
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /switch to light mode/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('opens the safety tips page', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getAllByRole('link', { name: 'Safety tips' })[0])
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('How to spot an SMS scam')
    expect(window.location.pathname).toBe('/tips')
    window.history.pushState({}, '', '/')
  })
})

describe('helpers', () => {
  it('detects the language while typing', () => {
    expect(detectLanguage('আপনার একাউন্ট বন্ধ হয়ে যাবে')).toBe('bangla')
    expect(detectLanguage('Apnar account ta bondho hoye jabe, ekhoni call korun')).toBe('banglish')
    expect(detectLanguage('Your parcel has been shipped')).toBe('english')
    expect(detectLanguage('12345')).toBe(null)
  })

  it('builds a shareable warning summary', () => {
    const text = buildSummary(MESSAGE, SCAM_RESULT, 'en', STRINGS.en)
    expect(text).toContain('High Risk Scam (97%)')
    expect(text).toContain('Fake Prize / Lottery')
    expect(text).toContain('bKash 16247')
  })
})
