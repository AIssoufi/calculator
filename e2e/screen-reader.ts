import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { AXE_TAGS } from './constants';

// What a screen reader needs from a page: the rules of axe, then what the accessibility tree of
// Chromium says of the controls and of the messages. A test reads them on the page as it shows now.

/** The role of the page itself in the accessibility tree, which takes the focus but is no control. */
const PAGE_ROLE = 'RootWebArea';

/** The role of a text in the accessibility tree. */
const TEXT_ROLE = 'StaticText';

/** The roles that tell nothing of an element, such as the one of a `div`. */
const MEANINGLESS_ROLES = ['', 'generic', 'none'];

/** An element that takes the focus, as the accessibility tree gives it to a screen reader. */
interface Control {
  /** What it is, such as `button`, or `generic` for an element that does not say it. */
  role: string;
  /** What a screen reader calls it, empty when nothing names it. */
  name: string;
}

/**
 * Runs axe on the page.
 *
 * @param page - Page of the test, as it shows now.
 * @returns Each rule broken, with its impact and the selectors of its elements.
 */
export const readViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

  return violations.map(
    ({ id, impact, nodes }) =>
      `${id} (${impact ?? 'unknown impact'}): ${nodes.map(node => node.target.join(' ')).join(', ')}`
  );
};

/**
 * Reads the accessibility tree that Chromium gives to a screen reader. What an open modal covers is
 * not in it.
 *
 * @param page - Page of the test, as it shows now.
 * @returns The nodes of the tree, each with the identifiers of its children.
 */
const readAccessibilityTree = async (page: Page) => {
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send('Accessibility.getFullAXTree');

  await client.detach();

  return nodes;
};

/** A node of the accessibility tree of Chromium. */
type AccessibilityNode = Awaited<ReturnType<typeof readAccessibilityTree>>[number];

/** Parameters of {@link hasProperty}. */
interface HasPropertyParams {
  /** The node to look at. */
  node: AccessibilityNode;
  /** The property: `focusable`, or `live` for a region whose changes are announced. */
  name: 'focusable' | 'live';
}

/**
 * Tells whether a node of the accessibility tree has a property that is on.
 *
 * @param params - The node and the property.
 * @returns Whether it is on: a live region that is `off` announces nothing.
 */
const hasProperty = ({ node, name }: HasPropertyParams): boolean => {
  const value: unknown = node.properties?.find(property => property.name === name)?.value.value;

  return Boolean(value) && value !== 'off';
};

/**
 * Reads the controls of the page: every element that takes the focus.
 *
 * @param page - Page of the test, as it shows now.
 * @returns The role and the name of each one.
 */
export const readControls = async (page: Page): Promise<Control[]> => {
  const nodes = await readAccessibilityTree(page);

  return nodes
    .filter(node => !node.ignored && hasProperty({ node, name: 'focusable' }))
    .map(({ role, name }) => ({ role: String(role?.value ?? ''), name: String(name?.value ?? '') }))
    .filter(({ role }) => role !== PAGE_ROLE);
};

/**
 * Tells whether a screen reader could not say what a control is, or what it is called.
 *
 * @param control - The control.
 * @returns Whether its role or its name is missing.
 */
export const lacksRoleOrName = ({ role, name }: Control): boolean =>
  MEANINGLESS_ROLES.includes(role) || name.trim() === '';

/**
 * Reads the live regions of the page, whose new text a screen reader announces by itself.
 *
 * @param page - Page of the test, as it shows now.
 * @returns The text of each region, empty for one that waits for its first message.
 */
export const readAnnouncements = async (page: Page): Promise<string[]> => {
  const nodes = await readAccessibilityTree(page);
  const nodesById = new Map(nodes.map(node => [node.nodeId, node]));

  const readText = (node: AccessibilityNode): string => {
    if (node.role?.value === TEXT_ROLE) {
      return String(node.name?.value ?? '');
    }

    return (node.childIds ?? [])
      .map(id => nodesById.get(id))
      .map(child => (child ? readText(child) : ''))
      .join('');
  };

  return nodes
    .filter(node => !node.ignored && hasProperty({ node, name: 'live' }))
    .map(node => readText(node).trim());
};
