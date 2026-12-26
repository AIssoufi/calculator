import { describe, expect, it } from 'vitest';

import { ENGLISH_TRANSLATIONS } from '../../../../app/english';
import { setLanguage } from '../../../language/language';
import { describeSyncPill } from './utils';

describe('describeSyncPill', () => {
  it('gives the pills of the design system', () => {
    expect(describeSyncPill({ status: 'synced' })).toEqual({
      className: 'e-pill e-pill--live',
      text: 'Synchronisé'
    });
    expect(describeSyncPill({ status: 'syncing', pendingCount: 2 })).toEqual({
      className: 'e-pill e-pill--sync',
      text: 'Synchronisation…'
    });
    expect(describeSyncPill({ status: 'offline', pendingCount: 3 })).toEqual({
      className: 'e-pill e-pill--offline',
      text: 'Hors ligne · 3 en attente'
    });
  });

  it('says offline alone while nothing waits, or for a bad count', () => {
    expect(describeSyncPill({ status: 'offline' })?.text).toBe('Hors ligne');
    expect(describeSyncPill({ status: 'offline', pendingCount: 0 })?.text).toBe('Hors ligne');
    expect(describeSyncPill({ status: 'offline', pendingCount: -1 })?.text).toBe('Hors ligne');
    expect(describeSyncPill({ status: 'offline', pendingCount: Number.NaN })?.text).toBe(
      'Hors ligne'
    );
    expect(describeSyncPill({ status: 'offline', pendingCount: 1.5 })?.text).toBe(
      'Hors ligne · 1 en attente'
    );
  });

  it('gives no pill for a sync that failed, or without a state', () => {
    expect(describeSyncPill({ status: 'failed' })).toBeNull();
    expect(describeSyncPill({})).toBeNull();
  });
});

describe('describeSyncPill in English', () => {
  beforeEach(() => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
  });

  it('gives the pills of the design system', () => {
    expect(describeSyncPill({ status: 'synced' })).toEqual({
      className: 'e-pill e-pill--live',
      text: 'Synced'
    });
    expect(describeSyncPill({ status: 'syncing', pendingCount: 2 })).toEqual({
      className: 'e-pill e-pill--sync',
      text: 'Syncing…'
    });
    expect(describeSyncPill({ status: 'offline', pendingCount: 3 })).toEqual({
      className: 'e-pill e-pill--offline',
      text: 'Offline · 3 pending'
    });
  });

  it('says offline alone while nothing waits, or for a bad count', () => {
    expect(describeSyncPill({ status: 'offline', pendingCount: 0 })?.text).toBe('Offline');
    expect(describeSyncPill({ status: 'offline', pendingCount: -1 })?.text).toBe('Offline');
    expect(describeSyncPill({ status: 'offline', pendingCount: Number.NaN })?.text).toBe('Offline');
  });
});
