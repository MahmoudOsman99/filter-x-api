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
      serial_number: {
        type: Sequelize.STRING(100),
        unique: true,
      },
      model: {
        type: Sequelize.STRING(100),
      },
      country_of_origin: {
        type: Sequelize.STRING(100),
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      description: {
        type: Sequelize.TEXT,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addConstraint('filters', {
      fields: ['stages_count'],
      type: 'check',
      name: 'filters_stages_count_check',
      where: {
        stages_count: {
          [Sequelize.Op.gte]: 1,
        },
      },
    });

    await queryInterface.addConstraint('filters', {
      fields: ['warranty_in_months'],
      type: 'check',
      name: 'filters_warranty_months_check',
      where: {
        warranty_in_months: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('filters', {
      fields: ['purchase_price'],
      type: 'check',
      name: 'filters_purchase_price_check',
      where: Sequelize.or(
        { purchase_price: null },
        { purchase_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });

    await queryInterface.addConstraint('filters', {
      fields: ['selling_price'],
      type: 'check',
      name: 'filters_selling_price_check',
      where: Sequelize.or(
        { selling_price: null },
        { selling_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeConstraint('filters', 'filters_selling_price_check').catch(() => {});
    await queryInterface.removeConstraint('filters', 'filters_purchase_price_check').catch(() => {});
    await queryInterface.removeConstraint('filters', 'filters_warranty_months_check').catch(() => {});
    await queryInterface.removeConstraint('filters', 'filters_stages_count_check').catch(() => {});
    await queryInterface.dropTable('filters');
  },
};