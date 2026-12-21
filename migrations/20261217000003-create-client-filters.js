'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_filters', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'clients', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      filter_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'filters', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      installation_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      next_maintenance_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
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

    await queryInterface.addIndex('client_filters', ['client_id'], {
      name: 'client_filters_client_id_idx',
    });
    await queryInterface.addIndex('client_filters', ['filter_id'], {
      name: 'client_filters_filter_id_idx',
    });
    await queryInterface.addIndex('client_filters', ['next_maintenance_date'], {
      name: 'client_filters_next_maintenance_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('client_filters', 'client_filters_next_maintenance_idx').catch(() => {});
    await queryInterface.removeIndex('client_filters', 'client_filters_filter_id_idx').catch(() => {});
    await queryInterface.removeIndex('client_filters', 'client_filters_client_id_idx').catch(() => {});
    await queryInterface.dropTable('client_filters');
  },
};