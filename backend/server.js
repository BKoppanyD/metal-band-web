const path = require('path');
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');

const { testConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const concertRoutes = require('./routes/concertRoutes');
const releaseRoutes = require('./routes/releaseRoutes');
const trackRoutes = require('./routes/trackRoutes');
const productRoutes = require('./routes/productRoutes');
const galleryRoutes = require('./routes/galleryRoutes');
const epkRoutes = require('./routes/epkRoutes');
const pollRoutes = require('./routes/pollRoutes');
const subscriberRoutes = require('./routes/subscriberRoutes');
const messageRoutes = require('./routes/messageRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.set('trust proxy', 1);

app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));

app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.join(__dirname, 'uploads'))
);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'API működik (v2.0).' });
});

app.use('/api/auth', authRoutes);
app.use('/api/concerts', concertRoutes);
app.use('/api/releases', releaseRoutes);
app.use('/api/tracks', trackRoutes);
app.use('/api/products', productRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/epk', epkRoutes);
app.use('/api/poll', pollRoutes);
app.use('/api/subscribers', subscriberRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL adatbázis-kapcsolat sikeresen létrejött.');

    app.listen(PORT, () => {
      console.log(`Backend szerver fut: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Nem sikerült csatlakozni az adatbázishoz:', error.message);
    process.exit(1);
  }
}

startServer();