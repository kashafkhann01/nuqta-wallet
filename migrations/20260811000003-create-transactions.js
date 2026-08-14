'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transactions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      reference: { type: Sequelize.STRING, allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING, allowNull: true, unique: true },
      type: {
        type: Sequelize.ENUM('DEPOSIT', 'WITHDRAWAL', 'TRANSFER'),
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'PENDING'
      },
      amount: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false },
      source_wallet_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'wallets', key: 'id' },
        onDelete: 'SET NULL'
      },
      destination_wallet_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'wallets', key: 'id' },
        onDelete: 'SET NULL'
      },
      description: { type: Sequelize.STRING, allowNull: true },
      failure_reason: { type: Sequelize.STRING, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.addIndex('transactions', ['source_wallet_id']);
    await queryInterface.addIndex('transactions', ['destination_wallet_id']);
    await queryInterface.addIndex('transactions', ['status']);
    await queryInterface.addIndex('transactions', ['type']);
    await queryInterface.addIndex('transactions', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('transactions');
  }
};
