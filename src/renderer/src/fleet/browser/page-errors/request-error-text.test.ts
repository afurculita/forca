import { describe, expect, it } from 'vitest'
import {
  REQUEST_ERROR_COPY,
  requestErrorEnglish,
  type RequestErrorReason
} from '../../../../../shared/fleet/request-errors'
import { requestErrorText } from './request-error-text'

function isReason(value: string): value is RequestErrorReason {
  return value in REQUEST_ERROR_COPY
}

/** Fills `{{name}}` from the vars, like i18next does with the English default. */
function fakeTranslate(_key: string, fallback: string, options?: object): string {
  const vars = new Map(Object.entries(options ?? {}))
  return fallback.replace(/\{\{(\w+)\}\}/g, (_whole, name: string) => String(vars.get(name)))
}

describe('requestErrorText', () => {
  it('has the same English as the agent prompt for every cause', () => {
    const vars = {
      target: ':8080',
      origin: 'http://localhost:3000',
      allowed: 'http://localhost:5173',
      header: 'x-api-key',
      method: 'PATCH',
      directive: 'connect-src'
    }
    const reasons = Object.keys(REQUEST_ERROR_COPY).filter(isReason)
    expect(reasons.length).toBeGreaterThan(10)
    for (const reason of reasons) {
      const note: Parameters<typeof requestErrorEnglish>[0] = { kind: 'cors', reason, vars }
      expect(requestErrorText(fakeTranslate, note)).toEqual(requestErrorEnglish(note))
    }
  })
})
