const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ReplyConfig = sequelize.define(
  'ReplyConfig',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    social_account_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    language: {
      type: DataTypes.ENUM('punjabi', 'hindi', 'english', 'auto'),
      allowNull: false,
      defaultValue: 'auto',
    },
    tone: {
      type: DataTypes.ENUM('professional', 'friendly', 'casual'),
      allowNull: false,
      defaultValue: 'friendly',
    },
    custom_positive_reply: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    custom_negative_reply: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    auto_like_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    auto_reply_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    hide_spam_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'reply_configs',
    timestamps: true,
    underscored: true,
    updatedAt: false,
  }
);

module.exports = ReplyConfig;
