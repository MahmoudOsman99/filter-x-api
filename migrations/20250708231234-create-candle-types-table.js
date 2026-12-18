
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('candle_types', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
       imageUrl: {
            type: Sequelize.TEXT,
            allowNull: true,
          },
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      origin_country: {
        type: Sequelize.ENUM(
          'egypt',
          'china',
          'europ',
          'taiwan',
          'turky',
          'thailand'
        ),
        allowNull: false,
      },
      replacement_months: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      is_for_ro_only: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      tds_threshold: {
        type: Sequelize.INTEGER,
      },
      purchase_price: {
        type: Sequelize.DECIMAL(8, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(8, 2),
      },
      current_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
      },
      minimum_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 5,
      },
      supplier_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'suppliers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      supplier_product_code: {
        type: Sequelize.STRING(100),
      },
      description: {
        type: Sequelize.TEXT,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('candle_types');
  }
};


