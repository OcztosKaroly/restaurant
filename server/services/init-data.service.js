const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { runInitDataManager } = require('../test-data/init/init-data.manager');
const { writeStructuredLog } = require('./structured-logger.service');

const BCRYPT_SALT_ROUNDS = 12;

const INIT_ADMIN_EMAIL = process.env.INIT_ADMIN_EMAIL || process.env.SEED_ADMIN_EMAIL || 'admin@restauranthub.com';
const INIT_ADMIN_PASSWORD = process.env.INIT_ADMIN_PASSWORD || process.env.SEED_ADMIN_PASSWORD || 'Admin123';
const INIT_SUPERADMIN_EMAIL = process.env.INIT_SUPERADMIN_EMAIL || process.env.SEED_SUPERADMIN_EMAIL || 'superadmin@restauranthub.com';
const INIT_SUPERADMIN_PASSWORD = process.env.INIT_SUPERADMIN_PASSWORD || process.env.SEED_SUPERADMIN_PASSWORD || 'Super123';

function clearDirectoryContents(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      fs.rmSync(path.join(dirPath, entry.name), { recursive: true, force: true });
    }
  } catch (error) {
    writeStructuredLog('warn', 'upload_directory_cleanup_failed', {
      error_type: error instanceof Error ? error.name : 'UnknownError',
    });
  }
}

function clearSeedImageUploads() {
  const uploadsRoot = path.join(__dirname, '..', 'uploads');
  clearDirectoryContents(path.join(uploadsRoot, 'restaurants'));
  clearDirectoryContents(path.join(uploadsRoot, 'dishes'));
}

function createInitDataService({
  Restaurant,
  DietaryFlag,
  Ingredient,
  Dish,
  RestaurantMenu,
  User,
  Reservation,
  CapacitySlot,
  runInitDataManager: runDataManager = runInitDataManager,
  clearSeedImageUploads: clearSeedUploads = clearSeedImageUploads,
}) {
  let initializationPromise = null;

  function initializeDatabase() {
    if (initializationPromise) {
      return initializationPromise;
    }

    const currentInitialization = Promise.resolve()
      .then(async () => {
        clearSeedUploads();

        const result = await runDataManager({
          models: {
            Restaurant,
            DietaryFlag,
            Ingredient,
            Dish,
            RestaurantMenu,
            User,
            Reservation,
            CapacitySlot,
          },
          bcrypt,
          config: {
            adminEmail: INIT_ADMIN_EMAIL,
            adminPassword: INIT_ADMIN_PASSWORD,
            superadminEmail: INIT_SUPERADMIN_EMAIL,
            superadminPassword: INIT_SUPERADMIN_PASSWORD,
            bcryptSaltRounds: BCRYPT_SALT_ROUNDS,
          },
        });

        writeStructuredLog('info', 'database_seed_completed', {
          counts: {
            restaurants: result.restaurants.length,
            dietary_flags: result.dietaryFlags.length,
            ingredients: result.ingredients.length,
            dishes: result.dishes.length,
            menus: result.menus.length,
            users: result.users.length,
            reservations: result.reservations.length,
          },
        });
      })
      .finally(() => {
        if (initializationPromise === currentInitialization) {
          initializationPromise = null;
        }
      });

    initializationPromise = currentInitialization;
    return currentInitialization;
  }

  async function ensureInitDataIfCompletelyEmpty() {
    if (initializationPromise) {
      await initializationPromise;
      return;
    }

    const [restaurantCount, menuCount, ingredientCount, flagCount, dishCount, userCount, reservationCount, capacitySlotCount] = await Promise.all([
      Restaurant.countDocuments({}),
      RestaurantMenu.countDocuments({}),
      Ingredient.countDocuments({}),
      DietaryFlag.countDocuments({}),
      Dish.countDocuments({}),
      User.countDocuments({}),
      Reservation.countDocuments({}),
      CapacitySlot.countDocuments({}),
    ]);

    if (initializationPromise) {
      await initializationPromise;
      return;
    }

    if (restaurantCount > 0 || menuCount > 0 || ingredientCount > 0 || flagCount > 0 || dishCount > 0 || userCount > 0 || reservationCount > 0 || capacitySlotCount > 0) {
      return;
    }

    writeStructuredLog('warn', 'on_demand_database_seed_started');
    await initializeDatabase();
  }

  return {
    initializeDatabase,
    ensureInitDataIfCompletelyEmpty,
  };
}

module.exports = { createInitDataService };
