const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/miscController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public — no auth. Must be registered before router.use(protect) below,
// since the Login page needs the company name/logo before anyone has a token.
router.get('/settings/public', ctrl.getPublicSettings);

router.use(protect);

// Meetings
router.get('/meetings', ctrl.getMeetings);
router.post('/meetings', ctrl.createMeeting);
router.put('/meetings/:id', ctrl.updateMeeting);
router.patch('/meetings/:id/cancel', ctrl.cancelMeeting);

// Communications
router.get('/communications', ctrl.getCommunications);
router.post('/communications', ctrl.createCommunication);

// Contacts
router.get('/contacts', ctrl.getContacts);
router.post('/contacts', ctrl.createContact);
router.delete('/contacts/:id', ctrl.deleteContact);

// Documents
router.get('/documents', ctrl.getDocuments);
router.post('/documents', upload.single('file'), ctrl.uploadDocument);
router.delete('/documents/:id', ctrl.deleteDocument);

// Notifications
router.get('/notifications', ctrl.getNotifications);
router.patch('/notifications/:id/read', ctrl.markNotificationRead);
router.patch('/notifications/read-all', ctrl.markAllRead);

// Settings
router.get('/settings', ctrl.getSettings);
router.put('/settings', ctrl.updateSettings);
router.post('/settings/logo', upload.single('logo'), ctrl.uploadLogo);
router.get('/settings/backup', ctrl.downloadBackup);

// Activity Logs
router.get('/activity-logs', ctrl.getActivityLogs);

// Reports
router.get('/reports/:type', ctrl.getReport);

module.exports = router;
