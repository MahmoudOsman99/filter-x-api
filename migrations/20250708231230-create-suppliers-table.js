'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('suppliers', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      company_name: {
        type: Sequelize.STRING(200),
      },
      contact_person: {
        type: Sequelize.STRING(150),
      },
      phone: {
        type: Sequelize.STRING(20),
      },
      phone2: {
        type: Sequelize.STRING(20),
      },
      email: {
        type: Sequelize.STRING(150),
      },
      address: {
        type: Sequelize.TEXT,
      },
      governorate_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'governorates',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      tax_number: {
        type: Sequelize.STRING(50),
      },
      commercial_register: {
        type: Sequelize.STRING(50),
      },
      payment_terms: {
        type: Sequelize.STRING(100),
      },
      credit_limit: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      current_balance: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      supplier_type: {
        type: Sequelize.ENUM('local', 'international'),
        defaultValue: 'local',
      },
      rating: {
        type: Sequelize.SMALLINT,
        defaultValue: 5,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      notes: {
        type: Sequelize.TEXT,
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

    await queryInterface.addConstraint('suppliers', {
      fields: ['rating'],
      type: 'check',
      name: 'suppliers_rating_check',
      where: {
        rating: {
          [Sequelize.Op.between]: [1, 5],
        },
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeConstraint('suppliers', 'suppliers_rating_check').catch(() => {});
    await queryInterface.dropTable('suppliers');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_suppliers_supplier_type";');
  },
};