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
      image_url: {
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
        type: Sequelize.DECIMAL(10, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(10, 2),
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
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['position'],
      type: 'check',
      name: 'candle_types_position_check',
      where: {
        position: {
          [Sequelize.Op.gte]: 1,
        },
      },
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['replacement_months'],
      type: 'check',
      name: 'candle_types_replacement_months_check',
      where: {
        replacement_months: {
          [Sequelize.Op.gte]: 1,
        },
      },
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['current_stock'],
      type: 'check',
      name: 'candle_types_current_stock_check',
      where: {
        current_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['minimum_stock'],
      type: 'check',
      name: 'candle_types_minimum_stock_check',
      where: {
        minimum_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['purchase_price'],
      type: 'check',
      name: 'candle_types_purchase_price_check',
      where: Sequelize.or(
        { purchase_price: null },
        { purchase_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });

    await queryInterface.addConstraint('candle_types', {
      fields: ['selling_price'],
      type: 'check',
      name: 'candle_types_selling_price_check',
      where: Sequelize.or(
        { selling_price: null },
        { selling_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeConstraint('candle_types', 'candle_types_selling_price_check').catch(() => {});
    await queryInterface.removeConstraint('candle_types', 'candle_types_purchase_price_check').catch(() => {});
    await queryInterface.removeConstraint('candle_types', 'candle_types_minimum_stock_check').catch(() => {});
    await queryInterface.removeConstraint('candle_types', 'candle_types_current_stock_check').catch(() => {});
    await queryInterface.removeConstraint('candle_types', 'candle_types_replacement_months_check').catch(() => {});
    await queryInterface.removeConstraint('candle_types', 'candle_types_position_check').catch(() => {});
    await queryInterface.dropTable('candle_types');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_candle_types_origin_country";');
  },
};