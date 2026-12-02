import { Router, Response } from 'express';
import { inMemoryStore, recordSiteVisit } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

function buildSummary() {
  const timeline = inMemoryStore.visitorTimeline;
  const totalVisitors = timeline.reduce((sum, p) => sum + p.visitors, 0);
  const todayVisitors = timeline[timeline.length - 1]?.visitors ?? 0;
  const prevVisitors = timeline[timeline.length - 2]?.visitors ?? todayVisitors;
  const growthPercent =
    prevVisitors > 0 ? Math.round(((todayVisitors - prevVisitors) / prevVisitors) * 100) : 0;

  return {
    totalVisitors,
    todayVisitors,
    growthPercent,
    timeline,
  };
}

router.get(
  '/visitors',
  asyncHandler(async (_req, res: Response) => {
    res.json({
      success: true,
      data: buildSummary(),
    });
  }),
);

router.post(
  '/visit',
  asyncHandler(async (_req, res: Response) => {
    recordSiteVisit();
    res.status(201).json({
      success: true,
      data: buildSummary(),
    });
  }),
);

export default router;
