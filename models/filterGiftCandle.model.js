'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const FilterGiftCandle = sequelize.define(
  'FilterGiftCandle',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    client_filter_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    candle_type_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    stage_number: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    replacement_months: {
      type: DataTypes.DECIMAL(4, 1),
      allowNull: true,
    },
    delivery_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'pending_pickup',
      validate: {
        isIn: [['pending_pickup', 'delivered', 'cancelled']],
      },
    },
    delivered_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'filter_gift_candles',
    underscored: true,
    timestamps: true,
  }
);

module.exports = FilterGiftCandle;