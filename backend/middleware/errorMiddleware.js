const multer = require('multer');

function notFound(req, res, next) {
  const error = new Error(`Nem található végpont: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(err, req, res, next) {
  console.error('[API HIBA]:', err.message);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'A feltöltött fájl meghaladja a megengedett maximális méretet.'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        message: 'Túl sok fájl vagy nem megfelelő fájmező érkezett.'
      });
    }
    return res.status(400).json({
      message: `Fájlfeltöltési hiba: ${err.message}`
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'Ez az adat már létezik az adatbázisban.'
    });
  }

  const statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  return res.status(statusCode).json({
    message: err.message || 'Belső szerverhiba történt.'
  });
}

module.exports = { notFound, errorHandler };