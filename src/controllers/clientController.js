const { Op } = require('sequelize');
const { SocialAccount, CommentLog } = require('../models');

/**
 * GET /api/client/dashboard
 */
async function getDashboard(req, res) {
  try {
    const clientId = req.user.id;

    const accounts = await SocialAccount.findAll({
      where: { client_id: clientId },
      attributes: ['id'],
    });
    const accountIds = accounts.map((a) => a.id);

    const totalAccounts = accountIds.length;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    let commentsToday = 0;
    let repliesSentToday = 0;

    if (accountIds.length > 0) {
      commentsToday = await CommentLog.count({
        where: {
          social_account_id: { [Op.in]: accountIds },
          created_at: { [Op.gte]: startOfDay },
        },
      });

      repliesSentToday = await CommentLog.count({
        where: {
          social_account_id: { [Op.in]: accountIds },
          created_at: { [Op.gte]: startOfDay },
          reply_sent: true,
        },
      });
    }

    const replyRate = commentsToday > 0 ? Number(((repliesSentToday / commentsToday) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        total_accounts: totalAccounts,
        comments_today: commentsToday,
        reply_rate: replyRate,
      },
      message: 'Dashboard data fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

module.exports = { getDashboard };
