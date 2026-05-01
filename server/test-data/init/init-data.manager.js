const fs = require('fs');
const path = require('path');
const { RESTAURANT_INIT_DATA } = require('./restaurants.init-data');
const { DIETARY_FLAG_INIT_DATA } = require('./dietary-flags.init-data');
const { INGREDIENT_INIT_DATA } = require('./ingredients.init-data');
const { DISH_INIT_DEFINITIONS, RESTAURANT_MENU_PLAN } = require('./dishes.init-data');
const { buildInitAccountTemplates } = require('./users.init-data');
const { RESERVATION_TEMPLATE_DATA } = require('./reservations.init-data');

function buildNameKey(value) {
  return String(value || '').trim().toLowerCase();
}

function createDateWithHour(dayOffset, hour) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + Number(dayOffset || 0));
  date.setHours(Number(hour || 12), 0, 0, 0);
  return date;
}

function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function slugify(value) {
  if (!value) return '';
  const normalized = String(value)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[\u0300-\u036f]/g, '');
  return normalized
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
}

function findSourceFileForName(sourceDir, name) {
  if (!fs.existsSync(sourceDir)) return null;
  const files = fs.readdirSync(sourceDir).filter((f) => !f.startsWith('.'));
  const target = slugify(name).replace(/_/g, '');
  for (const f of files) {
    const base = path.parse(f).name;
    const normalizedBase = slugify(base).replace(/_/g, '');
    if (!normalizedBase) continue;
    if (normalizedBase.includes(target) || target.includes(normalizedBase)) {
      return f;
    }
  }
  return null;
}

function copySeedImage({ sourceDir, destinationDir, sourceFileName, destFileName }) {
  if (!sourceFileName) {
    return '';
  }

  const sourcePath = path.join(sourceDir, sourceFileName);
  const finalDestFileName = destFileName || sourceFileName;
  const destinationPath = path.join(destinationDir, finalDestFileName);

  if (!fs.existsSync(sourcePath)) {
    return '';
  }

  ensureDirectory(destinationDir);
  fs.copyFileSync(sourcePath, destinationPath);

  return `/uploads/${path.basename(destinationDir)}/${finalDestFileName}`;
}

async function runInitDataManager({
  models,
  bcrypt,
  config,
}) {
  const {
    Restaurant,
    DietaryFlag,
    Ingredient,
    Dish,
    RestaurantMenu,
    User,
    Reservation,
    CapacitySlot,
  } = models;

  const {
    adminEmail,
    adminPassword,
    superadminEmail,
    superadminPassword,
    bcryptSaltRounds,
  } = config;

  const restaurantImageSourceDir = path.join(__dirname, '..', 'images', 'restaurants');
  const restaurantImageDestinationDir = path.join(__dirname, '..', '..', 'uploads', 'restaurants');
  const dishImageSourceDir = path.join(__dirname, '..', 'images', 'dishes');
  const dishImageDestinationDir = path.join(__dirname, '..', '..', 'uploads', 'dishes');

  await Reservation.deleteMany({});
  await CapacitySlot.deleteMany({});
  await RestaurantMenu.deleteMany({});
  await Dish.deleteMany({});
  await Ingredient.deleteMany({});
  await DietaryFlag.deleteMany({});
  await Restaurant.deleteMany({});
  await User.deleteMany({});

  const restaurantDocuments = RESTAURANT_INIT_DATA.map((restaurant) => {
    // try to find the source filename (some entries may provide imageFileName)
    const sourceFile = restaurant.imageFileName
      ? restaurant.imageFileName
      : findSourceFileForName(restaurantImageSourceDir, restaurant.name);

    const ext = sourceFile ? path.extname(sourceFile) : '';
    const destFileName = `${slugify(restaurant.name)}${ext}`;

    return {
      ...restaurant,
      imageUrl: sourceFile
        ? copySeedImage({
            sourceDir: restaurantImageSourceDir,
            destinationDir: restaurantImageDestinationDir,
            sourceFileName: sourceFile,
            destFileName,
          })
        : '',
    };
  });

  const restaurants = await Restaurant.insertMany(restaurantDocuments);
  const dietaryFlags = await DietaryFlag.insertMany(DIETARY_FLAG_INIT_DATA);

  const restaurantByName = restaurants.reduce((acc, restaurant) => {
    acc[restaurant.name] = restaurant;
    return acc;
  }, {});

  const flagByKey = dietaryFlags.reduce((acc, flag) => {
    acc[flag.key] = flag;
    return acc;
  }, {});

  const ingredientDocuments = INGREDIENT_INIT_DATA.map((ingredient) => ({
    name: ingredient.name,
    flagIds: (ingredient.flagKeys || [])
      .map((flagKey) => flagByKey[flagKey]?._id)
      .filter(Boolean),
  }));

  const ingredients = await Ingredient.insertMany(ingredientDocuments);
  const ingredientByName = ingredients.reduce((acc, ingredient) => {
    acc[ingredient.name] = ingredient;
    return acc;
  }, {});

  const dishDocuments = DISH_INIT_DEFINITIONS.map((dish) => {
    // attempt to locate a matching seed image for this dish
    const matchedSource = findSourceFileForName(dishImageSourceDir, dish.name);
    let imageUrl = '';
    if (matchedSource) {
      const ext = path.extname(matchedSource) || '';
      const destFileName = `${slugify(dish.name)}${ext}`;
      imageUrl = copySeedImage({
        sourceDir: dishImageSourceDir,
        destinationDir: dishImageDestinationDir,
        sourceFileName: matchedSource,
        destFileName,
      });
    }

    return {
      name: dish.name,
      nameKey: buildNameKey(dish.name),
      description: dish.description,
      price: dish.price,
      prepTimeMinutes: dish.prepTimeMinutes,
      category: dish.category,
      ingredientIds: (dish.ingredientNames || [])
        .map((ingredientName) => ingredientByName[ingredientName]?._id)
        .filter(Boolean),
      imageUrl,
    };
  });

  const dishes = await Dish.insertMany(dishDocuments);
  const dishByName = dishes.reduce((acc, dish) => {
    acc[dish.name] = dish;
    return acc;
  }, {});

  const menuDocuments = restaurants.map((restaurant) => ({
    restaurantId: restaurant._id,
    items: (RESTAURANT_MENU_PLAN[restaurant.name] || [])
      .map((dishName) => dishByName[dishName]?._id)
      .filter(Boolean),
  }));

  const menus = await RestaurantMenu.insertMany(menuDocuments);

  const accountTemplates = buildInitAccountTemplates({
    adminEmail,
    adminPassword,
    superadminEmail,
    superadminPassword,
  });

  const superadminDocuments = await Promise.all(
    accountTemplates.superadmins.map(async (account) => ({
      email: String(account.email || '').trim().toLowerCase(),
      passwordHash: await bcrypt.hash(account.password, bcryptSaltRounds),
      role: 'superadmin',
      firstName: account.firstName,
      lastName: account.lastName,
      phone: account.phone,
      refreshTokenHash: null,
      refreshTokenExpiresAt: null,
      refreshTokenPersistent: false,
    }))
  );

  const adminDocuments = await Promise.all(
    accountTemplates.admins.map(async (account) => ({
      email: String(account.email || '').trim().toLowerCase(),
      passwordHash: await bcrypt.hash(account.password, bcryptSaltRounds),
      role: 'admin',
      firstName: account.firstName,
      lastName: account.lastName,
      phone: account.phone,
      managedRestaurantIds: (account.managedRestaurantNames || [])
        .map((restaurantName) => restaurantByName[restaurantName]?._id)
        .filter(Boolean),
      refreshTokenHash: null,
      refreshTokenExpiresAt: null,
      refreshTokenPersistent: false,
    }))
  );

  const registeredUserDocuments = await Promise.all(
    accountTemplates.users.map(async (account) => ({
      email: String(account.email || '').trim().toLowerCase(),
      passwordHash: await bcrypt.hash(account.password, bcryptSaltRounds),
      role: 'user',
      firstName: account.firstName,
      lastName: account.lastName,
      phone: account.phone,
      allergyFlagIds: (account.allergyKeys || [])
        .map((flagKey) => flagByKey[flagKey]?._id)
        .filter(Boolean),
      sensitivityFlagIds: (account.sensitivityKeys || [])
        .map((flagKey) => flagByKey[flagKey]?._id)
        .filter(Boolean),
      preferences: {
        favoriteRestaurantIds: (account.favoriteRestaurantNames || [])
          .map((restaurantName) => restaurantByName[restaurantName]?._id)
          .filter(Boolean),
        favoriteFoodNotes: String(account.favoriteFoodNotes || ''),
      },
      refreshTokenHash: null,
      refreshTokenExpiresAt: null,
      refreshTokenPersistent: false,
    }))
  );

  const users = await User.insertMany([
    ...superadminDocuments,
    ...adminDocuments,
    ...registeredUserDocuments,
  ]);

  const userByEmail = users.reduce((acc, user) => {
    acc[user.email] = user;
    return acc;
  }, {});

  const reservationDocuments = RESERVATION_TEMPLATE_DATA.map((reservationTemplate) => {
    const startAt = createDateWithHour(reservationTemplate.dayOffset, reservationTemplate.hour);
    const durationMinutes = Number(reservationTemplate.durationMinutes || 60);
    const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);

    const userEmail = String(reservationTemplate.userEmail || '').trim().toLowerCase();
    const user = userEmail ? userByEmail[userEmail] : null;

    const fallbackContact = {
      firstName: user?.firstName || 'Vendég',
      lastName: user?.lastName || 'Felhasználó',
      email: user?.email || 'guest@demo.local',
      phone: user?.phone || '+36309999999',
    };

    const contact = reservationTemplate.guestContact || fallbackContact;

    const cancelledAt = reservationTemplate.status === 'cancelled'
      ? new Date(startAt.getTime() + Number(reservationTemplate.cancelledAtOffsetHours || -1) * 60 * 60 * 1000)
      : null;

    return {
      restaurantId: restaurantByName[reservationTemplate.restaurantName]?._id,
      userId: user?._id || null,
      contact,
      partySize: Number(reservationTemplate.partySize || 2),
      startAt,
      endAt,
      status: reservationTemplate.status,
      paymentStatus: reservationTemplate.paymentStatus,
      reservationFee: Number(reservationTemplate.reservationFee || 0),
      preferences: {
        seatingArea: reservationTemplate.preferences?.seatingArea || 'any',
        specialOccasion: reservationTemplate.preferences?.specialOccasion || '',
        notes: reservationTemplate.preferences?.notes || '',
      },
      cancelledAt,
      cancelReason: reservationTemplate.cancelReason || '',
    };
  }).filter((reservation) => Boolean(reservation.restaurantId));

  const reservations = await Reservation.insertMany(reservationDocuments);

  return {
    restaurants,
    dietaryFlags,
    ingredients,
    dishes,
    menus,
    users,
    reservations,
  };
}

module.exports = {
  runInitDataManager,
};
