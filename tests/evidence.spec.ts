import { describe, expect, it } from 'vitest'
import {
  compileDetection,
  isTestCommand,
  isTestFilePath,
  mutationTargetPath,
  parseRawArguments,
  ptcSettle,
  shellCommand,
  testOutcome,
} from '../src/domain/evidence.ts'
import { legacyCodeDispatchRun, ptcDispatchRun, sessionEvent } from './helpers.ts'

function detection(overrides: Partial<Parameters<typeof compileDetection>[0]> = {}) {
  return compileDetection({
    testToolNames: ['bash', 'pwsh'],
    testCommandPatterns: ['(?:^|[;&|]\\s*)(?:(?:pnpm|npm|npx|yarn|bun)(?:\\s+(?:run|exec))?\\s+(?:test|vitest|jest|mocha)(?:\\s|$))'],
    guardTools: ['edit', 'write'],
    testFilePatterns: ['(^|[\\\\/])(tests?|__tests__|specs?)([\\\\/]|$)', '\\.(test|spec)\\.[A-Za-z0-9]+$'],
    ...overrides,
  })
}

describe('compileDetection', () => {
  it('rejects invalid regex patterns and empty name lists fail-loud', () => {
    expect(() => detection({ testCommandPatterns: ['(unclosed'] })).toThrow(/invalid regex/)
    expect(() => detection({ testToolNames: [] })).toThrow(/must not be empty/)
    expect(() => detection({ guardTools: [] })).toThrow(/must not be empty/)
    expect(() => detection({ guardTools: ['edit', 'edit'] })).toThrow(/duplicates/)
  })
})

describe('parseRawArguments', () => {
  it('parses JSON-string arguments and passes normalized objects through', () => {
    expect(parseRawArguments('{"command":"pnpm test"}')).toEqual({ command: 'pnpm test' })
    expect(parseRawArguments({ command: 'pnpm test' })).toEqual({ command: 'pnpm test' })
    expect(parseRawArguments('not json')).toBeUndefined()
    expect(parseRawArguments('42')).toBeUndefined()
    expect(parseRawArguments(undefined)).toBeUndefined()
  })
})

describe('shellCommand + isTestCommand', () => {
  it('extracts the command only from configured shell tools', () => {
    const args = { command: 'pnpm test' }
    expect(shellCommand('bash', args, detection())).toBe('pnpm test')
    expect(shellCommand('read', args, detection())).toBeUndefined()
    expect(shellCommand('bash', { command: '' }, detection())).toBeUndefined()
  })

  it('classifies test commands against the patterns', () => {
    const det = detection()
    expect(isTestCommand('pnpm test', det)).toBe(true)
    expect(isTestCommand('pnpm exec vitest run tests/vagueness.spec.ts', det)).toBe(true)
    expect(isTestCommand('npm run test -- --watch', det)).toBe(true)
    expect(isTestCommand('yarn vitest run', det)).toBe(true)
    expect(isTestCommand('echo hello', det)).toBe(false)
    expect(isTestCommand('pnpm build', det)).toBe(false)
    expect(isTestCommand('npm test || true', det)).toBe(false)
    expect(isTestCommand('npm test; echo done', det)).toBe(false)
    expect(isTestCommand('npm test &', det)).toBe(false)
    expect(isTestCommand('npm test && echo done', det)).toBe(true)
    expect(isTestCommand('cd app && npm test', det)).toBe(true)
    expect(isTestCommand('npm test 2>&1', det)).toBe(true)
    expect(isTestCommand('npm test > out.log 2>&1', det)).toBe(true)
    expect(isTestCommand('npm test | tail -5', det)).toBe(false)
    expect(isTestCommand('npm test | tail -5 || true', det)).toBe(false)
    expect(isTestCommand('set -o pipefail; npm test | tail -5', det)).toBe(true)
    expect(isTestCommand('set -euo pipefail && npm test | tail -5', det)).toBe(true)
    expect(isTestCommand('set -o pipefail; npm test | tail -5 || true', det)).toBe(false)
  })

  it('recognizes deno and uv test invocations when configured', () => {
    const det = detection({ testCommandPatterns: ['(?:^|[;&|]\\s*)(?:deno\\s+test|uv\\s+run\\s+pytest)(?:\\s|$)'] })
    expect(isTestCommand('deno test', det)).toBe(true)
    expect(isTestCommand('uv run pytest tests/', det)).toBe(true)
    expect(isTestCommand('deno fmt', det)).toBe(false)
  })
})

describe('mutationTargetPath + isTestFilePath', () => {
  it('reads file_path from configured mutation tools only', () => {
    const det = detection()
    expect(mutationTargetPath('edit', { file_path: 'src/app.ts' }, det)).toBe('src/app.ts')
    expect(mutationTargetPath('write', { file_path: 'x.ts' }, det)).toBe('x.ts')
    expect(mutationTargetPath('read', { file_path: 'x.ts' }, det)).toBeUndefined()
    expect(mutationTargetPath('edit', {}, det)).toBeUndefined()
  })

  it('falls back to the path key for custom guard tools', () => {
    const det = detection({ guardTools: ['edit', 'write', 'apply_patch'] })
    expect(mutationTargetPath('apply_patch', { path: 'src/lib.ts' }, det)).toBe('src/lib.ts')
    expect(mutationTargetPath('edit', { path: 'src/lib.ts' }, det)).toBe('src/lib.ts')
    // file_path wins over path when both are present.
    expect(mutationTargetPath('edit', { file_path: 'a.ts', path: 'b.ts' }, det)).toBe('a.ts')
    expect(mutationTargetPath('apply_patch', { hunks: [] }, det)).toBeUndefined()
  })

  it('identifies test files by directory and extension', () => {
    const det = detection()
    expect(isTestFilePath('tests/app.spec.ts', det)).toBe(true)
    expect(isTestFilePath('src/__tests__/app.ts', det)).toBe(true)
    expect(isTestFilePath('src/app.test.ts', det)).toBe(true)
    expect(isTestFilePath('src/app.ts', det)).toBe(false)
  })
})

describe('testOutcome', () => {
  it('classifies shell result markers', () => {
    expect(testOutcome('1 failed\n[exit code: 1]', false)).toBe('fail')
    expect(testOutcome('[exit code: 0]', false)).toBe('pass')
    expect(testOutcome('12 passed\n[exit code: 0]', false)).toBe('pass')
    expect(testOutcome('[timed out after 60000ms]', false)).toBe('fail')
    expect(testOutcome('[killed by signal: SIGTERM]', false)).toBe('fail')
  })

  it('anchors the exit marker to the final line, so a body pseudo-marker cannot overrule it', () => {
    // Plain success: the host appends nothing on exit 0.
    expect(testOutcome('plain success', false)).toBe('pass')
    expect(testOutcome('boom\n[exit code: 1]', false)).toBe('fail')
    // The test's own `[exit code: 0]` line is body text; the host's trailing
    // `[exit code: 1]` is the settled fact and wins.
    expect(testOutcome('assert\n[exit code: 0]\nmore\n[exit code: 1]', false)).toBe('fail')
    // Trailing whitespace is not marker text, and the last marker in the tail
    // line wins when several are glued together.
    expect(testOutcome('12 passed\n[exit code: 0]\n', false)).toBe('pass')
    expect(testOutcome('[exit code: 0] [exit code: 3]', false)).toBe('fail')
    // A marker with output after it is not the host's settled marker.
    expect(testOutcome('[exit code: 1]\n12 passed', false)).toBe('pass')
  })

  it('treats a human stop and a background promotion as undecidable, never green', () => {
    expect(testOutcome('partial output\n[stopped: user]', false)).toBeUndefined()
    expect(testOutcome('12 passed\n[stopped: user]', false)).toBeUndefined()
    // The host appends the signal that ended the process right after the stop
    // marker; the stop is the explanation, not a signal failure.
    expect(testOutcome('partial output\n[stopped: user]\n[killed by signal: SIGTERM]', false)).toBeUndefined()
    expect(testOutcome('partial\n[still running after 30000ms; moved to background job 3]', false)).toBeUndefined()
    expect(testOutcome('partial\n[promoted to background job 3]', false)).toBeUndefined()
  })

  it('treats a marker-less finished run as a pass (fixture contract)', () => {
    expect(testOutcome('12 passed', false)).toBe('pass')
    expect(testOutcome('', false)).toBe('pass')
  })

  it('returns undefined for non-evidence results', () => {
    expect(testOutcome('spawn ENOENT', true)).toBeUndefined()
    expect(testOutcome('[sandbox: file access denied under read-only mode]', false)).toBeUndefined()
    expect(testOutcome('started background job job-1', false)).toBeUndefined()
  })
})

describe('ptcSettle', () => {
  it('normalizes the current tool/ptc-dispatch label', () => {
    const settle = ptcSettle(ptcDispatchRun('pnpm test', '[exit code: 1]'))
    expect(settle).toEqual({
      name: 'bash',
      arguments: { command: 'pnpm test' },
      isError: false,
      content: [{ type: 'text', text: '[exit code: 1]' }],
    })
  })

  it('normalizes the predecessor tool/code-dispatch label to the same payload', () => {
    expect(ptcSettle(legacyCodeDispatchRun('pnpm test', '[exit code: 1]')))
      .toEqual(ptcSettle(ptcDispatchRun('pnpm test', '[exit code: 1]')))
  })

  it('ignores every other event and a predecessor payload without a name', () => {
    expect(ptcSettle(sessionEvent('tool/call', { name: 'bash' }))).toBeUndefined()
    expect(ptcSettle(sessionEvent('tool/result', { message: { source: { kind: 'tool', callId: 'c' } } }))).toBeUndefined()
    expect(ptcSettle(sessionEvent('tool/code-dispatch', { arguments: {} }))).toBeUndefined()
  })

  it('defaults missing optional predecessor fields safely', () => {
    const settle = ptcSettle(sessionEvent('tool/code-dispatch', { name: 'bash', arguments: { command: 'pnpm test' } }))
    expect(settle).toEqual({ name: 'bash', arguments: { command: 'pnpm test' }, isError: false, content: [] })
  })
})
