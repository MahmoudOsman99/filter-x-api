
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('filters', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      // client_id: {
      //   type: Sequelize.INTEGER,
      //   allowNull: false,
      //   references: {
      //     model: 'clients',
      //     key: 'id',
      //   },
      //   onUpdate: 'CASCADE',
      //   onDelete: 'CASCADE',
      // },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      stages_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      is_ro: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
      },
      warranty_in_months: {
        type: Sequelize.INTEGER,
        defaultValue: 12,
      },
      installation_date: {
        type: Sequelize.DATEONLY,
      },
      purchase_price: {
        type: Sequelize.DECIMAL(10, 2),
      },
      selling_price: {
        type: Sequelize.DECIMAL(10, 2),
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
      serial_number: {
        type: Sequelize.STRING(100),
        unique: true,
      },
      model: {
        type: Sequelize.STRING(100),
      },
      country_of_origin: {
        type: Sequelize.STRING(100),
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      description: {
        type: Sequelize.TEXT,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('filters');
  }
  // async down (queryInterface, Sequelize) {
  //   try {
  //     await queryInterface.removeConstraint("client", "client_ibfk_7");
  //     console.log("Foreign key constraint client_ibfk_43 removed from client table.");
  //   } catch (error) {
  //     console.warn("Could not remove foreign key constraint client_ibfk_43. It might not exist or its name is different.", error.message);
  //   }
  //   await queryInterface.dropTable("filters");
  // }

};


