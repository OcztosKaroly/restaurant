const { buildFlagById, buildIngredientById } = require('./catalog-mapping.service');

function createDishesService({
  Restaurant,
  RestaurantMenu,
  Ingredient,
  DietaryFlag,
  getRestaurantPublicSlug,
  ACTIVE_OR_MISSING_QUERY,
}) {
  async function listDishes({ offset, limit }) {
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

    const groupedDishes = new Map();

    for (const menu of menus) {
      const restaurant = restaurantById[String(menu.restaurantId)];
      if (!restaurant) {
        continue;
      }

      for (const item of menu.items || []) {
        const key = item.name.trim().toLowerCase();
        if (!groupedDishes.has(key)) {
          groupedDishes.set(key, {
            id: key,
            name: item.name,
            description: item.description || '',
            category: item.category || 'foetel',
            fixedPrice: item.price,
            prepTimeMinutes: item.prepTimeMinutes || 15,
            ingredientsById: new Map(),
            flagsById: new Map(),
            restaurantsById: new Map(),
          });
        }

        const dish = groupedDishes.get(key);
        dish.fixedPrice = Math.min(dish.fixedPrice, item.price);
        dish.prepTimeMinutes = Math.min(dish.prepTimeMinutes, item.prepTimeMinutes || 15);

        dish.restaurantsById.set(String(restaurant._id), {
          id: getRestaurantPublicSlug(restaurant),
          slug: getRestaurantPublicSlug(restaurant),
          name: restaurant.name,
        });

        for (const ingredientId of item.ingredientIds || []) {
          const ingredient = ingredientById[String(ingredientId)];
          if (!ingredient) {
            continue;
          }
          dish.ingredientsById.set(String(ingredient._id), {
            id: ingredient._id,
            name: ingredient.name,
          });

          for (const flag of ingredient.flags) {
            dish.flagsById.set(String(flag._id), {
              id: flag._id,
              key: flag.key,
              label: flag.label,
              type: flag.type,
            });
          }
        }
      }
    }

    const dishes = Array.from(groupedDishes.values())
      .map(dish => ({
        id: dish.id,
        name: dish.name,
        description: dish.description,
        category: dish.category,
        fixedPrice: dish.fixedPrice,
        prepTimeMinutes: dish.prepTimeMinutes,
        ingredients: Array.from(dish.ingredientsById.values()).sort((a, b) => a.name.localeCompare(b.name, 'hu')),
        dietaryFlags: Array.from(dish.flagsById.values()).sort((a, b) => a.label.localeCompare(b.label, 'hu')),
        restaurants: Array.from(dish.restaurantsById.values()).sort((a, b) => a.name.localeCompare(b.name, 'hu')),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

    const page = dishes.slice(offset, offset + limit);
    const nextOffset = offset + page.length;

    return {
      items: page,
      total: dishes.length,
      offset,
      limit,
      hasMore: nextOffset < dishes.length,
      nextOffset,
    };
  }

  return {
    listDishes,
  };
}

module.exports = { createDishesService };
