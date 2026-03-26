function createMenusController({
  menusService,
  ensureSeedDataIfCompletelyEmpty,
  parsePaginationParam,
  mongoose,
  DEFAULT_MENU_ITEM_PAGE_SIZE,
}) {
  async function listMenus(req, res) {
    try {
      await ensureSeedDataIfCompletelyEmpty();
      const data = await menusService.listMenus();
      return res.json(data);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch menus', details: err.message });
    }
  }

  async function listRestaurantMenus(req, res) {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.restaurantId)) {
        return res.status(400).json({ error: 'Invalid restaurant id format.' });
      }

      const data = await menusService.listRestaurantMenusByObjectId(req.params.restaurantId);
      return res.json(data);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch restaurant menus', details: err.message });
    }
  }

  async function listRestaurantMenuItems(req, res) {
    try {
      const offset = parsePaginationParam(req.query.offset, 0, 0, 10000);
      const limit = parsePaginationParam(req.query.limit, DEFAULT_MENU_ITEM_PAGE_SIZE, 1, 50);
      if (offset === null || limit === null) {
        return res.status(400).json({
          error: 'Invalid pagination parameters.',
          details: 'offset must be >= 0, limit must be between 1 and 50.',
        });
      }

      const data = await menusService.listRestaurantMenuItems({
        restaurantId: req.params.restaurantId,
        offset,
        limit,
      });

      if (!data) {
        return res.status(404).json({ error: 'Restaurant not found.' });
      }

      return res.json(data);
    } catch (err) {
      return res.status(500).json({
        error: 'Failed to fetch restaurant menu items',
        details: err.message,
      });
    }
  }

  return {
    listMenus,
    listRestaurantMenus,
    listRestaurantMenuItems,
  };
}

module.exports = { createMenusController };
