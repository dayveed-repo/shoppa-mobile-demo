import { initialDraft, newItem } from './post-draft';
import { itemNameError } from './rules';

describe('initialDraft', () => {
  it('starts empty without params', () => {
    expect(initialDraft({})).toEqual({ category: null, items: [] });
  });

  it('takes a known category from a chip', () => {
    expect(initialDraft({ category: 'Electronics' }).category).toBe('Electronics');
  });

  it('ignores a category that is not on the list, or repeated params', () => {
    expect(initialDraft({ category: 'Weapons' }).category).toBeNull();
    expect(initialDraft({ category: ['Electronics', 'Food'] }).category).toBeNull();
  });

  it('turns typed text into the first item, trimmed and at most 80 characters', () => {
    const { items } = initialDraft({ item: '  Tomatoes ' });
    expect(items).toEqual([expect.objectContaining({ name: 'Tomatoes', photo: null, upload: 'none' })]);
    expect(initialDraft({ item: 'x'.repeat(100) }).items?.[0].name).toHaveLength(80);
    expect(initialDraft({ item: '   ' }).items).toEqual([]);
  });
});

describe('items', () => {
  it('gives each item its own id and marks photos as uploading', () => {
    const a = newItem('Rice');
    const b = newItem('Beans', { uri: 'file:///b.jpg', mimeType: 'image/jpeg' });
    expect(a.id).not.toBe(b.id);
    expect(a.upload).toBe('none');
    expect(b.upload).toBe('uploading');
  });

  it('needs a name of at most 80 characters', () => {
    expect(itemNameError('  ')).toBe('Enter the item name.');
    expect(itemNameError('x'.repeat(81))).toBe('Item names can be at most 80 characters.');
    expect(itemNameError(' Rice ')).toBeNull();
  });
});
