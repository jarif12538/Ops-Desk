const express = require('express');
const router = express.Router();
const {
  createTask,
  getAllTasks,
  getTaskById,
  updateTaskById,
  deleteTaskById,
} = require('../../controllers/TaskCntroller/taskController.js');
const { protect } = require('../../middleware/authMiddleware.js');
const { adminOnly, teamLeaderOrAdmin } = require('../../middleware/roleMiddleware.js');

// Admin & Team Leaders can create tasks; regular users cannot
router.post('/', protect, teamLeaderOrAdmin, createTask);
router.get('/', protect, getAllTasks);
router.get('/:id', protect, getTaskById);
// Any logged-in user can attempt an update (controller handles role-based field restrictions)
router.put('/:id', protect, updateTaskById);
router.patch('/:id/status', protect, updateTaskById);
router.delete('/:id', protect, adminOnly, deleteTaskById);

module.exports = router;