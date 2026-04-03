const express = require('express');
const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const CapacitySlot = require('../models/CapacitySlot');
const Reservation = require('../models/Reservation');
const RestaurantClosure = require('../models/RestaurantClosure');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const DietaryFlag = require('../models/DietaryFlag');
const Ingredient = require('../models/Ingredient');
const Dish = require('../models/Dish');
const RestaurantMenu = require('../models/RestaurantMenu');
const User = require('../models/User');
const { createAuthRouter } = require('./auth.routes');
const { createCatalogRouter } = require('./catalog.routes');
const { createBookingRouter } = require('./booking.routes');
const { createBillingRouter } = require('./billing.routes');
const { createAdminRouter } = require('./admin.routes');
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
  formatTimeLabel,
  isFullHour,
  buildHourlySlots,
  createRestaurantPublicHelpers,
  createCapacityHelpers,
} = require('../services/api-shared.service');
const { createSeedService } = require('../services/seed.service');

const router = express.Router();
const {
  seedDatabase,
  ensureSeedDataIfCompletelyEmpty,
} = createSeedService({
  Restaurant,
  DietaryFlag,
  Ingredient,
  Dish,
  RestaurantMenu,
  User,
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
  ensureSeedDataIfCompletelyEmpty,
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
  CapacitySlot,
  Reservation,
  RestaurantClosure,
  parseDate,
  parseDateOnly,
  parseClockToMinutes,
  getOneMonthLimitDate,
  isWithinBookingWindow,
  getRestaurantOpeningRuleForDate,
  isTimeRangeInsideOpeningWindow,
  addMinutes,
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

router.use(createBillingRouter({
  mongoose,
  Reservation,
  Payment,
  Invoice,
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
  RestaurantClosure,
  CapacitySlot,
  buildHourlySlots,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}));


module.exports = { router, seedDatabase };



