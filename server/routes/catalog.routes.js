const express = require('express');
const { createRestaurantsRouter } = require('./restaurants.routes');
const { createMenusRouter } = require('./menus.routes');
const { createDishesRouter } = require('./dishes.routes');

function createCatalogRouter({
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
}) {
  const router = express.Router();

  router.use(createRestaurantsRouter({
    Restaurant,
    RestaurantMenu,
    ensureInitDataIfCompletelyEmpty,
    parsePaginationParam,
    mapRestaurantToPublicDto,
    resolveRestaurantFromParam,
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_RESTAURANT_PAGE_SIZE,
  }));

  router.use(createMenusRouter({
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
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_MENU_ITEM_PAGE_SIZE,
  }));

  router.use(createDishesRouter({
    Restaurant,
    RestaurantMenu,
    Dish,
    Ingredient,
    DietaryFlag,
    ensureInitDataIfCompletelyEmpty,
    parsePaginationParam,
    ACTIVE_OR_MISSING_QUERY,
    DEFAULT_DISH_PAGE_SIZE,
  }));

  return router;
}

module.exports = { createCatalogRouter };
