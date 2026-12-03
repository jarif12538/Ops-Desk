const express = require('express');
const router = express.Router();
const {
  createGroup,
  getAllGroups,
  getGroupById,
  updateGroup,
  assignTeamLeader,
  addMember,
  removeMember,
  deleteGroup,
} = require('../../controllers/GroupController/groupController.js');
const { protect } = require('../../middleware/authMiddleware.js');
const { adminOnly, teamLeaderOrAdmin } = require('../../middleware/roleMiddleware.js');

router.post('/', protect, adminOnly, createGroup);
router.get('/', protect, teamLeaderOrAdmin, getAllGroups);
router.get('/:id', protect, teamLeaderOrAdmin, getGroupById);
router.put('/:id', protect, adminOnly, updateGroup);
router.patch('/:id/team-leader', protect, adminOnly, assignTeamLeader);
router.post('/:id/members', protect, adminOnly, addMember);
router.delete('/:id/members/:userId', protect, adminOnly, removeMember);
router.delete('/:id', protect, adminOnly, deleteGroup);

module.exports = router;
