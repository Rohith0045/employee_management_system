const jwt = require('jsonwebtoken');
const { getDbo } = require('../models/database');

const SECRET = process.env.SECRET;

module.exports = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : req.cookies?.token;

  if (!token) {
    return res.status(401).json({ status: false, message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, SECRET);
    const dbo = await getDbo();
    const user = await dbo.collection('admins').findOne({ _id: new require('mongodb').ObjectID(payload.userId) });

    if (!user) {
      return res.status(401).json({ status: false, message: 'Authentication required' });
    }

    req.user = {
      id: user._id.toHexString(),
      email: user.email,
      name: user.name,
    };

    next();
  } catch (error) {
    return res.status(401).json({ status: false, message: 'Invalid or expired authentication token' });
  }
};
