
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('spare_parts', {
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
        type: Sequelize.ENUM('sensor', 'pump', 'transformer', 'other'),
        allowNull: false,
      },
      origin_country: {
        type: Sequelize.ENUM('china', 'taiwan', 'india'),
      },
      specifications: {
        type: Sequelize.TEXT,
      },
      purchase_price: {
        type: Sequelize.DECIMAL(8, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(8, 2),
      },
      current_stock: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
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
      warranty_months: {
        type: Sequelize.INTEGER,
        defaultValue: 6,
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
    await queryInterface.dropTable('spare_parts');
  }
};


