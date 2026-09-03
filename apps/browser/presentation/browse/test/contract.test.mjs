import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'bun:test';
import { deriveBrowseVerdict } from '../verdict.mjs';

const contractPath = join(
  dirname(dirname(fileURLToPath(import.meta.url))),
  'contract.json',
);

const expectedContract = {
  schema: 'dunton-browser-browse-contract/v1',
  stories: ['US-03', 'US-04', 'US-05'],
  resultVocabulary: ['satisfied', 'partial', 'pending-human', 'not-provable', 'failed'],
  subjects: ['helium-reference', 'dunton'],
  samples: [
    'fresh-launch',
    'address-entry',
    'back',
    'forward',
    'reload',
    'tab-open',
    'tab-switch',
    'tab-close',
    'download',
    'downloads',
    'extensions',
    'settings',
  ],
  nativeControls: [
    'address-entry',
    'back',
    'forward',
    'reload',
    'tab-open',
    'tab-switch',
    'tab-close',
    'download',
    'downloads',
    'extensions',
    'settings',
  ],
  forbiddenSurfaceMarkers: ['agent rail', 'chat composer', 'workbench', 'assist', 'agent dashboard'],
  forbiddenProcessMarkers: ['dunton-runtime', 'agent-gateway', 'opencode', 'model-worker'],
  forbiddenIpcMarkers: ['dunton-runtime', 'agent-gateway', 'browser-lease'],
  forbiddenNetworkHosts: [
    'api.openai.com',
    'api.anthropic.com',
    'generativelanguage.googleapis.com',
    'openrouter.ai',
    'localhost:11434',
  ],
  window: {
    x: 80,
    y: 80,
    width: 1280,
    height: 900,
    maximumAllocationRegressionCssPixels: 0,
  },
};

describe('Browse conformance contract', () => {
  test('defines the exact closed contract and ordered vocabulary', async () => {
    const parsedContract = JSON.parse(await readFile(contractPath, 'utf8'));

    expect(parsedContract).toEqual(expectedContract);
  });

  test('keeps US-04 not-provable when no authoritative observers are present', () => {
    expect(deriveBrowseVerdict('US-04', {})).toBe('not-provable');
  });

  test('satisfies US-04 only when all authoritative observers are true', () => {
    expect(
      deriveBrowseVerdict('US-04', {
        runtime: true,
        agentGateway: true,
        browserLease: true,
      }),
    ).toBe('satisfied');
  });

  test.each(['runtime', 'agentGateway', 'browserLease'])(
    'keeps US-04 from satisfied when %s is absent', (missingObserver) => {
      const observations = {
        runtime: true,
        agentGateway: true,
        browserLease: true,
      };
      delete observations[missingObserver];

      expect(deriveBrowseVerdict('US-04', observations)).toBe('partial');
    },
  );

  test('keeps US-05 not-provable when no surface observations are present', () => {
    expect(deriveBrowseVerdict('US-05', {})).toBe('not-provable');
  });

  test('satisfies US-05 only when all required surface observations are true', () => {
    expect(
      deriveBrowseVerdict('US-05', { browse: true, assist: true, workbench: true }),
    ).toBe('satisfied');
  });

  test.each(['browse', 'assist', 'workbench'])(
    'keeps US-05 from satisfied when %s is absent', (missingObservation) => {
      const observations = { browse: true, assist: true, workbench: true };
      delete observations[missingObservation];

      expect(deriveBrowseVerdict('US-05', observations)).toBe('partial');
    },
  );

  test('does not count inherited US-04 observers', () => {
    Object.assign(Object.prototype, {
      runtime: true,
      agentGateway: true,
      browserLease: true,
    });
    try {
      expect(deriveBrowseVerdict('US-04', {})).toBe('not-provable');
    } finally {
      delete Object.prototype.runtime;
      delete Object.prototype.agentGateway;
      delete Object.prototype.browserLease;
    }
  });

  test('does not count inherited US-05 observations', () => {
    Object.assign(Object.prototype, { browse: true, assist: true, workbench: true });
    try {
      expect(deriveBrowseVerdict('US-05', {})).toBe('not-provable');
    } finally {
      delete Object.prototype.browse;
      delete Object.prototype.assist;
      delete Object.prototype.workbench;
    }
  });

  test.each([
    { label: 'Date', value: new Date() },
    { label: 'RegExp', value: /observations/ },
    { label: 'Map', value: new Map() },
    { label: 'Set', value: new Set() },
    {
      label: 'class instance',
      value: new (class Observations {})(),
    },
  ])('rejects a $label as non-plain observations', ({ value }) => {
    expect(() => deriveBrowseVerdict('US-04', value)).toThrow(
      'observations must be a plain record',
    );
  });

  test.each([
    { label: 'null', value: null },
    { label: 'undefined', value: undefined },
    { label: 'array', value: [] },
    { label: 'string', value: 'observations' },
    { label: 'number', value: 42 },
  ])('rejects non-plain observations with a stable error ($label)', ({ value }) => {
      expect(() => deriveBrowseVerdict('US-04', value)).toThrow(
        'observations must be a plain record',
      );
    });

  test('rejects non-boolean observation values with a stable error', () => {
    expect(() =>
      deriveBrowseVerdict('US-04', {
        runtime: 'yes',
        agentGateway: true,
        browserLease: true,
      }),
    ).toThrow('observation values must be booleans');
  });
});
