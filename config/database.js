'use strict';

const { Sequelize } = require('sequelize');

const isProduction = process.env.NODE_ENV === 'production';
const useSsl =
  process.env.DB_SSL === 'true' ||
  (isProduction && process.env.DB_SSL !== 'false');

const commonOptions = {
  dialect: 'postgres',
  port: Number(process.env.DB_PORT) || 5432,
  logging: false,
  // logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  define: {
    underscored: true,
  },
  pool: {
    max: Number(process.env.DB_POOL_MAX) || 10,
    min: Number(process.env.DB_POOL_MIN) || 0,
    acquire: 30000,
    idle: 10000,
  },
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
          },
        },
      }
    : {}),
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, commonOptions)
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        ...commonOptions,
        host: process.env.DB_HOST || 'localhost',
      }
    );

module.exports = sequelize;