import { Router } from 'express';
import { uploadImageMiddleware, uploadParticipantFileMiddleware } from '../lib/upload.js';

const router = Router();

router.post('/image', uploadImageMiddleware.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided.' });
    return;
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

router.post(
  '/participant-file',
  uploadParticipantFileMiddleware.single('file'),
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided.' });
      return;
    }
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      originalName: req.file.originalname,
      size: req.file.size,
    });
  }
);

export default router;
