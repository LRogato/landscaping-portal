const express = require('express');
const bcrypt  = require('bcryptjs');
const { getUsers, getUser, getUserByEmail, createUser, updateUser } = require('../store');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', requireAdmin, (_req, res) => {
  res.json(getUsers());
});

router.get('/:id', (req, res) => {
  const targetId = parseInt(req.params.id);
  if (req.user.role !== 'admin' && req.user.id !== targetId) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const user = getUser(targetId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.post('/', requireAdmin, (req, res) => {
  const { name, email, password, role = 'employee', phone, position, hire_date, avatar_color } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (getUserByEmail(email)) {
    return res.status(409).json({ error: 'Email already in use' });
  }

  const user = createUser({
    name, email, role, phone, position, hire_date, avatar_color,
    password_hash: bcrypt.hashSync(password, 10),
  });
  res.status(201).json(user);
});

router.put('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  if (!getUser(id)) return res.status(404).json({ error: 'User not found' });

  const { email } = req.body;
  if (email) {
    const existing = getUserByEmail(email);
    if (existing && existing.id !== id) {
      return res.status(409).json({ error: 'Email already in use' });
    }
  }

  const updated = updateUser(id, req.body);
  res.json(updated);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot deactivate your own account' });
  }
  if (!getUser(id)) return res.status(404).json({ error: 'User not found' });
  updateUser(id, { active: 0 });
  res.json({ message: 'User deactivated successfully' });
});

module.exports = router;
