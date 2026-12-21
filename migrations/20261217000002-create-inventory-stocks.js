"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.createTable(
        "inventory_stocks",
        {
          id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
          },
          warehouse_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: {
              model: "warehouses",
              key: "id",
            },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },
          item_type: {
            type: Sequelize.ENUM("candle_type", "product", "spare_part"),
            allowNull: false,
          },
          item_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          quantity: {
            type: Sequelize.DECIMAL(12, 3),
            allowNull: false,
            defaultValue: 0,
          },
          reserved_quantity: {
            type: Sequelize.DECIMAL(12, 3),
            allowNull: false,
            defaultValue: 0,
          },
          minimum_stock: {
            type: Sequelize.DECIMAL(12, 3),
            allowNull: false,
            defaultValue: 0,
          },
          avg_cost: {
            type: Sequelize.DECIMAL(12, 4),
            allowNull: false,
            defaultValue: 0,
          },
          created_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.fn("NOW"),
          },
          updated_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.fn("NOW"),
          },
        },
        { transaction }
      );

      await queryInterface.addConstraint("inventory_stocks", {
        fields: ["warehouse_id", "item_type", "item_id"],
        type: "unique",
        name: "uq_inventory_stocks_warehouse_item",
        transaction,
      });

      await queryInterface.addConstraint("inventory_stocks", {
        fields: ["quantity"],
        type: "check",
        name: "chk_inventory_stocks_quantity_non_negative",
        where: { quantity: { [Sequelize.Op.gte]: 0 } },
        transaction,
      });

      await queryInterface.addIndex("inventory_stocks", ["item_type", "item_id"], {
        name: "idx_inventory_stocks_item",
        transaction,
      });

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.dropTable("inventory_stocks", { transaction });
      await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_inventory_stocks_item_type";',
        { transaction }
      );
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },
};