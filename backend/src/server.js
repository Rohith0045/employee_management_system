const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const { inject, errorHandler } = require('express-custom-error');

require('mandatoryenv').load(['DB_URL', 'PORT', 'SECRET']);

const logger = require('./util/logger');
const router = require('./routes/router');

inject();

const app = express();
const { PORT } = process.env;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(logger.dev);
app.use(logger.combined);
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));
app.use(helmet());

app.use('/api', router);

app.use(errorHandler());

app.use('*', (req, res) => {
  res.status(404).json({ status: false, message: 'Endpoint Not Found' });
});

app.listen(PORT, () => console.info('Server listening on port', PORT));