
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('filters', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      customer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      stages_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      is_ro: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
      },
      warranty_in_months: {
        type: Sequelize.INTEGER,
        defaultValue: 12,
      },
      installation_date: {
        type: Sequelize.DATEONLY,
      },
      purchase_price: {
        type: Sequelize.DECIMAL(10, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(10, 2),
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
      serial_number: {
        type: Sequelize.STRING(100),
        unique: true,
      },
      model: {
        type: Sequelize.STRING(100),
      },
      manufacturing_date: {
        type: Sequelize.DATEONLY,
      },
      country_of_origin: {
        type: Sequelize.STRING(100),
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      notes: {
        type: Sequelize.TEXT,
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
    await queryInterface.dropTable('filters');
  }
};


