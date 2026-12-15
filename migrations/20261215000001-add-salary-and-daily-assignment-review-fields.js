"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "salary", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
      comment: "Base salary for non-technician staff",
    });

    await queryInterface.addColumn("daily_assignments", "needs_additional_items", {
      type: Sequelize.BOOLEAN,
      allowNull: true,
    });
    await queryInterface.addColumn("daily_assignments", "review_status", {
      type: Sequelize.ENUM("pending", "approved", "rejected"),
      allowNull: true,
    });
    await queryInterface.addColumn("daily_assignments", "reviewed_by", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("daily_assignments", "reviewed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("daily_assignments", "review_notes", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addIndex("daily_assignments", ["review_status", "status"]);
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("daily_assignments", ["review_status", "status"]);
    await queryInterface.removeColumn("daily_assignments", "review_notes");
    await queryInterface.removeColumn("daily_assignments", "reviewed_at");
    await queryInterface.removeColumn("daily_assignments", "reviewed_by");
    await queryInterface.removeColumn("daily_assignments", "review_status");
    await queryInterface.removeColumn("daily_assignments", "needs_additional_items");
    await queryInterface.removeColumn("users", "salary");
  },
};
