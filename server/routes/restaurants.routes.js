const express = require('express');
const { createRestaurantsService } = require('../services/restaurants.service');
const { createRestaurantsController } = require('../controllers/restaurants.controller');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

function createRestaurantsRouter({
  Restaurant,
  RestaurantMenu,
  ensureInitDataIfCompletelyEmpty,
  parsePaginationParam,
  mapRestaurantToPublicDto,
  resolveRestaurantFromParam,
  ACTIVE_OR_MISSING_QUERY,
  DEFAULT_RESTAURANT_PAGE_SIZE,
}) {
  const router = express.Router();
  const restaurantsService = createRestaurantsService({
    Restaurant,
    RestaurantMenu,
    mapRestaurantToPublicDto,
    resolveRestaurantFromParam,
    ACTIVE_OR_MISSING_QUERY,
  });

  const restaurantsController = createRestaurantsController({
    restaurantsService,
    ensureInitDataIfCompletelyEmpty,
    parsePaginationParam,
    DEFAULT_RESTAURANT_PAGE_SIZE,
  });

  router.post('/restaurants', requireAuth, requireRole('superadmin'), restaurantsController.createRestaurant);

  router.get('/restaurants', restaurantsController.listRestaurants);

  router.get('/restaurants/:id', restaurantsController.getRestaurantById);

  return router;
}

module.exports = { createRestaurantsRouter };
