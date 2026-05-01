function createDishesController({
  dishesService,
  ensureInitDataIfCompletelyEmpty,
  parsePaginationParam,
  DEFAULT_DISH_PAGE_SIZE,
}) {
  async function listDishes(req, res) {
    try {
      await ensureInitDataIfCompletelyEmpty();

      const offset = parsePaginationParam(req.query.offset, 0, 0, 10000);
      const limit = parsePaginationParam(req.query.limit, DEFAULT_DISH_PAGE_SIZE, 1, 50);
      if (offset === null || limit === null) {
        return res.status(400).json({
          error: 'Invalid pagination parameters.',
          details: 'offset must be >= 0, limit must be between 1 and 50.',
        });
      }

      const data = await dishesService.listDishes({ offset, limit });
      return res.json(data);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch dishes', details: err.message });
    }
  }

  return {
    listDishes,
  };
}

module.exports = { createDishesController };
