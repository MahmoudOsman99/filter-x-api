"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("daily_assignments", "client_filter_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "client_filters", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    }).catch(() => {});

    await queryInterface.createTable("visit_attachments", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      visit_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "technical_visits", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      assignment_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "daily_assignments", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      uploaded_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      storage_provider: { type: Sequelize.STRING(32), allowNull: false, defaultValue: "supabase" },
      bucket_name: { type: Sequelize.STRING(120), allowNull: true },
      object_key: { type: Sequelize.STRING(500), allowNull: false },
      public_url: { type: Sequelize.TEXT, allowNull: true },
      mime_type: { type: Sequelize.STRING(100), allowNull: true },
      file_size: { type: Sequelize.INTEGER, allowNull: true },
      caption: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    await queryInterface.addIndex("visit_attachments", ["visit_id"], { name: "idx_visit_attachments_visit_id" });
    await queryInterface.addIndex("visit_attachments", ["assignment_id"], { name: "idx_visit_attachments_assignment_id" });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("visit_attachments");
    await queryInterface.removeColumn("daily_assignments", "client_filter_id").catch(() => {});
  },
};