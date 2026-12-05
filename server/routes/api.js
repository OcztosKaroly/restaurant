const express = require('express');
const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const CapacitySlot = require('../models/CapacitySlot');
const Reservation = require('../models/Reservation');
const DietaryFlag = require('../models/DietaryFlag');
const Ingredient = require('../models/Ingredient');
const Dish = require('../models/Dish');
const RestaurantMenu = require('../models/RestaurantMenu');
const User = require('../models/User');
const { createAuthRouter } = require('./auth.routes');
const { createCatalogRouter } = require('./catalog.routes');
const { createBookingRouter } = require('./booking.routes');
const { createAdminRouter } = require('./admin.routes');
const { createUserPreferencesRouter } = require('./user-preferences.routes');
const {
  DEFAULT_DISH_PAGE_SIZE,
  DEFAULT_RESTAURANT_PAGE_SIZE,
  DEFAULT_MENU_ITEM_PAGE_SIZE,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
  ACTIVE_OR_MISSING_QUERY,
  parsePaginationParam,
  parseDate,
  cleanText,
  resolveReservationPreferences,
  parseDateOnly,
  parseClockToMinutes,
  getOneMonthLimitDate,
  isWithinBookingWindow,
  getRestaurantOpeningRuleForDate,
  isTimeRangeInsideOpeningWindow,
  addMinutes,
  formatLocalDateTime,
  formatTimeLabel,
  isFullHour,
  buildHourlySlots,
  createRestaurantPublicHelpers,
  createCapacityHelpers,
} = require('../services/api-shared.service');
const { createInitDataService } = require('../services/init-data.service');

const router = express.Router();
const {
  initializeDatabase,
  ensureInitDataIfCompletelyEmpty,
} = createInitDataService({
  Restaurant,
  DietaryFlag,
  Ingredient,
  Dish,
  RestaurantMenu,
  User,
  Reservation,
  CapacitySlot,
});

const {
  isActiveOrMissing,
  mapRestaurantToPublicDto,
  resolveRestaurantFromParam,
} = createRestaurantPublicHelpers({ Restaurant, mongoose });

const {
  ensureCapacitySlotExists,
  rollbackCapacity,
} = createCapacityHelpers({ CapacitySlot });

router.get('/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV || 'dev' });
});

router.get('/health/ready', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  const status = databaseConnected ? 'ready' : 'not_ready';
  res.status(databaseConnected ? 200 : 503).json({
    status,
    env: process.env.NODE_ENV || 'dev',
    checks: { database: databaseConnected ? 'connected' : 'disconnected' },
  });
});

router.use(createAuthRouter({
  mongoose,
  User,
  Reservation,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}));

router.use(createCatalogRouter({
  mongoose,
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  ensureInitDataIfCompletelyEmpty,
  parsePaginationParam,
  resolveRestaurantFromParam,
  isActiveOrMissing,
  mapRestaurantToPublicDto,
  ACTIVE_OR_MISSING_QUERY,
  DEFAULT_DISH_PAGE_SIZE,
  DEFAULT_MENU_ITEM_PAGE_SIZE,
  DEFAULT_RESTAURANT_PAGE_SIZE,
}));

router.use(createBookingRouter({
  mongoose,
  User,
  CapacitySlot,
  Reservation,
  parseDate,
  parseDateOnly,
  parseClockToMinutes,
  getOneMonthLimitDate,
  isWithinBookingWindow,
  getRestaurantOpeningRuleForDate,
  isTimeRangeInsideOpeningWindow,
  addMinutes,
  formatLocalDateTime,
  formatTimeLabel,
  ensureCapacitySlotExists,
  isFullHour,
  buildHourlySlots,
  rollbackCapacity,
  resolveRestaurantFromParam,
  resolveReservationPreferences,
  isActiveOrMissing,
  EMAIL_PATTERN,
  PHONE_PATTERN,
}));

router.use(createAdminRouter({
  mongoose,
  User,
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  Reservation,
  CapacitySlot,
  buildHourlySlots,
  formatLocalDateTime,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}));

router.use(createUserPreferencesRouter({
  mongoose,
  User,
  DietaryFlag,
  Restaurant,
  cleanText,
}));

module.exports = { router, initializeDatabase, ensureInitDataIfCompletelyEmpty };



