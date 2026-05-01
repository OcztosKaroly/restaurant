process.env.TZ = process.env.TZ || 'Europe/Budapest';

require('dotenv').config();
const mongoose = require('mongoose');
const createApp = require('./app');
const { initializeDatabase } = require('./routes/api');

const app = createApp();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/restaurant';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    try {
      await initializeDatabase();
    } catch (err) {
      console.error('Failed to initialize database:', err);
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
