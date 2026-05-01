const express = require('express');
const { createDishesService } = require('../services/dishes.service');
const { createDishesController } = require('../controllers/dishes.controller');

function createDishesRouter({
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  ensureInitDataIfCompletelyEmpty,
  parsePaginationParam,
  ACTIVE_OR_MISSING_QUERY,
  DEFAULT_DISH_PAGE_SIZE,
}) {
  const router = express.Router();
  const dishesService = createDishesService({
    Restaurant,
    RestaurantMenu,
    Dish,
    Ingredient,
    DietaryFlag,
    ACTIVE_OR_MISSING_QUERY,
  });

  const dishesController = createDishesController({
    dishesService,
    ensureInitDataIfCompletelyEmpty,
    parsePaginationParam,
    DEFAULT_DISH_PAGE_SIZE,
  });

  router.get('/dishes', dishesController.listDishes);
  router.get('/foods', dishesController.listDishes);

  return router;
}

module.exports = { createDishesRouter };
