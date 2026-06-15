const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger-output.json');
const connectDB = require('./config/db');
const passport = require('./config/passport');
const errorHandler = require('./middleware/error');

dotenv.config();

// Connect to database
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Passport
app.use(passport.initialize());

// Routes
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/weather', require('./routes/weather'));
app.use('/api/places', require('./routes/places'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/packing-templates', require('./routes/packingTemplates'));

app.get('/', (req, res) => {
  res.send('Smart Travel Planner API is running');
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
