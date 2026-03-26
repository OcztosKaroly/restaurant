const { buildFlagById, buildIngredientById } = require('./catalog-mapping.service');

function createMenusService({
  Restaurant,
  RestaurantMenu,
  Ingredient,
  DietaryFlag,
  resolveRestaurantFromParam,
  isActiveOrMissing,
  getRestaurantPublicSlug,
  ACTIVE_OR_MISSING_QUERY,
}) {
  async function listMenus() {
    const menus = await RestaurantMenu.find(ACTIVE_OR_MISSING_QUERY).lean();
    const restaurants = await Restaurant.find(ACTIVE_OR_MISSING_QUERY).select('_id name slug').lean();
    const ingredients = await Ingredient.find({}).lean();
    const flags = await DietaryFlag.find({}).lean();

    const restaurantById = restaurants.reduce((acc, restaurant) => {
      acc[String(restaurant._id)] = restaurant;
      return acc;
    }, {});

    const flagById = buildFlagById(flags);
    const ingredientById = buildIngredientById(ingredients, flagById);

    return menus
      .filter(menu => restaurantById[String(menu.restaurantId)])
      .map(menu => ({
        _id: menu._id,
        restaurant: {
          id: getRestaurantPublicSlug(restaurantById[String(menu.restaurantId)]),
          slug: getRestaurantPublicSlug(restaurantById[String(menu.restaurantId)]),
          name: restaurantById[String(menu.restaurantId)].name,
        },
        name: menu.name,
        isActive: menu.isActive,
        items: (menu.items || []).map(item => ({
          _id: item._id,
          name: item.name,
          description: item.description,
          price: item.price,
          prepTimeMinutes: item.prepTimeMinutes,
          category: item.category,
          isAvailable: item.isAvailable,
          ingredients: (item.ingredientIds || [])
            .map(ingredientId => ingredientById[String(ingredientId)])
            .filter(Boolean),
        })),
      }));
  }

  async function listRestaurantMenusByObjectId(restaurantId) {
    return RestaurantMenu.find({
      restaurantId,
      ...ACTIVE_OR_MISSING_QUERY,
    }).lean();
  }

  async function listRestaurantMenuItems({ restaurantId, offset, limit }) {
    const restaurant = await resolveRestaurantFromParam(restaurantId);
    if (!isActiveOrMissing(restaurant)) {
      return null;
    }

    const [menus, ingredients, flags] = await Promise.all([
      RestaurantMenu.find({ restaurantId: restaurant._id, ...ACTIVE_OR_MISSING_QUERY }).lean(),
      Ingredient.find({}).lean(),
      DietaryFlag.find({}).lean(),
    ]);

    const flagById = buildFlagById(flags);
    const ingredientById = buildIngredientById(ingredients, flagById);

    const allItems = menus
      .flatMap(menu =>
        (menu.items || []).map(item => ({
          _id: item._id,
          menuId: menu._id,
          menuName: menu.name,
          name: item.name,
          description: item.description || '',
          price: item.price,
          prepTimeMinutes: item.prepTimeMinutes || 15,
          category: item.category || 'foetel',
          isAvailable: item.isAvailable !== false,
          ingredients: (item.ingredientIds || [])
            .map(ingredientId => ingredientById[String(ingredientId)])
            .filter(Boolean),
        }))
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

    const total = allItems.length;
    const items = allItems.slice(offset, offset + limit);

    return {
      items,
      total,
      offset,
      limit,
      hasMore: offset + items.length < total,
      nextOffset: offset + items.length,
    };
  }

  return {
    listMenus,
    listRestaurantMenusByObjectId,
    listRestaurantMenuItems,
  };
}

module.exports = { createMenusService };
