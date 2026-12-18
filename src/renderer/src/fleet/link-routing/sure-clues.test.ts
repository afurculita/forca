import { describe, expect, it } from 'vitest'
import {
  branchSlug,
  isSignInReturn,
  previewIsBranch,
  previewName,
  siteOfHost,
  taskKey
} from './sure-clues'

describe('previewName', () => {
  it('reads the branch or pull request from Vercel, Netlify and Cloudflare Pages', () => {
    expect(previewName('https://shop-git-fix-login-acme.vercel.app/cart')).toEqual({
      kind: 'branch',
      text: 'fix-login-acme',
      match: 'prefix'
    })
    expect(previewName('https://deploy-preview-42--shop.netlify.app/')).toEqual({
      kind: 'pr',
      number: 42
    })
    expect(previewName('https://fix-login--shop.netlify.app/')).toEqual({
      kind: 'branch',
      text: 'fix-login',
      match: 'exact'
    })
    expect(previewName('https://fix-login.shop.pages.dev/')).toEqual({
      kind: 'branch',
      text: 'fix-login',
      match: 'exact'
    })
  })

  it('ignores production and other sites', () => {
    expect(previewName('https://shop.vercel.app/')).toBeNull()
    expect(previewName('https://shop.netlify.app/')).toBeNull()
    expect(previewName('https://shop.pages.dev/')).toBeNull()
    expect(previewName('https://example.com/')).toBeNull()
  })
})

describe('previewIsBranch', () => {
  it('matches the branch as the host writes it', () => {
    const vercel = previewName('https://shop-git-feat-login-page-acme.vercel.app/')
    const netlify = previewName('https://feat-login-page--shop.netlify.app/')
    if (!vercel || !netlify) {
      throw new Error('expected preview names')
    }
    expect(branchSlug('feat/Login_page')).toBe('feat-login-page')
    expect(previewIsBranch(vercel, 'feat/login-page')).toBe(true)
    expect(previewIsBranch(netlify, 'feat/login-page')).toBe(true)
    expect(previewIsBranch(netlify, 'feat/login')).toBe(false)
    expect(previewIsBranch(vercel, 'main')).toBe(false)
  })
})

describe('taskKey', () => {
  it('gives the same key however the tracker writes the address', () => {
    expect(taskKey('https://app.asana.com/0/111111/2222222/f')).toBe('asana:2222222')
    expect(taskKey('https://app.asana.com/1/9/project/111111/task/2222222?focus=true')).toBe(
      'asana:2222222'
    )
    expect(taskKey('https://linear.app/acme/issue/eng-12/fix-login')).toBe('linear:ENG-12')
    expect(taskKey('https://acme.atlassian.net/browse/PAY-7')).toBe('acme.atlassian.net:PAY-7')
    expect(taskKey('https://tasks.example.com/t/9/')).toBe('url:tasks.example.com/t/9')
  })
})

describe('isSignInReturn', () => {
  it('knows OAuth callbacks and magic links', () => {
    expect(isSignInReturn('https://app.acme.com/auth/callback?code=x&state=y')).toBe(true)
    expect(isSignInReturn('https://app.acme.com/api/auth/callback/github')).toBe(true)
    expect(isSignInReturn('https://acme.com/login/magic-link?token=abc')).toBe(true)
    expect(isSignInReturn('https://acme.com/verify?token=abc')).toBe(true)
  })

  it('leaves ordinary pages alone', () => {
    expect(isSignInReturn('https://acme.com/login')).toBe(false)
    expect(isSignInReturn('https://acme.com/blog/how-we-auth')).toBe(false)
    expect(isSignInReturn('https://acme.com/search?code=js')).toBe(false)
  })
})

describe('siteOfHost', () => {
  it('treats subdomains as one site', () => {
    expect(siteOfHost('app.acme.com')).toBe('acme.com')
    expect(siteOfHost('www.acme.co.uk')).toBe('acme.co.uk')
    expect(siteOfHost('login.app.acme.co.uk')).toBe('acme.co.uk')
  })
})
