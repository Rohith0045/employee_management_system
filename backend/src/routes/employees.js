const router = require('express').Router();
const { ObjectID } = require('mongodb');
const { getDbo } = require('../models/database');
const auth = require('../middleware/auth');

function buildEmployeeQuery(query) {
  const filter = {};
  if (query.department) {
    filter.department = query.department;
  }
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { title: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.minSalary || query.maxSalary) {
    filter.salary = {};
    if (query.minSalary) filter.salary.$gte = Number(query.minSalary);
    if (query.maxSalary) filter.salary.$lte = Number(query.maxSalary);
  }
  return filter;
}

function validateEmployeePayload(payload) {
  const errors = [];
  if (!payload.name || typeof payload.name !== 'string') errors.push('name');
  if (!payload.email || typeof payload.email !== 'string') errors.push('email');
  if (!payload.department || typeof payload.department !== 'string') errors.push('department');
  if (!payload.title || typeof payload.title !== 'string') errors.push('title');
  if (payload.salary === undefined || Number.isNaN(Number(payload.salary))) errors.push('salary');
  return errors;
}

router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const dbo = await getDbo();
    const query = buildEmployeeQuery(req.query);
    const employees = await dbo.collection('employees').find(query).toArray();
    return res.status(200).json({ status: true, data: employees, total: employees.length });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const errors = validateEmployeePayload(req.body);
    if (errors.length) {
      return res.status(400).json({ status: false, message: `Missing or invalid fields: ${errors.join(', ')}` });
    }

    const dbo = await getDbo();
    const employee = {
      name: req.body.name.trim(),
      email: req.body.email.toLowerCase().trim(),
      department: req.body.department.trim(),
      title: req.body.title.trim(),
      salary: Number(req.body.salary),
      hiredAt: new Date(),
    };

    const result = await dbo.collection('employees').insertOne(employee);
    return res.status(201).json({ status: true, message: 'Employee created', data: { id: result.insertedId, ...employee } });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!ObjectID.isValid(id)) {
      return res.status(400).json({ status: false, message: 'Invalid employee id' });
    }

    const updates = {};
    const allowed = ['name', 'email', 'department', 'title', 'salary'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = field === 'salary' ? Number(req.body[field]) : String(req.body[field]).trim();
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ status: false, message: 'No valid fields provided for update' });
    }

    const dbo = await getDbo();
    const result = await dbo.collection('employees').findOneAndUpdate(
      { _id: new ObjectID(id) },
      { $set: updates },
      { returnOriginal: false }
    );

    if (!result.value) {
      return res.status(404).json({ status: false, message: 'Employee not found' });
    }

    return res.status(200).json({ status: true, message: 'Employee updated', data: result.value });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!ObjectID.isValid(id)) {
      return res.status(400).json({ status: false, message: 'Invalid employee id' });
    }

    const dbo = await getDbo();
    const result = await dbo.collection('employees').deleteOne({ _id: new ObjectID(id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ status: false, message: 'Employee not found' });
    }

    return res.status(200).json({ status: true, message: 'Employee deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
