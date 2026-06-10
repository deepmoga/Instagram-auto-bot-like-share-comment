const { sequelize } = require('../config/database');
const Admin = require('./Admin');
const Client = require('./Client');
const SocialAccount = require('./SocialAccount');
const ReplyConfig = require('./ReplyConfig');
const CommentLog = require('./CommentLog');
const WebhookEvent = require('./WebhookEvent');
const Setting = require('./Setting');

// Client hasMany SocialAccounts
Client.hasMany(SocialAccount, { foreignKey: 'client_id', as: 'socialAccounts' });
SocialAccount.belongsTo(Client, { foreignKey: 'client_id', as: 'client' });

// SocialAccount hasOne ReplyConfig
SocialAccount.hasOne(ReplyConfig, { foreignKey: 'social_account_id', as: 'replyConfig' });
ReplyConfig.belongsTo(SocialAccount, { foreignKey: 'social_account_id', as: 'socialAccount' });

// SocialAccount hasMany CommentLogs
SocialAccount.hasMany(CommentLog, { foreignKey: 'social_account_id', as: 'commentLogs' });
CommentLog.belongsTo(SocialAccount, { foreignKey: 'social_account_id', as: 'socialAccount' });

// SocialAccount hasMany WebhookEvents
SocialAccount.hasMany(WebhookEvent, { foreignKey: 'social_account_id', as: 'webhookEvents' });
WebhookEvent.belongsTo(SocialAccount, { foreignKey: 'social_account_id', as: 'socialAccount' });

module.exports = {
  sequelize,
  Admin,
  Client,
  SocialAccount,
  ReplyConfig,
  CommentLog,
  WebhookEvent,
  Setting,
};
