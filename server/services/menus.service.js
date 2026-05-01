const { buildFlagById, buildIngredientById } = require('./catalog-mapping.service');

function createMenusService({
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  resolveRestaurantFromParam,
  isActiveOrMissing,
  ACTIVE_OR_MISSING_QUERY,
}) {
  async function buildDishLookup(dishIds) {
    const normalizedDishIds = Array.from(new Set((dishIds || []).map(id => String(id)).filter(Boolean)));
    if (normalizedDishIds.length === 0) {
      return {};
    }

    const [dishes, ingredients, flags] = await Promise.all([
      Dish.find({ _id: { $in: normalizedDishIds } }).lean(),
      Ingredient.find({}).lean(),
      DietaryFlag.find({}).lean(),
    ]);

    const flagById = buildFlagById(flags);
    const ingredientById = buildIngredientById(ingredients, flagById);

    return dishes.reduce((acc, dish) => {
      acc[String(dish._id)] = {
        _id: dish._id,
        name: dish.name,
        description: dish.description || '',
        price: Number(dish.price || 0),
        prepTimeMinutes: Number(dish.prepTimeMinutes || 15),
        category: dish.category || 'foetel',
        imageUrl: typeof dish.imageUrl === 'string' && dish.imageUrl ? dish.imageUrl : undefined,
        ingredients: (dish.ingredientIds || [])
          .map(ingredientId => ingredientById[String(ingredientId)])
          .filter(Boolean),
      };
      return acc;
    }, {});
  }

  async function listMenus() {
    const [menus, restaurants] = await Promise.all([
      RestaurantMenu.find(ACTIVE_OR_MISSING_QUERY).lean(),
      Restaurant.find(ACTIVE_OR_MISSING_QUERY).select('_id name').lean(),
    ]);

    const restaurantById = restaurants.reduce((acc, restaurant) => {
      acc[String(restaurant._id)] = restaurant;
      return acc;
    }, {});

    const allDishIds = menus.flatMap(menu => (menu.items || []).map(item => String(item)));
    const dishById = await buildDishLookup(allDishIds);

    return menus
      .filter(menu => restaurantById[String(menu.restaurantId)])
      .map(menu => ({
        _id: menu._id,
        restaurant: {
          id: String(restaurantById[String(menu.restaurantId)]._id),
          name: restaurantById[String(menu.restaurantId)].name,
        },
        items: (menu.items || [])
          .map(dishId => dishById[String(dishId)])
          .filter(Boolean),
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

    const menus = await RestaurantMenu.find({ restaurantId: restaurant._id, ...ACTIVE_OR_MISSING_QUERY }).lean();
    const allDishIds = menus.flatMap(menu => (menu.items || []).map(item => String(item)));
    const dishById = await buildDishLookup(allDishIds);

    const allItems = menus
      .flatMap(menu =>
        (menu.items || []).map(dishId => {
          const dish = dishById[String(dishId)];
          if (!dish) {
            return null;
          }

          return {
            _id: dish._id,
            menuId: menu._id,
            menuName: 'Étlap',
            name: dish.name,
            description: dish.description,
            price: dish.price,
            prepTimeMinutes: dish.prepTimeMinutes,
            category: dish.category,
            imageUrl: dish.imageUrl,
            ingredients: dish.ingredients,
          };
        })
      )
      .filter(Boolean)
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
