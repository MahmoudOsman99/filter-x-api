
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM(
          'filter',
          'candle',
          'spare_part',
          'dispenser',
          'accessory',
          'chemical'
        ),
        allowNull: false,
      },
      sku: {
        type: Sequelize.STRING(100),
        unique: true,
      },
      barcode: {
        type: Sequelize.STRING(100),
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
      purchase_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      selling_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      current_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      minimum_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 5,
      },
      maximum_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 100,
      },
      unit: {
        type: Sequelize.STRING(50),
        defaultValue: 'قطعة',
      },
      weight: {
        type: Sequelize.DECIMAL(8, 3),
      },
      dimensions: {
        type: Sequelize.STRING(100),
      },
      description: {
        type: Sequelize.TEXT,
      },
      specifications: {
        type: Sequelize.TEXT,
      },
      warranty_months: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      country_of_origin: {
        type: Sequelize.STRING(100),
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
    await queryInterface.dropTable('products');
  }
};


