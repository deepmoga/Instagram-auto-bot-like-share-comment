const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WebhookEvent = sequelize.define(
  'WebhookEvent',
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
    raw_payload: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    processed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'webhook_events',
    timestamps: true,
    underscored: true,
    updatedAt: false,
  }
);

module.exports = WebhookEvent;
