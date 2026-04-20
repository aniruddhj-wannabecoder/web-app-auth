import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeRelativePath } from '../templates/src/lib/safe-redirect.ts'

test('safeRelativePath: returns fallback for missing values', () => {
  assert.equal(safeRelativePath(null), '/')
  assert.equal(safeRelativePath(undefined), '/')
  assert.equal(safeRelativePath(''), '/')
})

test('safeRelativePath: rejects absolute URLs (open-redirect attack)', () => {
  assert.equal(safeRelativePath('http://evil.com'), '/')
  assert.equal(safeRelativePath('https://evil.com/foo'), '/')
})

test('safeRelativePath: rejects protocol-relative URLs', () => {
  assert.equal(safeRelativePath('//evil.com'), '/')
  assert.equal(safeRelativePath('//evil.com/path'), '/')
})

test('safeRelativePath: rejects backslash escape attempts', () => {
  assert.equal(safeRelativePath('/\\evil.com'), '/')
  assert.equal(safeRelativePath('/\\\\evil.com'), '/')
})

test('safeRelativePath: rejects non-slash paths', () => {
  assert.equal(safeRelativePath('foo'), '/')
  assert.equal(safeRelativePath('about'), '/')
  assert.equal(safeRelativePath('javascript:alert(1)'), '/')
})

test('safeRelativePath: accepts safe relative paths', () => {
  assert.equal(safeRelativePath('/'), '/')
  assert.equal(safeRelativePath('/dashboard'), '/dashboard')
  assert.equal(safeRelativePath('/users/123/posts'), '/users/123/posts')
  assert.equal(safeRelativePath('/path?q=1&r=2'), '/path?q=1&r=2')
  assert.equal(safeRelativePath('/path#hash'), '/path#hash')
})

test('safeRelativePath: respects custom fallback', () => {
  assert.equal(safeRelativePath(null, '/home'), '/home')
  assert.equal(safeRelativePath('//evil.com', '/home'), '/home')
  assert.equal(safeRelativePath('/safe', '/home'), '/safe')
})
