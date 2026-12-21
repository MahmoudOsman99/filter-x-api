"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.createTable(
        "warehouses",
        {
          id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
          },
          name: {
            type: Sequelize.STRING(120),
            allowNull: false,
          },
          code: {
            type: Sequelize.STRING(40),
            allowNull: false,
            unique: true,
          },
          warehouse_type: {
            type: Sequelize.ENUM("main", "branch", "pickup", "vehicle"),
            allowNull: false,
            defaultValue: "main",
          },
          address: {
            type: Sequelize.STRING(255),
            allowNull: true,
          },
          is_active: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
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

      await queryInterface.addIndex("warehouses", ["is_active", "warehouse_type"], {
        name: "idx_warehouses_active_type",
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
      await queryInterface.dropTable("warehouses", { transaction });
      await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_warehouses_warehouse_type";',
        { transaction }
      );
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },
};