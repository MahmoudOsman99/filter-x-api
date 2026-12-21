"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("technical_visits", "status", {
      type: Sequelize.ENUM(
        "scheduled",
        "on_the_way",
        "in_progress",
        "completed",
        "pending_review",
        "needs_revision",
        "rescheduled",
        "cancelled"
      ),
      allowNull: false,
      defaultValue: "scheduled",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("technical_visits", "status", {
      type: Sequelize.ENUM(
        "scheduled",
        "in_progress",
        "completed",
        "pending_review",
        "needs_revision",
        "rescheduled",
        "cancelled"
      ),
      allowNull: false,
      defaultValue: "scheduled",
    });
  },
};
