const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

function createUserPreferencesRouter({ mongoose, User, DietaryFlag, Restaurant, cleanText }) {
  const router = express.Router();

  function isObjectId(value) {
    return mongoose.Types.ObjectId.isValid(value);
  }

  async function mapUserPreferences(user) {
    const allFlags = await DietaryFlag.find({}).select('_id key label type').lean();
    const flagById = allFlags.reduce((acc, flag) => {
      acc[String(flag._id)] = {
        id: String(flag._id),
        key: flag.key,
        label: flag.label,
        type: flag.type,
      };
      return acc;
    }, {});

    const favoriteRestaurantIds = Array.isArray(user.preferences?.favoriteRestaurantIds)
      ? user.preferences.favoriteRestaurantIds.map(id => String(id))
      : [];

    const allergyFlagIds = Array.isArray(user.allergyFlagIds)
      ? user.allergyFlagIds.map(id => String(id)).filter(id => flagById[id])
      : [];

    const sensitivityFlagIds = Array.isArray(user.sensitivityFlagIds)
      ? user.sensitivityFlagIds.map(id => String(id)).filter(id => flagById[id])
      : [];

    return {
      favoriteRestaurantIds,
      allergyFlagIds,
      sensitivityFlagIds,
      allFlags: Object.values(flagById),
    };
  }

  // Get user preferences
  router.get('/user/preferences', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const user = await User.findById(req.auth.userId).lean();
      if (!user) {
        return res.status(404).json({ error: 'Felhasználó nem található.' });
      }

      const preferences = await mapUserPreferences(user);
      return res.json(preferences);
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a preferenciákat.', details: err.message });
    }
  });

  // Update user preferences
  router.put('/user/preferences', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { favoriteRestaurantIds = [], allergyFlagIds = [], sensitivityFlagIds = [] } = req.body;

      // Validate favorite restaurant IDs
      if (!Array.isArray(favoriteRestaurantIds)) {
        return res.status(400).json({ error: 'A kedvenc éttermek listájának tömbnek kell lennie.' });
      }

      const cleanedFavoriteIds = [];
      for (const rawId of favoriteRestaurantIds) {
        const id = cleanText(rawId, 64);
        if (!isObjectId(id)) {
          return res.status(400).json({ error: 'Érvénytelen étterem azonosító.' });
        }
        cleanedFavoriteIds.push(id);
      }

      // Validate allergy flag IDs
      if (!Array.isArray(allergyFlagIds)) {
        return res.status(400).json({ error: 'Az allergia zászlók listájának tömbnek kell lennie.' });
      }

      const cleanedAllergyIds = [];
      for (const rawId of allergyFlagIds) {
        const id = cleanText(rawId, 64);
        if (!isObjectId(id)) {
          return res.status(400).json({ error: 'Érvénytelen allergia zászló azonosító.' });
        }
        cleanedAllergyIds.push(id);
      }

      // Validate sensitivity flag IDs
      if (!Array.isArray(sensitivityFlagIds)) {
        return res.status(400).json({ error: 'Az érzékenység zászlók listájának tömbnek kell lennie.' });
      }

      const cleanedSensitivityIds = [];
      for (const rawId of sensitivityFlagIds) {
        const id = cleanText(rawId, 64);
        if (!isObjectId(id)) {
          return res.status(400).json({ error: 'Érvénytelen érzékenység zászló azonosító.' });
        }
        cleanedSensitivityIds.push(id);
      }

      // Verify all IDs exist
      const [restaurantCount, allergyCount, sensitivityCount] = await Promise.all([
        Restaurant.countDocuments({ _id: { $in: cleanedFavoriteIds } }),
        DietaryFlag.countDocuments({ _id: { $in: cleanedAllergyIds }, type: 'allergy' }),
        DietaryFlag.countDocuments({ _id: { $in: cleanedSensitivityIds }, type: 'sensitivity' }),
      ]);

      if (restaurantCount !== cleanedFavoriteIds.length) {
        return res.status(400).json({ error: 'Az egyik étterem nem létezik.' });
      }

      if (allergyCount !== cleanedAllergyIds.length) {
        return res.status(400).json({ error: 'Az egyik allergia zászló nem létezik.' });
      }

      if (sensitivityCount !== cleanedSensitivityIds.length) {
        return res.status(400).json({ error: 'Az egyik érzékenység zászló nem létezik.' });
      }

      const user = await User.findByIdAndUpdate(
        req.auth.userId,
        {
          $set: {
            'preferences.favoriteRestaurantIds': cleanedFavoriteIds,
            allergyFlagIds: cleanedAllergyIds,
            sensitivityFlagIds: cleanedSensitivityIds,
          },
        },
        { new: true }
      ).lean();

      const preferences = await mapUserPreferences(user);
      return res.json(preferences);
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült frissíteni a preferenciákat.', details: err.message });
    }
  });

  return router;
}

module.exports = { createUserPreferencesRouter };
