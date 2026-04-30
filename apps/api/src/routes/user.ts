import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User, UserPreference, Document } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// PATCH /api/user/profile - Update name
router.patch('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const user = await User.findByPk(req.user!.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.name = name;
    await user.save();

    res.json({ message: 'Profile updated', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /api/user/change-password
router.post('/change-password', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'All fields required' });

    const user = await User.findByPk(req.user!.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password incorrect' });

    user.password_hash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// POST /api/user/notifications - Save preferences
router.post('/notifications', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { email_on_complete, weekly_summary } = req.body;
    
    let [prefs] = await UserPreference.findOrCreate({
      where: { user_id: req.user!.id },
      defaults: {
        user_id: req.user!.id,
        email_on_complete: true,
        weekly_summary: false
      }
    });

    if (email_on_complete !== undefined) prefs.email_on_complete = email_on_complete;
    if (weekly_summary !== undefined) prefs.weekly_summary = weekly_summary;
    
    await prefs.save();

    res.json({ message: 'Preferences saved', preferences: prefs });
  } catch (err) {
    console.error('Notification save error:', err);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
});

// DELETE /api/documents/all - Clear user documents
router.delete('/documents/all', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await Document.destroy({ where: { user_id: req.user!.id } });
    res.json({ message: 'All documents deleted' });
  } catch (err) {
    console.error('Delete all docs error:', err);
    res.status(500).json({ error: 'Failed to delete documents' });
  }
});

// DELETE /api/user/account - Delete entire account
router.delete('/account', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    // cascade deletion should handle Documents, Preferences, Clauses, etc.
    await User.destroy({ where: { id: req.user!.id } });
    res.json({ message: 'Account deleted' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
