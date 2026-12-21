'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const VisitAttachment = sequelize.define(
  'VisitAttachment',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    visit_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    assignment_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    uploaded_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    storage_provider: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'supabase',
    },
    bucket_name: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    object_key: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    public_url: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    mime_type: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    file_size: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    caption: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'visit_attachments',
    underscored: true,
    timestamps: true,
  }
);

module.exports = VisitAttachment;