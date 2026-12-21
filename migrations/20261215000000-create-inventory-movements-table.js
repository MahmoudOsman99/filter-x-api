"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("inventory_movements", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      item_type: {
        type: Sequelize.ENUM("product", "candle", "spare_part"),
        allowNull: false,
      },
      item_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      item_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      user_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      movement_type: {
        type: Sequelize.ENUM("stock_in", "stock_out", "adjustment", "opening_stock"),
        allowNull: false,
      },
      quantity_change: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stock_before: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stock_after: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      technical_visit_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "technical_visits",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      visit_detail_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "visit_details",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("inventory_movements", ["item_type", "item_id"], {
      name: "inventory_movements_item_idx",
    });
    await queryInterface.addIndex("inventory_movements", ["user_id"], {
      name: "inventory_movements_user_id_idx",
    });
    await queryInterface.addIndex("inventory_movements", ["created_at"], {
      name: "inventory_movements_created_at_idx",
    });
    await queryInterface.addIndex("inventory_movements", ["technical_visit_id"], {
      name: "inventory_movements_visit_id_idx",
    });

    await queryInterface.addConstraint("inventory_movements", {
      fields: ["stock_before"],
      type: "check",
      name: "inventory_movements_stock_before_check",
      where: {
        stock_before: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint("inventory_movements", {
      fields: ["stock_after"],
      type: "check",
      name: "inventory_movements_stock_after_check",
      where: {
        stock_after: {
          [Sequelize.Op.gte]: 0,
        },
      },
    });

    await queryInterface.addConstraint("inventory_movements", {
      fields: ["quantity_change"],
      type: "check",
      name: "inventory_movements_quantity_nonzero_check",
      where: {
        quantity_change: {
          [Sequelize.Op.ne]: 0,
        },
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint("inventory_movements", "inventory_movements_quantity_nonzero_check").catch(() => {});
    await queryInterface.removeConstraint("inventory_movements", "inventory_movements_stock_after_check").catch(() => {});
    await queryInterface.removeConstraint("inventory_movements", "inventory_movements_stock_before_check").catch(() => {});
    await queryInterface.removeIndex("inventory_movements", "inventory_movements_visit_id_idx").catch(() => {});
    await queryInterface.removeIndex("inventory_movements", "inventory_movements_created_at_idx").catch(() => {});
    await queryInterface.removeIndex("inventory_movements", "inventory_movements_user_id_idx").catch(() => {});
    await queryInterface.removeIndex("inventory_movements", "inventory_movements_item_idx").catch(() => {});
    await queryInterface.dropTable("inventory_movements");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_inventory_movements_item_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_inventory_movements_movement_type";');
  },
};