'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Transaction extends Model {
    static associate(models) {
      Transaction.belongsTo(models.Wallet, {
        foreignKey: 'source_wallet_id',
        as: 'sourceWallet'
      });
      Transaction.belongsTo(models.Wallet, {
        foreignKey: 'destination_wallet_id',
        as: 'destinationWallet'
      });
    }
  }

  Transaction.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      reference: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
        // Format: TXN-YYYYMMDD-XXXXXX, generated in service layer
      },
      idempotency_key: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
        // Prevents duplicate processing of the same client request (Section 10)
      },
      type: {
        type: DataTypes.ENUM('DEPOSIT', 'WITHDRAWAL', 'TRANSFER'),
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'PENDING'
      },
      amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        validate: { min: 0.01 }
      },
      currency: {
        type: DataTypes.STRING(3),
        allowNull: false
      },
      source_wallet_id: {
        type: DataTypes.UUID,
        allowNull: true // null for a pure DEPOSIT
      },
      destination_wallet_id: {
        type: DataTypes.UUID,
        allowNull: true // null for a pure WITHDRAWAL
      },
      description: {
        type: DataTypes.STRING,
        allowNull: true
      },
      failure_reason: {
        type: DataTypes.STRING,
        allowNull: true
      }
    },
    {
      sequelize,
      modelName: 'Transaction',
      tableName: 'transactions',
      underscored: true,
      indexes: [
        { fields: ['source_wallet_id'] },
        { fields: ['destination_wallet_id'] },
        { fields: ['status'] },
        { fields: ['type'] },
        { fields: ['created_at'] }
      ]
    }
  );

  return Transaction;
};
