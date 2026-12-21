'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('technician_daily_summaries', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      technician_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      summary_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      total_assignments: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      completed_assignments: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      postponed_assignments: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      cancelled_assignments: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      total_collected: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      total_commission: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      installment_collections: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      technical_visits: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      average_rating: {
        type: Sequelize.DECIMAL(3, 2),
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
    }, {
      uniqueKeys: {
        unique_technician_date: {
          fields: ['technician_id', 'summary_date'],
        },
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('technician_daily_summaries');
  },
};