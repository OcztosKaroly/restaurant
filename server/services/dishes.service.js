const { buildFlagById, buildIngredientById } = require('./catalog-mapping.service');

function createDishesService({
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  ACTIVE_OR_MISSING_QUERY,
}) {
  async function listDishes({ offset, limit }) {
    const [menus, restaurants, dishes, ingredients, flags] = await Promise.all([
      RestaurantMenu.find(ACTIVE_OR_MISSING_QUERY).lean(),
      Restaurant.find(ACTIVE_OR_MISSING_QUERY).select('_id name').lean(),
      Dish.find({}).lean(),
      Ingredient.find({}).lean(),
      DietaryFlag.find({}).lean(),
    ]);

    const restaurantById = restaurants.reduce((acc, restaurant) => {
      acc[String(restaurant._id)] = restaurant;
      return acc;
    }, {});

    const flagById = buildFlagById(flags);
    const ingredientById = buildIngredientById(ingredients, flagById);

    const dishUsageRestaurantsById = new Map();

    for (const menu of menus) {
      const restaurant = restaurantById[String(menu.restaurantId)];
      if (!restaurant) {
        continue;
      }

      for (const dishId of menu.items || []) {
        const dishKey = String(dishId);
        if (!dishUsageRestaurantsById.has(dishKey)) {
          dishUsageRestaurantsById.set(dishKey, new Map());
        }

        const restaurantsForDish = dishUsageRestaurantsById.get(dishKey);
        restaurantsForDish.set(String(restaurant._id), {
          id: String(restaurant._id),
          name: restaurant.name,
        });
      }
    }

    const visibleDishes = dishes
      .filter(dish => dishUsageRestaurantsById.has(String(dish._id)))
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

    const pageDishes = visibleDishes.slice(offset, offset + limit);
    const items = pageDishes.map(dish => {
      const dishRestaurants = Array.from(dishUsageRestaurantsById.get(String(dish._id)).values())
        .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

      const ingredientList = (dish.ingredientIds || [])
        .map(ingredientId => ingredientById[String(ingredientId)])
        .filter(Boolean)
        .map(ingredient => ({
          id: String(ingredient._id),
          name: ingredient.name,
        }));

      const dietaryFlagsById = new Map();
      for (const ingredient of (dish.ingredientIds || []).map(ingredientId => ingredientById[String(ingredientId)]).filter(Boolean)) {
        for (const flag of ingredient.flags || []) {
          dietaryFlagsById.set(String(flag._id), {
            id: String(flag._id),
            key: flag.key,
            label: flag.label,
            type: flag.type,
          });
        }
      }

      return {
        id: String(dish._id),
        name: dish.name,
        description: dish.description || '',
        imageUrl: typeof dish.imageUrl === 'string' ? dish.imageUrl : '',
        category: dish.category || 'foetel',
        fixedPrice: Number(dish.price || 0),
        prepTimeMinutes: Number(dish.prepTimeMinutes || 15),
        ingredients: ingredientList,
        dietaryFlags: Array.from(dietaryFlagsById.values()).sort((a, b) => a.label.localeCompare(b.label, 'hu')),
        restaurants: dishRestaurants,
        usageCount: dishRestaurants.length,
      };
    });

    const nextOffset = offset + items.length;

    return {
      items,
      total: visibleDishes.length,
      offset,
      limit,
      hasMore: nextOffset < visibleDishes.length,
      nextOffset,
    };
  }

  return {
    listDishes,
  };
}

module.exports = { createDishesService };
