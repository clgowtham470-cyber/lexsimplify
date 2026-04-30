import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface ClauseAttributes {
  id: number;
  document_id: number;
  clause_index: number;
  title: string;
  original_text: string;
  simplified_text: string;
  risk_level: 'safe' | 'caution' | 'danger';
  explanation: string;
  created_at?: Date;
}

interface ClauseCreationAttributes extends Optional<ClauseAttributes, 'id' | 'simplified_text' | 'risk_level' | 'explanation' | 'created_at'> {}

class Clause extends Model<ClauseAttributes, ClauseCreationAttributes> implements ClauseAttributes {
  public id!: number;
  public document_id!: number;
  public clause_index!: number;
  public title!: string;
  public original_text!: string;
  public simplified_text!: string;
  public risk_level!: 'safe' | 'caution' | 'danger';
  public explanation!: string;
  public readonly created_at!: Date;
}

Clause.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    document_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'documents', key: 'id' },
    },
    clause_index: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
    },
    original_text: {
      type: DataTypes.TEXT('long'),
    },
    simplified_text: {
      type: DataTypes.TEXT('long'),
    },
    risk_level: {
      type: DataTypes.ENUM('safe', 'caution', 'danger'),
      defaultValue: 'safe',
    },
    explanation: {
      type: DataTypes.TEXT,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'clauses',
    timestamps: false,
    indexes: [
      { fields: ['document_id'] },
      { fields: ['risk_level'] },
    ],
  }
);

export default Clause;
