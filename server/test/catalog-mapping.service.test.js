const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  buildFlagById,
  buildIngredientById,
} = require('../services/catalog-mapping.service');

/**
 * Verifies that dietary flags are indexed by the identifier representation used
 * by catalog lookups.
 */
test('buildFlagById indexes dietary flags by stringified identifier', () => {
  const flags = buildFlagById([
    { _id: 1, key: 'vegan', label: 'Vegán', type: 'diet' },
    { _id: 2, key: 'nuts', label: 'Diófélék', type: 'allergy' },
  ]);

  assert.deepEqual(flags, {
    '1': { _id: 1, key: 'vegan', label: 'Vegán', type: 'diet' },
    '2': { _id: 2, key: 'nuts', label: 'Diófélék', type: 'allergy' },
  });
});

/**
 * Verifies that ingredient mappings retain known flags and ignore stale
 * references that are missing from the loaded flag set.
 */
test('buildIngredientById keeps known flags and filters missing references', () => {
  const ingredients = buildIngredientById(
    [
      { _id: 'ingredient-1', name: 'Paradicsom', flagIds: ['flag-1', 'missing'] },
      { _id: 'ingredient-2', name: 'Liszt' },
    ],
    {
      'flag-1': {
        _id: 'flag-1',
        key: 'vegan',
        label: 'Vegán',
        type: 'diet',
      },
    }
  );

  assert.deepEqual(ingredients['ingredient-1'].flags, [{
    _id: 'flag-1',
    key: 'vegan',
    label: 'Vegán',
    type: 'diet',
  }]);
  assert.deepEqual(ingredients['ingredient-2'].flags, []);
});
