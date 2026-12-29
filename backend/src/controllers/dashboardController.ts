import type { Request, Response, NextFunction } from 'express';
import { getDashboardStats } from '../services/dashboardService';
import { listUserActivity } from '../services/activityService';

export async function getStats(req: Request, res: Response, next: NextFunction) {
  try {
    const stats = await getDashboardStats(req.user!.id);
    res.json(stats);
  } catch (err) {
    next(err);
  }
}

export async function getActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 40;
    const activities = await listUserActivity(req.user!.id, Number.isFinite(limit) ? limit : 40);
    res.json({ activities });
  } catch (err) {
    next(err);
  }
}
