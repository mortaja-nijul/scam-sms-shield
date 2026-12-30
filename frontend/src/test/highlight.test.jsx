import { describe, expect, it } from 'vitest'
import { codePointIndex } from '../components/HighlightedMessage'

describe('codePointIndex', () => {
  it('maps API positions past an emoji to the right place', () => {
    const text = 'Viral hoise!! 😱 link: cutt.ly/abc'
    const at = codePointIndex(text)
    // Python counts the emoji as one character, one less than JavaScript.
    const start = Array.from(text.slice(0, text.indexOf('cutt.ly'))).length
    expect(start).toBe(text.indexOf('cutt.ly') - 1)
    expect(text.slice(at(start), at(start + 11))).toBe('cutt.ly/abc')
  })

  it('leaves plain text unchanged', () => {
    const at = codePointIndex('Share the OTP')
    expect(at(6)).toBe(6)
  })
})
