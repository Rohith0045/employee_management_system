const router = require('express').Router();
const { getDbo } = require('../models/database');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const dbo = await getDbo();
    const departments = await dbo.collection('employees').distinct('department');
    return res.status(200).json({ status: true, data: departments });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
