import { describe, expect, it } from 'vitest'
import {
  firstMatchingRule,
  needsSenderTitle,
  ruleMatches,
  senderOffer,
  senderOfferKey,
  senderPlace,
  type LearnedMove,
  type LinkRule,
  type LinkSenderClue
} from './link-rules'

const SLACK = 'com.tinyspeck.slackmacgap'
const MAIL = 'com.apple.mail'
const url = 'https://docs.example.com/page'

function slack(title: string | null): LinkSenderClue {
  return { app: SLACK, name: 'Slack', title }
}

function rule(id: string, match: LinkRule['match'], enabled = true): LinkRule {
  return { id, enabled, match, target: { kind: 'space', spaceId: id }, source: 'manual' }
}

describe('sender rules', () => {
  const fromSlack = { kind: 'sender-app', app: SLACK, name: 'Slack' } as const
  const payments = { kind: 'sender-title', app: SLACK, name: 'Slack', value: 'Payments' } as const

  it('matches the app a link came from', () => {
    expect(ruleMatches(fromSlack, url, slack(null))).toBe(true)
    expect(ruleMatches(fromSlack, url, { app: MAIL, name: 'Mail', title: null })).toBe(false)
    expect(ruleMatches(fromSlack, url, null)).toBe(false)
  })

  it('matches the window title of that app, ignoring case', () => {
    expect(ruleMatches(payments, url, slack('payments (Channel) - Acme - Slack'))).toBe(true)
    expect(ruleMatches(payments, url, slack('general (Channel) - Acme - Slack'))).toBe(false)
    expect(ruleMatches(payments, url, slack(null))).toBe(false)
    expect(ruleMatches(payments, url, { app: MAIL, name: 'Mail', title: 'Payments' })).toBe(false)
  })

  it('keeps rule order with address rules', () => {
    const rules = [rule('a', payments), rule('b', { kind: 'site', value: 'example.com' })]
    expect(firstMatchingRule(rules, url, slack('payments - Acme - Slack'))?.id).toBe('a')
    expect(firstMatchingRule(rules, url, null)?.id).toBe('b')
  })

  it('waits for a title only when an enabled rule reads that app', () => {
    expect(needsSenderTitle([rule('a', payments)], SLACK)).toBe(true)
    expect(needsSenderTitle([rule('a', payments, false)], SLACK)).toBe(false)
    expect(needsSenderTitle([rule('a', fromSlack)], SLACK)).toBe(false)
    expect(needsSenderTitle([rule('a', payments)], MAIL)).toBe(false)
  })
})

describe('senderPlace', () => {
  it('takes the first part of the title, without the app name or counts', () => {
    expect(senderPlace('payments (Channel) - Acme - Slack', 'Slack')).toBe('payments (Channel)')
    expect(senderPlace('Slack | (3) payments | Acme', 'Slack')).toBe('payments')
    expect(senderPlace('Invoice for March — Mail', 'Mail')).toBe('Invoice for March')
  })

  it('gives null without a title or when only the app name is left', () => {
    expect(senderPlace(null, 'Slack')).toBeNull()
    expect(senderPlace('Slack', 'Slack')).toBeNull()
  })
})

describe('senderOffer', () => {
  const fromPayments = (site: string, at: number): LearnedMove => ({
    site,
    spaceId: 'acme',
    at,
    sender: { app: SLACK, name: 'Slack', place: 'payments' }
  })

  it('offers the channel after two links from it went to the same space', () => {
    const first = fromPayments('docs.example.com', 1)
    const second = fromPayments('linear.app/acme', 2)
    const args = { rules: [], declined: [] }
    expect(senderOffer({ ...args, moves: [first], move: first })).toBeNull()
    expect(senderOffer({ ...args, moves: [first, second], move: second })).toEqual({
      app: SLACK,
      name: 'Slack',
      place: 'payments',
      key: senderOfferKey(SLACK, 'payments', 'acme')
    })
  })

  it('stays quiet after No, or when a rule covers the channel', () => {
    const moves = [fromPayments('a.com', 1), fromPayments('b.com', 2)]
    const move = moves[1]
    expect(
      senderOffer({
        moves,
        move,
        rules: [],
        declined: [senderOfferKey(SLACK, 'payments', 'acme')]
      })
    ).toBeNull()
    expect(
      senderOffer({
        moves,
        move,
        declined: [],
        rules: [rule('r', { kind: 'sender-title', app: SLACK, name: 'Slack', value: 'Payments' })]
      })
    ).toBeNull()
  })

  it('offers the whole app without a title only after three moves, all to one space', () => {
    const fromMail = (spaceId: string, at: number): LearnedMove => ({
      site: `s${at}.com`,
      spaceId,
      at,
      sender: { app: MAIL, name: 'Mail', place: null }
    })
    const two = [fromMail('acme', 1), fromMail('acme', 2)]
    const three = [...two, fromMail('acme', 3)]
    const args = { rules: [], declined: [] }
    expect(senderOffer({ ...args, moves: two, move: two[1] })).toBeNull()
    expect(senderOffer({ ...args, moves: three, move: three[2] })?.place).toBeNull()
    const mixed = [fromMail('home', 0), ...three]
    expect(senderOffer({ ...args, moves: mixed, move: three[2] })).toBeNull()
  })

  it('gives nothing for a move with no sender', () => {
    const move = { site: 'a.com', spaceId: 'acme', at: 1 }
    expect(senderOffer({ moves: [move, move], move, rules: [], declined: [] })).toBeNull()
  })
})
