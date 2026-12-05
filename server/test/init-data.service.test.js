const assert = require('node:assert/strict');
const { test } = require('node:test');

const { createInitDataService } = require('../services/init-data.service');

test('startup and on-demand initialization share one in-flight seed', async () => {
  let runCount = 0;
  let finishSeed;
  const seedResult = {
    restaurants: [],
    dietaryFlags: [],
    ingredients: [],
    dishes: [],
    menus: [],
    users: [],
    reservations: [],
  };
  const emptyModel = { countDocuments: async () => 0 };
  const service = createInitDataService({
    Restaurant: emptyModel,
    DietaryFlag: emptyModel,
    Ingredient: emptyModel,
    Dish: emptyModel,
    RestaurantMenu: emptyModel,
    User: emptyModel,
    Reservation: emptyModel,
    CapacitySlot: emptyModel,
    clearSeedImageUploads: () => {},
    runInitDataManager: async () => {
      runCount += 1;
      await new Promise(resolve => {
        finishSeed = resolve;
      });
      return seedResult;
    },
  });

  const onDemandInitialization = service.ensureInitDataIfCompletelyEmpty();
  const startupInitialization = service.initializeDatabase();
  const concurrentOnDemandInitialization = service.ensureInitDataIfCompletelyEmpty();

  await new Promise(resolve => setImmediate(resolve));
  assert.equal(runCount, 1);

  finishSeed();
  await Promise.all([
    onDemandInitialization,
    startupInitialization,
    concurrentOnDemandInitialization,
  ]);
  assert.equal(runCount, 1);
});

test('does not reseed a non-empty restored database', async () => {
  let runCount = 0;
  let clearCount = 0;
  const nonEmptyModel = { countDocuments: async () => 1 };
  const service = createInitDataService({
    Restaurant: nonEmptyModel,
    DietaryFlag: nonEmptyModel,
    Ingredient: nonEmptyModel,
    Dish: nonEmptyModel,
    RestaurantMenu: nonEmptyModel,
    User: nonEmptyModel,
    Reservation: nonEmptyModel,
    CapacitySlot: nonEmptyModel,
    clearSeedImageUploads: () => {
      clearCount += 1;
    },
    runInitDataManager: async () => {
      runCount += 1;
      return {};
    },
  });

  await service.ensureInitDataIfCompletelyEmpty();

  assert.equal(runCount, 0);
  assert.equal(clearCount, 0);
});

test('does not seed when restored data consists only of capacity slots', async () => {
  let runCount = 0;
  let clearCount = 0;
  const emptyModel = { countDocuments: async () => 0 };
  const nonEmptyCapacitySlotModel = { countDocuments: async () => 1 };
  const service = createInitDataService({
    Restaurant: emptyModel,
    DietaryFlag: emptyModel,
    Ingredient: emptyModel,
    Dish: emptyModel,
    RestaurantMenu: emptyModel,
    User: emptyModel,
    Reservation: emptyModel,
    CapacitySlot: nonEmptyCapacitySlotModel,
    clearSeedImageUploads: () => {
      clearCount += 1;
    },
    runInitDataManager: async () => {
      runCount += 1;
      return {};
    },
  });

  await service.ensureInitDataIfCompletelyEmpty();

  assert.equal(runCount, 0);
  assert.equal(clearCount, 0);
});
