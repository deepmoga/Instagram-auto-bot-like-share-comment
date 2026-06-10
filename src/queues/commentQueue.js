const Queue = require('bull');
const { redisConfig } = require('../config/redis');
const commentProcessor = require('../services/commentProcessor');
const logger = require('../utils/logger');

const commentQueue = new Queue('comment-processing', { redis: redisConfig });

const CONCURRENCY = 5;

commentQueue.process(CONCURRENCY, async (job) => {
  await commentProcessor.processComment(job.data);
});

commentQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed successfully`);
});

commentQueue.on('failed', (job, err) => {
  logger.error(`Job ${job.id} failed: ${err.message}`);
});

/**
 * Add a comment processing job to the queue.
 * @param {object} webhookPayload
 * @param {number} socialAccountId
 */
async function addCommentJob(webhookPayload, socialAccountId) {
  await commentQueue.add(
    { webhookPayload, socialAccountId },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    }
  );
}

module.exports = { commentQueue, addCommentJob };
