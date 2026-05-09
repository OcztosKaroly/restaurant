const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { runInitDataManager } = require('../test-data/init/init-data.manager');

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
    console.warn(`Failed to clear upload directory ${dirPath}:`, error.message);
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
}) {
  let onDemandInitPromise = null;

  async function initializeDatabase() {
    clearSeedImageUploads();

    const result = await runInitDataManager({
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

    console.log(`Initialized restaurants (${result.restaurants.length} entries).`);
    console.log(`Initialized dietary flags (${result.dietaryFlags.length} entries).`);
    console.log(`Initialized ingredients (${result.ingredients.length} entries).`);
    console.log(`Initialized dishes (${result.dishes.length} entries).`);
    console.log(`Initialized menus (${result.menus.length} entries).`);
    console.log(`Initialized users (${result.users.length} entries).`);
    console.log(`Initialized reservations (${result.reservations.length} entries).`);
  }

  async function ensureInitDataIfCompletelyEmpty() {
    if (onDemandInitPromise) {
      await onDemandInitPromise;
      return;
    }

    const [restaurantCount, menuCount, ingredientCount, flagCount, dishCount, userCount, reservationCount] = await Promise.all([
      Restaurant.countDocuments({}),
      RestaurantMenu.countDocuments({}),
      Ingredient.countDocuments({}),
      DietaryFlag.countDocuments({}),
      Dish.countDocuments({}),
      User.countDocuments({}),
      Reservation.countDocuments({}),
    ]);

    if (restaurantCount > 0 || menuCount > 0 || ingredientCount > 0 || flagCount > 0 || dishCount > 0 || userCount > 0 || reservationCount > 0) {
      return;
    }

    onDemandInitPromise = (async () => {
      console.warn('All core collections are empty. Running on-demand init data load.');
      await initializeDatabase();
    })();

    try {
      await onDemandInitPromise;
    } finally {
      onDemandInitPromise = null;
    }
  }

  return {
    initializeDatabase,
    ensureInitDataIfCompletelyEmpty,
  };
}

module.exports = { createInitDataService };
