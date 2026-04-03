const bcrypt = require('bcryptjs');

const BCRYPT_SALT_ROUNDS = 12;
const TEST_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@restauranthub.com';
const TEST_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin123';
const TEST_SUPERADMIN_EMAIL = process.env.SEED_SUPERADMIN_EMAIL || 'superadmin@restauranthub.com';
const TEST_SUPERADMIN_PASSWORD = process.env.SEED_SUPERADMIN_PASSWORD || 'Super123';

function createSeedService({ Restaurant, DietaryFlag, Ingredient, Dish, RestaurantMenu, User }) {
  let onDemandSeedPromise = null;

  async function seedDatabase() {
    const restaurantSeed = [
      {
        name: 'Kiskosár Bistro',
        location: { city: 'Budapest', address: 'Fő utca 1.' },
        services: ['dine-in', 'takeaway'],
        openingHoursWeekly: [
          { day: 1, open: '10:00', close: '20:00' },
          { day: 2, open: '10:00', close: '20:00' },
          { day: 3, open: '10:00', close: '20:00' },
          { day: 4, open: '10:00', close: '22:00' },
          { day: 5, open: '10:00', close: '22:00' },
        ],
        defaultCapacityPerSlot: 20,
        bookingPolicy: { slotMinutes: 60, guestPrepaymentRequired: false, registeredPrepaymentRequired: false },
        isActive: true,
      },
      {
        name: 'Nagykert Étterem',
        location: { city: 'Debrecen', address: 'Kossuth tér 3.' },
        services: ['dine-in'],
        openingHoursWeekly: [
          { day: 1, open: '11:00', close: '23:00' },
          { day: 2, open: '11:00', close: '23:00' },
        ],
        defaultCapacityPerSlot: 40,
        bookingPolicy: { slotMinutes: 60, guestPrepaymentRequired: true, registeredPrepaymentRequired: false },
        isActive: true,
      },
      {
        name: 'Halászbástya Kávézó',
        location: { city: 'Sopron', address: 'Vár utca 7.' },
        services: ['dine-in', 'delivery'],
        openingHoursWeekly: [
          { day: 0, open: '08:00', close: '18:00' },
          { day: 6, open: '08:00', close: '18:00' },
        ],
        defaultCapacityPerSlot: 15,
        bookingPolicy: { slotMinutes: 60, guestPrepaymentRequired: false, registeredPrepaymentRequired: false },
        isActive: true,
      },
      {
        name: 'Piac Street Food',
        location: { city: 'Pécs', address: 'Piac tér 5.' },
        services: ['takeaway', 'delivery'],
        openingHoursWeekly: [
          { day: 1, open: '09:00', close: '20:00' },
          { day: 5, open: '09:00', close: '22:00' },
        ],
        defaultCapacityPerSlot: 10,
        bookingPolicy: { slotMinutes: 60, guestPrepaymentRequired: false, registeredPrepaymentRequired: false },
        isActive: true,
      },
      {
        name: 'Városi Ízek',
        location: { city: 'Szeged', address: 'Dózsa Gy. út 12.' },
        services: ['dine-in'],
        openingHoursWeekly: [
          { day: 1, open: '12:00', close: '22:00' },
          { day: 2, open: '12:00', close: '22:00' },
          { day: 3, open: '12:00', close: '22:00' },
        ],
        defaultCapacityPerSlot: 30,
        bookingPolicy: { slotMinutes: 60, guestPrepaymentRequired: true, registeredPrepaymentRequired: true },
        isActive: true,
      },
    ];

    const dietaryFlagsSeed = [
      { key: 'gluten', label: 'Glutén', type: 'sensitivity' },
      { key: 'lactose', label: 'Laktóz', type: 'sensitivity' },
      { key: 'nuts', label: 'Diófélék', type: 'allergy' },
      { key: 'egg', label: 'Tojás', type: 'allergy' },
      { key: 'fish', label: 'Hal', type: 'allergy' },
      { key: 'sesame', label: 'Szezám', type: 'allergy' },
      { key: 'soy', label: 'Szója', type: 'sensitivity' },
    ];

    await Restaurant.deleteMany({});
    await DietaryFlag.deleteMany({});
    await Ingredient.deleteMany({});
    await Dish.deleteMany({});
    await RestaurantMenu.deleteMany({});

    const restaurants = await Restaurant.insertMany(restaurantSeed);
    const dietaryFlags = await DietaryFlag.insertMany(dietaryFlagsSeed);

    const flagByKey = dietaryFlags.reduce((acc, flag) => {
      acc[flag.key] = flag;
      return acc;
    }, {});

    const ingredientSeed = [
      { name: 'Csirkemell', flagIds: [] },
      { name: 'Marhahús', flagIds: [] },
      { name: 'Lazac', flagIds: [flagByKey.fish._id] },
      { name: 'Bulgur', flagIds: [] },
      { name: 'Rizs', flagIds: [] },
      { name: 'Paradicsom', flagIds: [] },
      { name: 'Uborka', flagIds: [] },
      { name: 'Kukorica', flagIds: [] },
      { name: 'Kukorica tortilla', flagIds: [flagByKey.gluten._id] },
      { name: 'Parmezán sajt', flagIds: [flagByKey.lactose._id] },
      { name: 'Tejszín', flagIds: [flagByKey.lactose._id] },
      { name: 'Tojás', flagIds: [flagByKey.egg._id] },
      { name: 'Dió', flagIds: [flagByKey.nuts._id] },
      { name: 'Szezámolaj', flagIds: [flagByKey.sesame._id] },
      { name: 'Szójaszósz', flagIds: [flagByKey.soy._id] },
      { name: 'Gomba', flagIds: [] },
      { name: 'Spenót', flagIds: [] },
      { name: 'Burgonya', flagIds: [] },
      { name: 'Mozzarella', flagIds: [flagByKey.lactose._id] },
      { name: 'Pizza tészta', flagIds: [flagByKey.gluten._id] },
      { name: 'Bazsalikom', flagIds: [] },
    ];

    const ingredients = await Ingredient.insertMany(ingredientSeed);
    const ingredientByName = ingredients.reduce((acc, ingredient) => {
      acc[ingredient.name] = ingredient;
      return acc;
    }, {});

    const dishDefinitions = {
      'Csirkés Caesar saláta': {
        name: 'Csirkés Caesar saláta',
        description: 'Ropogós salátamix grillezett csirkével, parmezánnal és házi öntettel.',
        price: 3690,
        prepTimeMinutes: 20,
        category: 'Saláta',
        ingredientNames: ['Csirkemell', 'Parmezán sajt', 'Tojás'],
      },
      'Margherita pizza': {
        name: 'Margherita pizza',
        description: 'Paradicsomos alap, mozzarella, bazsalikom.',
        price: 3290,
        prepTimeMinutes: 18,
        category: 'Pizza',
        ingredientNames: ['Pizza tészta', 'Paradicsom', 'Mozzarella', 'Bazsalikom'],
      },
      'Gombás rizottó': {
        name: 'Gombás rizottó',
        description: 'Krémes rizottó friss gombával és spenóttal.',
        price: 3890,
        prepTimeMinutes: 25,
        category: 'Főétel',
        ingredientNames: ['Rizs', 'Gomba', 'Spenót', 'Tejszín'],
      },
      'Lazac bulgurral': {
        name: 'Lazac bulgurral',
        description: 'Serpenyős lazac citrommal, zöldfűszeres bulgurral.',
        price: 5290,
        prepTimeMinutes: 28,
        category: 'Főétel',
        ingredientNames: ['Lazac', 'Bulgur', 'Szezámolaj'],
      },
      'Csirkés wrap': {
        name: 'Csirkés wrap',
        description: 'Grillezett csirke, friss zöldségek, könnyű joghurtos szósz.',
        price: 3190,
        prepTimeMinutes: 16,
        category: 'Street Food',
        ingredientNames: ['Csirkemell', 'Kukorica tortilla', 'Paradicsom', 'Uborka'],
      },
      'Vegán Buddha Bowl': {
        name: 'Vegán Buddha Bowl',
        description: 'Rizs, zöldségek, dió és szója-alapú öntet.',
        price: 3590,
        prepTimeMinutes: 17,
        category: 'Vegán',
        ingredientNames: ['Rizs', 'Spenót', 'Dió', 'Szójaszósz', 'Uborka'],
      },
      'Sajtos-gombás burger': {
        name: 'Sajtos-gombás burger',
        description: 'Marhahús pogácsa gombával és sajttal.',
        price: 3890,
        prepTimeMinutes: 19,
        category: 'Burger',
        ingredientNames: ['Marhahús', 'Gomba', 'Mozzarella'],
      },
    };

    const dishDocuments = Object.values(dishDefinitions).map(dish => ({
      name: dish.name,
      nameKey: dish.name.trim().toLowerCase(),
      description: dish.description,
      price: dish.price,
      prepTimeMinutes: dish.prepTimeMinutes,
      category: dish.category,
      ingredientIds: dish.ingredientNames.map(ingredientName => ingredientByName[ingredientName]._id),
    }));

    const dishes = await Dish.insertMany(dishDocuments);
    const dishByName = dishes.reduce((acc, dish) => {
      acc[dish.name] = dish;
      return acc;
    }, {});

    const dishNamesByRestaurant = {
      'Kiskosár Bistro': ['Csirkés Caesar saláta', 'Margherita pizza', 'Gombás rizottó'],
      'Nagykert Étterem': ['Lazac bulgurral', 'Csirkés wrap', 'Margherita pizza'],
      'Halászbástya Kávézó': ['Lazac bulgurral', 'Vegán Buddha Bowl'],
      'Piac Street Food': ['Csirkés wrap', 'Sajtos-gombás burger'],
      'Városi Ízek': ['Gombás rizottó', 'Csirkés Caesar saláta'],
    };

    const menuDocuments = restaurants.map(restaurant => ({
      restaurantId: restaurant._id,
      items: (dishNamesByRestaurant[restaurant.name] || [])
        .map(dishName => dishByName[dishName]?._id)
        .filter(Boolean),
    }));

    await RestaurantMenu.insertMany(menuDocuments);

    const testUsersSeed = [
      {
        email: TEST_ADMIN_EMAIL,
        password: TEST_ADMIN_PASSWORD,
        role: 'admin',
        firstName: 'Admin',
        lastName: 'Test',
        phone: '+3611111111',
      },
      {
        email: TEST_SUPERADMIN_EMAIL,
        password: TEST_SUPERADMIN_PASSWORD,
        role: 'superadmin',
        firstName: 'Super',
        lastName: 'Admin',
        phone: '+3622222222',
      },
    ];

    for (const testUser of testUsersSeed) {
      const email = String(testUser.email || '').trim().toLowerCase();
      if (!email) {
        continue;
      }

      const passwordHash = await bcrypt.hash(testUser.password, BCRYPT_SALT_ROUNDS);

      await User.updateOne(
        { email },
        {
          $set: {
            firstName: testUser.firstName,
            lastName: testUser.lastName,
            phone: testUser.phone,
            role: testUser.role,
            passwordHash,
            refreshTokenHash: null,
            refreshTokenExpiresAt: null,
            refreshTokenPersistent: false,
          },
        },
        { upsert: true }
      );
    }

    console.log(`Seeded restaurants (${restaurants.length} entries).`);
    console.log(`Seeded dietary flags (${dietaryFlags.length} entries).`);
    console.log(`Seeded ingredients (${ingredients.length} entries).`);
    console.log(`Seeded dishes (${dishes.length} entries).`);
    console.log(`Seeded menus (${menuDocuments.length} entries).`);
    console.log('Seeded test users (admin, superadmin).');
  }

  async function ensureSeedDataIfCompletelyEmpty() {
    if (onDemandSeedPromise) {
      await onDemandSeedPromise;
      return;
    }

    const [restaurantCount, menuCount, ingredientCount, flagCount, dishCount] = await Promise.all([
      Restaurant.countDocuments({}),
      RestaurantMenu.countDocuments({}),
      Ingredient.countDocuments({}),
      DietaryFlag.countDocuments({}),
      Dish.countDocuments({}),
    ]);

    if (restaurantCount > 0 || menuCount > 0 || ingredientCount > 0 || flagCount > 0 || dishCount > 0) {
      return;
    }

    onDemandSeedPromise = (async () => {
      console.warn('All core collections are empty. Running on-demand seed.');
      await seedDatabase();
    })();

    try {
      await onDemandSeedPromise;
    } finally {
      onDemandSeedPromise = null;
    }
  }

  return {
    seedDatabase,
    ensureSeedDataIfCompletelyEmpty,
  };
}

module.exports = { createSeedService };
