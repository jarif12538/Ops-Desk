const express = require('express');
const router = express.Router();
const {
  createAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,
  togglePin,
  deleteAnnouncement,
} = require('../../controllers/AnnouncementController/announcementController.js');
const { protect } = require('../../middleware/authMiddleware.js');
const { adminOnly } = require('../../middleware/roleMiddleware.js');

router.post('/', protect, adminOnly, createAnnouncement);
router.get('/', protect, getAllAnnouncements);
router.get('/:id', protect, getAnnouncementById);
router.patch('/:id/pin', protect, adminOnly, togglePin);
router.delete('/:id', protect, adminOnly, deleteAnnouncement);

module.exports = router;
