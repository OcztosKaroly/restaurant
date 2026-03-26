function buildFlagById(flags) {
  return flags.reduce((acc, flag) => {
    acc[String(flag._id)] = {
      _id: flag._id,
      key: flag.key,
      label: flag.label,
      type: flag.type,
    };
    return acc;
  }, {});
}

function buildIngredientById(ingredients, flagById) {
  return ingredients.reduce((acc, ingredient) => {
    acc[String(ingredient._id)] = {
      _id: ingredient._id,
      name: ingredient.name,
      flags: (ingredient.flagIds || [])
        .map(flagId => flagById[String(flagId)])
        .filter(Boolean),
    };
    return acc;
  }, {});
}

module.exports = {
  buildFlagById,
  buildIngredientById,
};
