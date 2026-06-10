const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CommentLog = sequelize.define(
  'CommentLog',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    social_account_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    comment_id: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    commenter_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    comment_text: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    comment_type: {
      type: DataTypes.ENUM('positive', 'negative', 'question', 'image_gif', 'spam'),
      allowNull: true,
    },
    sentiment_score: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    reply_sent: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    reply_text: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    liked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    hidden: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    processing_time_ms: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'comment_logs',
    timestamps: true,
    underscored: true,
    updatedAt: false,
  }
);

module.exports = CommentLog;
