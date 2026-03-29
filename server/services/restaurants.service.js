function createRestaurantsService({
  Restaurant,
  mapRestaurantToPublicDto,
  resolveRestaurantFromParam,
  ACTIVE_OR_MISSING_QUERY,
}) {
  async function createRestaurant(payload) {
    return Restaurant.create(payload);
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
