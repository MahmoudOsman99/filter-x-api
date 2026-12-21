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
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('products', ['category'], {
      name: 'products_category_idx',
    });
    await queryInterface.addIndex('products', ['supplier_id'], {
      name: 'products_supplier_id_idx',
    });

    await queryInterface.addConstraint('products', {
      fields: ['purchase_price'],
      type: 'check',
      name: 'products_purchase_price_check',
      where: {
        purchase_price: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('products', {
      fields: ['selling_price'],
      type: 'check',
      name: 'products_selling_price_check',
      where: {
        selling_price: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('products', {
      fields: ['current_stock'],
      type: 'check',
      name: 'products_current_stock_check',
      where: {
        current_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('products', {
      fields: ['minimum_stock'],
      type: 'check',
      name: 'products_minimum_stock_check',
      where: {
        minimum_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('products', {
      fields: ['maximum_stock'],
      type: 'check',
      name: 'products_maximum_stock_check',
      where: {
        maximum_stock: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint('products', {
      fields: ['warranty_months'],
      type: 'check',
      name: 'products_warranty_months_check',
      where: {
        warranty_months: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.sequelize.query(`
      ALTER TABLE "products"
      ADD CONSTRAINT "products_stock_bounds_check"
      CHECK (
        "maximum_stock" IS NULL
        OR "minimum_stock" IS NULL
        OR "maximum_stock" >= "minimum_stock"
      );
    `);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TABLE "products"
      DROP CONSTRAINT IF EXISTS "products_stock_bounds_check";
    `);
    await queryInterface.removeConstraint('products', 'products_warranty_months_check').catch(() => {});
    await queryInterface.removeConstraint('products', 'products_maximum_stock_check').catch(() => {});
    await queryInterface.removeConstraint('products', 'products_minimum_stock_check').catch(() => {});
    await queryInterface.removeConstraint('products', 'products_current_stock_check').catch(() => {});
    await queryInterface.removeConstraint('products', 'products_selling_price_check').catch(() => {});
    await queryInterface.removeConstraint('products', 'products_purchase_price_check').catch(() => {});
    await queryInterface.removeIndex('products', 'products_supplier_id_idx').catch(() => {});
    await queryInterface.removeIndex('products', 'products_category_idx').catch(() => {});
    await queryInterface.dropTable('products');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_products_category";');
  },
};