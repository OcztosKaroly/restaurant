const express = require('express');
const { createRestaurantsService } = require('../services/restaurants.service');
const { createRestaurantsController } = require('../controllers/restaurants.controller');

function createRestaurantsRouter({
  Restaurant,
  ensureSeedDataIfCompletelyEmpty,
  parsePaginationParam,
  mapRestaurantToPublicDto,
  findRestaurantByPublicIdentifier,
  ACTIVE_OR_MISSING_QUERY,
  DEFAULT_RESTAURANT_PAGE_SIZE,
}) {
  const router = express.Router();
  const restaurantsService = createRestaurantsService({
    Restaurant,
    mapRestaurantToPublicDto,
    findRestaurantByPublicIdentifier,
    ACTIVE_OR_MISSING_QUERY,
  });

  const restaurantsController = createRestaurantsController({
    restaurantsService,
    ensureSeedDataIfCompletelyEmpty,
    parsePaginationParam,
    DEFAULT_RESTAURANT_PAGE_SIZE,
  });

  router.post('/restaurants', restaurantsController.createRestaurant);

  router.get('/restaurants', restaurantsController.listRestaurants);

  router.get('/restaurants/by-slug/:slug', restaurantsController.getRestaurantBySlug);

  return router;
}

module.exports = { createRestaurantsRouter };
