const express = require('express');
const { createRestaurantsRouter } = require('./restaurants.routes');
const { createMenusRouter } = require('./menus.routes');
const { createDishesRouter } = require('./dishes.routes');

function createCatalogRouter({
  mongoose,
  Restaurant,
  RestaurantMenu,
  Ingredient,
  DietaryFlag,
  ensureSeedDataIfCompletelyEmpty,
  parsePaginationParam,
  resolveRestaurantFromParam,
  isActiveOrMissing,
  getRestaurantPublicSlug,
  mapRestaurantToPublicDto,
  findRestaurantByPublicIdentifier,
  ACTIVE_OR_MISSING_QUERY,
  DEFAULT_DISH_PAGE_SIZE,
  DEFAULT_MENU_ITEM_PAGE_SIZE,
  DEFAULT_RESTAURANT_PAGE_SIZE,
}) {
  const router = express.Router();

  router.use(createRestaurantsRouter({
    Restaurant,
    ensureSeedDataIfCompletelyEmpty,
    parsePaginationParam,
    mapRestaurantToPublicDto,
    findRestaurantByPublicIdentifier,
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_RESTAURANT_PAGE_SIZE,
  }));

  router.use(createMenusRouter({
    mongoose,
    Restaurant,
    RestaurantMenu,
    Ingredient,
    DietaryFlag,
    ensureSeedDataIfCompletelyEmpty,
    parsePaginationParam,
    resolveRestaurantFromParam,
    isActiveOrMissing,
    getRestaurantPublicSlug,
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_MENU_ITEM_PAGE_SIZE,
  }));

  router.use(createDishesRouter({
    Restaurant,
    RestaurantMenu,
    Ingredient,
    DietaryFlag,
    ensureSeedDataIfCompletelyEmpty,
    parsePaginationParam,
    getRestaurantPublicSlug,
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_DISH_PAGE_SIZE,
  }));

  return router;
}

module.exports = { createCatalogRouter };
