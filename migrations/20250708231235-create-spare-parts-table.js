'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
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
      image_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      category: {
        type: Sequelize.ENUM(
          'high_pressure',
          'low_pressure',
          'four_way',
          'pump',
          'tank',
          'faucet',
          'fitting',
          'adaptor',
          'other'
        ),
        allowNull: false,
      },
      country_of_origin: {
        type: Sequelize.ENUM('china', 'taiwan', 'india', 'turky', 'egypt', 'other'),
      },
      specifications: {
        type: Sequelize.TEXT,
      },
      description: {
        type: Sequelize.TEXT,
      },
      purchase_price: {
        type: Sequelize.DECIMAL(10, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(10, 2),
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
      warranty_months: {
        type: Sequelize.INTEGER,
        defaultValue: 6,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      notes: {
            type: Sequelize.TEXT,
            comment: "ملاحظات",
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

    await queryInterface.addConstraint('spare_parts', {
      fields: ['current_stock'],
      type: 'check',
      name: 'spare_parts_current_stock_check',
      where: {
        current_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('spare_parts', {
      fields: ['minimum_stock'],
      type: 'check',
      name: 'spare_parts_minimum_stock_check',
      where: {
        minimum_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('spare_parts', {
      fields: ['warranty_months'],
      type: 'check',
      name: 'spare_parts_warranty_months_check',
      where: {
        warranty_months: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('spare_parts', {
      fields: ['purchase_price'],
      type: 'check',
      name: 'spare_parts_purchase_price_check',
      where: Sequelize.or(
        { purchase_price: null },
        { purchase_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });

    await queryInterface.addConstraint('spare_parts', {
      fields: ['selling_price'],
      type: 'check',
      name: 'spare_parts_selling_price_check',
      where: Sequelize.or(
        { selling_price: null },
        { selling_price: { [Sequelize.Op.gte]: 0 } }
      ),
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('spare_parts', 'spare_parts_selling_price_check').catch(() => {});
    await queryInterface.removeConstraint('spare_parts', 'spare_parts_purchase_price_check').catch(() => {});
    await queryInterface.removeConstraint('spare_parts', 'spare_parts_warranty_months_check').catch(() => {});
    await queryInterface.removeConstraint('spare_parts', 'spare_parts_minimum_stock_check').catch(() => {});
    await queryInterface.removeConstraint('spare_parts', 'spare_parts_current_stock_check').catch(() => {});
    await queryInterface.dropTable('spare_parts');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_spare_parts_category";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_spare_parts_country_of_origin";');
  },
};