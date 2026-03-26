const express = require('express');
const { createMenusService } = require('../services/menus.service');
const { createMenusController } = require('../controllers/menus.controller');

function createMenusRouter({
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
}) {
  const router = express.Router();
  const menusService = createMenusService({
    Restaurant,
    RestaurantMenu,
    Ingredient,
    DietaryFlag,
    resolveRestaurantFromParam,
    isActiveOrMissing,
    getRestaurantPublicSlug,
    ACTIVE_OR_MISSING_QUERY,
  });

  const menusController = createMenusController({
    menusService,
    ensureSeedDataIfCompletelyEmpty,
    parsePaginationParam,
    mongoose,
    DEFAULT_MENU_ITEM_PAGE_SIZE,
  });

  router.get('/menus', menusController.listMenus);

  router.get('/restaurants/:restaurantId/menus', menusController.listRestaurantMenus);

  router.get('/restaurants/:restaurantId/menu-items', menusController.listRestaurantMenuItems);

  return router;
}

module.exports = { createMenusRouter };
