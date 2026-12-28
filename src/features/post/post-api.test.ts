import { emptyDraft, newItem } from './post-draft';
import { toCreatePostBody } from './post-api';

const finished = {
  ...emptyDraft,
  category: 'Food',
  note: '  Blend the pepper.  ',
  budget: 50_000,
  paymentType: 'TWO_INSTALMENTS' as const,
  address: 'National Theatre, Iganmu, Lagos',
  items: [
    { ...newItem('Tomatoes'), imageUrl: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg', upload: 'done' as const },
    newItem('Rice'),
  ],
};

it('sends the draft the way the API wants it', () => {
  expect(toCreatePostBody(finished)).toEqual({
    category: 'Food',
    note: 'Blend the pepper.',
    budget: 50_000,
    paymentType: 'TWO_INSTALMENTS',
    deliveryAddress: 'National Theatre, Iganmu, Lagos',
    items: [
      { name: 'Tomatoes', imageUrl: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg' },
      { name: 'Rice' },
    ],
  });
});

it('refuses an unfinished draft', () => {
  expect(() => toCreatePostBody({ ...finished, address: null })).toThrow('not finished');
});
