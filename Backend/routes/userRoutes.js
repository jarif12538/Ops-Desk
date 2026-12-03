const express = require('express');
const router = express.Router();
const {
  createUser,
  getAllUsers,
  getUserById,
  getUserByUsername,
  updateUserById,
  toggleUserActive,
  deleteUserById,
  getAllDepartments,
} = require('../controllers/userController.js');
const { protect } = require('../middleware/authMiddleware.js');
const { adminOnly } = require('../middleware/roleMiddleware.js');

router.post('/', protect, adminOnly, createUser);
router.get('/', protect, adminOnly, getAllUsers);
router.get('/departments', protect, adminOnly, getAllDepartments);
router.get('/username/:username', protect, adminOnly, getUserByUsername);
router.get('/:id', protect, adminOnly, getUserById);
router.put('/:id', protect, adminOnly, updateUserById);
router.patch('/:id/toggle-active', protect, adminOnly, toggleUserActive);
router.delete('/:id', protect, adminOnly, deleteUserById);

module.exports = router;