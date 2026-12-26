import type { CSSProperties } from 'react';

import type { KeyLight } from '../../../client/types';
import { toColorProperty } from '../../../utils';
import { LIGHT_CLASSES, PEER_COLOR_PROPERTY } from './constants';

/** Parameters of {@link getKeyLight}. */
interface GetKeyLightParams {
  /** The lit keys, by their identifiers. */
  lights: Readonly<Partial<Record<string, KeyLight>>>;
  /** Identifier of the key in the page. A key without one is never lit. */
  keyId?: string;
}

/** Parameters of {@link getLitClassName}. */
interface GetLitClassNameParams {
  /** Classes of the key, which give its state. None by default. */
  className?: string;
  /** What the key is lit with. A key that is out by default. */
  light?: KeyLight;
}

/**
 * Finds what a key is lit with.
 *
 * @returns Its light, or `undefined` for a key that is out or that has no identifier.
 */
export const getKeyLight = ({ lights, keyId }: GetKeyLightParams): KeyLight | undefined =>
  keyId === undefined ? undefined : lights[keyId];

/**
 * Adds the class of its light to those of a key, whose state it keeps.
 *
 * @returns The classes, separated by spaces.
 * @example getLitClassName({ className: 'e-key', light: { type: 'refused' } }) // 'e-key is-refused'
 */
export const getLitClassName = ({ className = '', light }: GetLitClassNameParams): string =>
  light ? `${className} ${LIGHT_CLASSES[light.type]}`.trim() : className;

/**
 * Gives the style of a lit key: the color of the participant who pressed it, as the CSS variable
 * that its glow reads.
 *
 * @param light - What the key is lit with, if it is.
 * @returns The style, or `undefined` for a key that is out or that the session refused.
 * @example getLightStyle({ type: 'peer', color: 'peer-2', initial: null }) // { '--peer': 'var(--peer-2)' }
 */
export const getLightStyle = (light?: KeyLight): CSSProperties | undefined =>
  light?.type === 'peer'
    ? ({ [PEER_COLOR_PROPERTY]: `var(${toColorProperty(light.color)})` } as CSSProperties)
    : undefined;
