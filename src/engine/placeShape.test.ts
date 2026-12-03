/**
 * Roadmap Revision 79: a place is one shared shape, a name and a where, copied by each tool. Expected values come
 * from the decision ("a pointer to a resource … a physical location or a website"), never from running the code.
 */
import { describe, expect, it } from 'vitest';
import { asPlace, openable } from './places';

describe('a place', () => {
  it('is a name and a where, tidied', () => {
    expect(asPlace({ name: '  Product   design ', where: ' https://notion.so/x ' })).toEqual({ name: 'Product design', where: 'https://notion.so/x' });
  });
  it('takes plain words for where: a physical location is a place', () => {
    expect(asPlace({ name: 'Sketchbook', where: 'left shelf, the grey one' })).toEqual({ name: 'Sketchbook', where: 'left shelf, the grey one' });
    expect(openable('left shelf, the grey one')).toBeUndefined();
  });
  it('is named by its where when it has no name', () => {
    expect(asPlace({ where: 'https://example.com/a' })).toEqual({ name: 'https://example.com/a', where: 'https://example.com/a' });
  });
  it('is nothing without a where', () => {
    expect(asPlace({ name: 'Nowhere' })).toBeUndefined();
    expect(asPlace(null)).toBeUndefined();
    expect(asPlace('https://example.com')).toBeUndefined();
  });
});
