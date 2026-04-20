import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkEmailDomain } from '../templates/src/lib/email-domain.ts'

test('checkEmailDomain: no restriction → all emails allowed', () => {
  assert.equal(checkEmailDomain('anyone@gmail.com', null), true)
  assert.equal(checkEmailDomain('anyone@gmail.com', ''), true)
  assert.equal(checkEmailDomain(null, null), true)
})

test('checkEmailDomain: restriction set → empty/null email rejected', () => {
  assert.equal(checkEmailDomain(null, 'cars24.com'), false)
  assert.equal(checkEmailDomain(undefined, 'cars24.com'), false)
  assert.equal(checkEmailDomain('', 'cars24.com'), false)
})

test('checkEmailDomain: matches allowed domain', () => {
  assert.equal(checkEmailDomain('alice@cars24.com', 'cars24.com'), true)
  assert.equal(checkEmailDomain('bob.smith@cars24.com', 'cars24.com'), true)
})

test('checkEmailDomain: rejects other domains', () => {
  assert.equal(checkEmailDomain('alice@gmail.com', 'cars24.com'), false)
  assert.equal(checkEmailDomain('alice@cars24.org', 'cars24.com'), false)
  assert.equal(checkEmailDomain('alice@notcars24.com', 'cars24.com'), false)
})

test('checkEmailDomain: case-insensitive', () => {
  assert.equal(checkEmailDomain('Alice@CARS24.COM', 'cars24.com'), true)
  assert.equal(checkEmailDomain('alice@cars24.com', 'CARS24.COM'), true)
  assert.equal(checkEmailDomain('ALICE@cars24.com', 'cars24.com'), true)
})

test('checkEmailDomain: subdomain attack rejected', () => {
  // foo.cars24.com is NOT cars24.com — must reject.
  assert.equal(checkEmailDomain('alice@foo.cars24.com', 'cars24.com'), false)
})

test('checkEmailDomain: lookalike domain attack rejected', () => {
  // The allowed domain must match the literal end with @-prefix; a domain
  // ending in but not equal to "@cars24.com" must not slip through.
  assert.equal(checkEmailDomain('alice@evil-cars24.com', 'cars24.com'), false)
  assert.equal(checkEmailDomain('alicecars24.com', 'cars24.com'), false)
})
