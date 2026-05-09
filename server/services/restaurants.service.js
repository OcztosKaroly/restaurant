function createRestaurantsService({
  Restaurant,
  RestaurantMenu,
  mapRestaurantToPublicDto,
  resolveRestaurantFromParam,
  ACTIVE_OR_MISSING_QUERY,
}) {
  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  async function createRestaurant(payload) {
    const safePayload = payload && typeof payload === 'object' ? { ...payload } : {};
    const nextName = typeof safePayload.name === 'string' ? safePayload.name.trim() : '';

    if (nextName.length < 2) {
      throw new Error('Az étterem neve legalább 2 karakter legyen.');
    }

    const duplicateByName = await Restaurant.findOne({
      name: { $regex: `^${escapeRegExp(nextName)}$`, $options: 'i' },
    }).select('_id').lean();

    if (duplicateByName) {
      throw new Error('Már létezik ilyen nevű étterem.');
    }

    safePayload.name = nextName;
    const created = await Restaurant.create(safePayload);
    await RestaurantMenu.create({
      restaurantId: created._id,
      items: [],
    });
    return created;
  }

  async function listRestaurants({ offset, limit }) {
    const [restaurants, total] = await Promise.all([
      Restaurant.find(ACTIVE_OR_MISSING_QUERY)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Restaurant.countDocuments(ACTIVE_OR_MISSING_QUERY),
    ]);

    return {
      items: restaurants.map(mapRestaurantToPublicDto),
      total,
    };
  }

  async function getRestaurantById(id) {
    const restaurant = await resolveRestaurantFromParam(id);
    if (!restaurant) {
      return null;
    }

    return mapRestaurantToPublicDto(restaurant.toObject());
  }

  return {
    createRestaurant,
    listRestaurants,
    getRestaurantById,
  };
}

module.exports = { createRestaurantsService };
