function createRestaurantsController({
  restaurantsService,
  ensureSeedDataIfCompletelyEmpty,
  parsePaginationParam,
  DEFAULT_RESTAURANT_PAGE_SIZE,
}) {
  async function createRestaurant(req, res) {
    try {
      const created = await restaurantsService.createRestaurant(req.body);
      return res.status(201).json(created);
    } catch (err) {
      return res.status(400).json({ error: 'Failed to create restaurant', details: err.message });
    }
  }

  async function listRestaurants(req, res) {
    try {
      await ensureSeedDataIfCompletelyEmpty();

      const hasPagination = req.query.offset !== undefined || req.query.limit !== undefined;
      const offset = parsePaginationParam(req.query.offset, 0, 0, 10000);
      const limit = parsePaginationParam(req.query.limit, DEFAULT_RESTAURANT_PAGE_SIZE, 1, 50);

      if (offset === null || limit === null) {
        return res.status(400).json({
          error: 'Invalid pagination parameters.',
          details: 'offset must be >= 0, limit must be between 1 and 50.',
        });
      }

      const result = await restaurantsService.listRestaurants({ offset, limit });

      if (hasPagination) {
        return res.json({
          items: result.items,
          total: result.total,
          offset,
          limit,
          hasMore: offset + result.items.length < result.total,
          nextOffset: offset + result.items.length,
        });
      }

      return res.json(result.items);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch restaurants', details: err.message });
    }
  }

  async function getRestaurantBySlug(req, res) {
    try {
      await ensureSeedDataIfCompletelyEmpty();

      const restaurant = await restaurantsService.getRestaurantBySlug(req.params.slug);
      if (!restaurant) {
        return res.status(404).json({ error: 'Restaurant not found.' });
      }

      return res.json(restaurant);
    } catch (err) {
      return res.status(400).json({ error: 'Failed to fetch restaurant', details: err.message });
    }
  }

  return {
    createRestaurant,
    listRestaurants,
    getRestaurantBySlug,
  };
}

module.exports = { createRestaurantsController };
