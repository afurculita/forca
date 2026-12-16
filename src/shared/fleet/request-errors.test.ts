import { describe, expect, it } from 'vitest'
import {
  explainRequestError,
  explainRequestErrors,
  requestErrorEnglish,
  shortTarget
} from './request-errors'

const PAGE = 'http://localhost:3000/'

function english(message: string, source = PAGE): string {
  const note = explainRequestError(message, source)
  if (!note) {
    return ''
  }
  const { problem, fix } = requestErrorEnglish(note)
  return `${problem} ${fix}`
}

describe('explainRequestError: CORS', () => {
  it('names the API and the origin to allow', () => {
    expect(
      english(
        "Access to fetch at 'http://localhost:8080/api/cart' from origin 'http://localhost:3000' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource. If an opaque response serves your needs, set the request's mode to 'no-cors' to fetch the resource with CORS disabled."
      )
    ).toBe(
      "The API at :8080 does not allow this page's origin. Add http://localhost:3000 to its CORS allow list, or call it through the dev server's proxy."
    )
  })

  it('says which origin the server allows instead', () => {
    expect(
      english(
        "Access to XMLHttpRequest at 'http://127.0.0.1:8080/api' from origin 'http://localhost:5173' has been blocked by CORS policy: The 'Access-Control-Allow-Origin' header has a value 'http://localhost:3000' that is not equal to the supplied origin."
      )
    ).toBe(
      "The API at :8080 allows http://localhost:3000, not this page's origin. Add http://localhost:5173 to its CORS allow list."
    )
  })

  it('reads preflight, header, method, credentials and private network causes', () => {
    const at =
      "Access to fetch at 'https://api.example.com/v1' from origin 'http://localhost:3000' has been blocked by CORS policy: "
    const reason = (why: string) => explainRequestError(at + why, PAGE)?.reason
    expect(
      reason(
        "Response to preflight request doesn't pass access control check: It does not have HTTP ok status."
      )
    ).toBe('corsPreflightStatus')
    expect(
      reason(
        'Request header field x-api-key is not allowed by Access-Control-Allow-Headers in preflight response.'
      )
    ).toBe('corsHeader')
    expect(
      reason('Method PATCH is not allowed by Access-Control-Allow-Methods in preflight response.')
    ).toBe('corsMethod')
    expect(
      reason(
        "Response to preflight request doesn't pass access control check: The value of the 'Access-Control-Allow-Origin' header in the response must not be the wildcard '*' when the request's credentials mode is 'include'."
      )
    ).toBe('corsWildcardCredentials')
    expect(
      reason(
        "The value of the 'Access-Control-Allow-Credentials' header in the response is '' which must be 'true' when the request's credentials mode is 'include'."
      )
    ).toBe('corsCredentials')
    expect(
      reason('Permission was denied for this request to access the `loopback` address space.')
    ).toBe('corsPrivateNetwork')
    expect(reason('Something new.')).toBe('corsOther')
    expect(english(`${at}Method PATCH is not allowed by Access-Control-Allow-Methods.`)).toContain(
      'The API at api.example.com does not allow PATCH requests'
    )
  })
})

describe('explainRequestError: other blocks', () => {
  it('mixed content', () => {
    expect(
      english(
        "Mixed Content: The page at 'https://shop.forca.localhost/' was loaded over HTTPS, but requested an insecure XMLHttpRequest endpoint 'http://localhost:8080/api'. This request has been blocked; the content must be served over HTTPS."
      )
    ).toBe(
      'This https page asked for http://localhost:8080/api over plain http, and the browser blocked it. Load it over https, or use an address without http:// so it follows the page.'
    )
  })

  it('Content Security Policy', () => {
    expect(
      english(
        `Refused to connect to 'http://localhost:8080/api' because it violates the following Content Security Policy directive: "connect-src 'self'".`
      )
    ).toBe(
      "The page's Content Security Policy blocked :8080 (connect-src). Add :8080 to connect-src in the page's Content-Security-Policy."
    )
    expect(
      explainRequestError(
        `Refused to execute inline script because it violates the following Content Security Policy directive: "script-src 'self'". Either the 'unsafe-inline' keyword…`,
        PAGE
      )?.vars.target
    ).toBe('inline script')
  })

  it('blocked cookies', () => {
    expect(
      explainRequestError(
        'This Set-Cookie was blocked because it had the "Secure" attribute but was not received over a secure connection.',
        PAGE
      )?.reason
    ).toBe('cookieSecure')
    expect(
      explainRequestError(
        'Cookie "sid" has been rejected because it is in a cross-site context and its "SameSite" is "Lax" or "Strict".',
        PAGE
      )?.reason
    ).toBe('cookieSameSite')
  })

  it('leaves other errors alone', () => {
    expect(explainRequestError('TypeError: x is undefined', PAGE)).toBeNull()
    expect(explainRequestError('Failed to load resource: net::ERR_FAILED', PAGE)).toBeNull()
  })
})

describe('explainRequestErrors', () => {
  it('keeps one note per cause', () => {
    const cors = {
      text: "Access to fetch at 'http://localhost:8080/a' from origin 'http://localhost:3000' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.",
      source: PAGE
    }
    const other = { text: 'boom', source: PAGE }
    expect(
      explainRequestErrors([cors, other, cors, { ...cors, text: cors.text.replace('/a', '/b') }])
    ).toHaveLength(1)
  })
})

describe('shortTarget', () => {
  it('shortens addresses on the page host to the port', () => {
    expect(shortTarget('http://localhost:8080/x', PAGE)).toBe(':8080')
    expect(shortTarget('http://127.0.0.1:8080/x', PAGE)).toBe(':8080')
    expect(shortTarget('https://api.example.com/x', PAGE)).toBe('api.example.com')
    expect(shortTarget('not a url', PAGE)).toBe('not a url')
  })
})
